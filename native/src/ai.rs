//! Streaming MeanVC2 voice conversion on ONNX Runtime (CPU).
//! Loop ported from Voxel's `MeanVcModel` / `research/meanvc/stream_ort.py` (MIT);
//! model files come from `research/meanvc/export_meanvc.py` (MeanVC2, Apache-2.0).

use ort::environment::Environment;
use ort::session::{Session, SessionInputValue};
use ort::value::Tensor;
use serde::Deserialize;
use std::borrow::Cow;
use std::path::Path;
use std::sync::OnceLock;

const BN: usize = 256;
const MELS: usize = 80;
/// Samples (16 kHz) fed per `process` call: 20 ms, like the mic delivers them.
pub const FEED_LEN: usize = 320;
pub const SAMPLE_RATE: u32 = 16000;
const RUN_MARGIN_MS: usize = 80;

#[derive(Deserialize)]
struct Meta {
    asr_samples: usize,
    asr_hop: usize,
    asr_cache: usize,
    asr_offset_init: i64,
    asr_offset_step: i64,
    chunk: usize,
    block: usize,
    cache_lens: Vec<usize>,
    vocoder_overlap: usize,
    hop: usize,
    delay_ms: usize,
}

type Input = (Cow<'static, str>, SessionInputValue<'static>);

fn err<E: std::fmt::Display>(e: E) -> String {
    format!("AI 变声模型错误：{e}")
}

fn f32t(shape: &[usize], data: Vec<f32>) -> Result<Tensor<f32>, String> {
    Tensor::from_array((shape.to_vec(), data)).map_err(err)
}

fn i64t(shape: &[usize], v: i64) -> Result<Tensor<i64>, String> {
    Tensor::from_array((shape.to_vec(), vec![v])).map_err(err)
}

fn input<V: Into<SessionInputValue<'static>>>(name: &str, v: V) -> Input {
    (Cow::Owned(name.to_string()), v.into())
}

pub struct MeanVc {
    asr: Session,
    vc: Session,
    vocos: Session,
    m: Meta,
    spk: Vec<f32>,
    audio: Vec<f32>,
    off: i64,
    att: Vec<f32>,
    cnn: Vec<f32>,
    prev_bn: Option<Vec<f32>>,
    bn: Vec<f32>,
    steps: i64,
    kv: Vec<Vec<f32>>,
    noise_tail: Option<Vec<f32>>,
    mel_tail: Option<Vec<f32>>,
    last_wav: Option<Vec<f32>>,
    rng: u64,
}

fn load(path: &Path) -> Result<Session, String> {
    load_with(path, 1)
}

fn load_with(path: &Path, threads: usize) -> Result<Session, String> {
    static ENV: OnceLock<Environment> = OnceLock::new();
    if ENV.get().is_none() {
        let _ = ENV.set(ort::init().with_name("finevoice").build().map_err(err)?);
    }
    let mut builder = Session::builder(ENV.get().ok_or("ONNX Runtime 初始化失败")?)
        .map_err(err)?
        .with_intra_threads(threads)
        .map_err(err)?;
    builder.commit_from_file(path).map_err(err)
}

/// Speaker encoder: 16 kHz mono PCM (first 15 s used) -> 256-dim embedding.
pub fn extract_speaker(model: &str, samples: &[f32]) -> Result<Vec<f32>, String> {
    let n = samples.len().min(15 * SAMPLE_RATE as usize);
    if n < SAMPLE_RATE as usize {
        return Err("音频太短".to_string());
    }
    let threads = std::thread::available_parallelism().map(|v| v.get()).unwrap_or(4).min(8);
    let mut s = load_with(Path::new(model), threads)?;
    let outs = s.run(vec![input("wav", f32t(&[1, n], samples[..n].to_vec())?)]).map_err(err)?;
    let emb = outs["embedding"].try_extract_tensor::<f32>().map_err(err)?.1.to_vec();
    if emb.len() != BN {
        return Err(format!("说话人向量应为 {BN} 维"));
    }
    Ok(emb)
}

/// A speaker file is 256 little-endian f32 values.
pub fn read_speaker(path: &str) -> Result<Vec<f32>, String> {
    let bytes = std::fs::read(path).map_err(|e| format!("读取音色文件失败：{e}"))?;
    if bytes.len() != BN * 4 {
        return Err(format!("音色文件应为 {} 字节", BN * 4));
    }
    Ok(bytes.chunks_exact(4).map(|b| f32::from_le_bytes([b[0], b[1], b[2], b[3]])).collect())
}

impl MeanVc {
    pub fn new(dir: &str, speaker: Vec<f32>) -> Result<Self, String> {
        let dir = Path::new(dir);
        let meta = std::fs::read_to_string(dir.join("meanvc.json")).map_err(|e| format!("读取 meanvc.json 失败：{e}"))?;
        let m: Meta = serde_json::from_str(&meta).map_err(err)?;
        let mut s = MeanVc {
            asr: load(&dir.join("asr.onnx"))?,
            vc: load(&dir.join("vc.onnx"))?,
            vocos: load(&dir.join("vocos.onnx"))?,
            kv: Vec::new(),
            att: Vec::new(),
            cnn: Vec::new(),
            spk: Vec::new(),
            audio: Vec::new(),
            off: 0,
            prev_bn: None,
            bn: Vec::new(),
            steps: 0,
            noise_tail: None,
            mel_tail: None,
            last_wav: None,
            rng: 0x9E37_79B9_7F4A_7C15,
            m,
        };
        s.set_speaker(speaker)?;
        // The first runs of a session are slow; do them now instead of as a gap in the first second.
        let silence = vec![0.0f32; FEED_LEN];
        let mut sink = Vec::new();
        for _ in 0..(SAMPLE_RATE as usize / FEED_LEN) {
            s.process(&silence, &mut sink)?;
        }
        s.reset();
        Ok(s)
    }

    /// Model delay plus room for run time, in milliseconds.
    pub fn delay_ms(&self) -> usize {
        self.m.delay_ms + RUN_MARGIN_MS
    }

    pub fn set_speaker(&mut self, embedding: Vec<f32>) -> Result<(), String> {
        if embedding.len() != BN {
            return Err(format!("音色向量应有 {BN} 个数值"));
        }
        self.spk = embedding;
        self.reset();
        Ok(())
    }

    fn reset(&mut self) {
        self.audio.clear();
        self.off = self.m.asr_offset_init;
        self.att = vec![0.0; 6 * 4 * self.m.asr_cache * 128];
        self.cnn = vec![0.0; 6 * 256 * 8];
        self.prev_bn = None;
        self.bn.clear();
        self.steps = 0;
        self.kv = self.m.cache_lens.iter().flat_map(|&l| [vec![0.0; 2 * l * 64], vec![0.0; 2 * l * 64]]).collect();
        self.noise_tail = None;
        self.mel_tail = None;
        self.last_wav = None;
    }

    /// Feeds 16 kHz mono samples; appends whatever converted audio is ready (may be none).
    pub fn process(&mut self, chunk: &[f32], out: &mut Vec<f32>) -> Result<(), String> {
        self.audio.extend_from_slice(chunk);
        let seq = self.m.chunk + self.m.block;
        while self.audio.len() >= self.m.asr_samples {
            self.encode()?;
            self.audio.drain(..self.m.asr_hop);
            while self.bn.len() >= seq * BN {
                self.convert(seq, out)?;
                self.bn.drain(..self.m.chunk * BN);
            }
        }
        Ok(())
    }

    fn encode(&mut self) -> Result<(), String> {
        let m = &self.m;
        if self.off >= 4000 {
            self.off = (m.asr_cache as i64).max(self.off - 4000);
        }
        let wav = self.audio[..m.asr_samples].to_vec();
        let outs = self
            .asr
            .run(vec![
                input("wav", f32t(&[1, m.asr_samples], wav)?),
                input("offset", i64t(&[], self.off)?),
                input("rcs", i64t(&[], m.asr_cache as i64)?),
                input("att", f32t(&[6, 4, m.asr_cache, 128], std::mem::take(&mut self.att))?),
                input("cnn", f32t(&[6, 1, 256, 8], std::mem::take(&mut self.cnn))?),
            ])
            .map_err(err)?;
        self.off += m.asr_offset_step;
        let (_, bn) = outs["bn"].try_extract_tensor::<f32>().map_err(err)?;
        self.att = outs["att_out"].try_extract_tensor::<f32>().map_err(err)?.1.to_vec();
        self.cnn = outs["cnn_out"].try_extract_tensor::<f32>().map_err(err)?.1.to_vec();

        // Each 40 ms content frame becomes four 10 ms frames (linear, aligned corners);
        // the previous run's last frame is the first interpolation point.
        let got = bn.len() / BN;
        let mut frames = Vec::with_capacity(bn.len() + BN);
        if let Some(p) = &self.prev_bn {
            frames.extend_from_slice(p);
        }
        frames.extend_from_slice(bn);
        self.prev_bn = Some(bn[(got - 1) * BN..].to_vec());
        let n = frames.len() / BN;
        let stretched = 4 * got;
        for i in 1..=stretched {
            let pos = i as f64 * (n - 1) as f64 / stretched as f64;
            let i0 = (pos as usize).min(n.saturating_sub(2));
            let w = (pos - i0 as f64) as f32;
            for d in 0..BN {
                self.bn.push(frames[i0 * BN + d] * (1.0 - w) + frames[(i0 + 1).min(n - 1) * BN + d] * w);
            }
        }
        Ok(())
    }

    fn gauss(&mut self) -> (f32, f32) {
        let mut uniform = || {
            self.rng ^= self.rng >> 12;
            self.rng ^= self.rng << 25;
            self.rng ^= self.rng >> 27;
            ((self.rng.wrapping_mul(0x2545_F491_4F6C_DD1D) >> 11) as f64 + 1.0) / (1u64 << 53) as f64
        };
        let r = (-2.0 * uniform().ln()).sqrt();
        let a = 2.0 * std::f64::consts::PI * uniform();
        ((r * a.cos()) as f32, (r * a.sin()) as f32)
    }

    fn convert(&mut self, seq: usize, out: &mut Vec<f32>) -> Result<(), String> {
        let (chunk, block, hop, ov) = (self.m.chunk, self.m.block, self.m.hop, self.m.vocoder_overlap);
        // Fresh noise; the previous run's look-ahead block is reused as the start of this one.
        let mut noise = Vec::with_capacity(seq * MELS + 1);
        while noise.len() < seq * MELS {
            let (a, b) = self.gauss();
            noise.push(a);
            noise.push(b);
        }
        noise.truncate(seq * MELS);
        if let Some(t) = &self.noise_tail {
            noise[..t.len()].copy_from_slice(t);
        }
        self.noise_tail = Some(noise[noise.len() - block * MELS..].to_vec());

        let mut inputs: Vec<Input> = vec![
            input("noise", f32t(&[1, seq, MELS], noise)?),
            input("cond", f32t(&[1, seq, BN], self.bn[..seq * BN].to_vec())?),
            input("spk", f32t(&[1, BN], self.spk.clone())?),
            input("steps", i64t(&[1], self.steps.min(1000))?),
        ];
        self.steps += 1;
        for (i, state) in std::mem::take(&mut self.kv).into_iter().enumerate() {
            let name = format!("{}{}", if i % 2 == 0 { "k" } else { "v" }, i / 2);
            inputs.push(input(&name, f32t(&[1, 2, self.m.cache_lens[i / 2], 64], state)?));
        }
        let outs = self.vc.run(inputs).map_err(err)?;
        let mel = outs["mel"].try_extract_tensor::<f32>().map_err(err)?.1;
        for i in 0..8 {
            let name = format!("{}{}_out", if i % 2 == 0 { "k" } else { "v" }, i / 2);
            self.kv.push(outs[name.as_str()].try_extract_tensor::<f32>().map_err(err)?.1.to_vec());
        }

        // Vocoder input per mel channel: [previous tail, new mel]; the seam is crossfaded below.
        let t = if self.mel_tail.is_some() { chunk + ov } else { chunk };
        let mut mel_in = vec![0.0f32; MELS * t];
        let mut tail = vec![0.0f32; MELS * ov];
        for c in 0..MELS {
            let row = &mut mel_in[c * t..(c + 1) * t];
            let lead = t - chunk;
            if let Some(prev) = &self.mel_tail {
                row[..lead].copy_from_slice(&prev[c * ov..(c + 1) * ov]);
            }
            row[lead..].copy_from_slice(&mel[c * chunk..(c + 1) * chunk]);
            tail[c * ov..(c + 1) * ov].copy_from_slice(&row[t - ov..]);
        }
        self.mel_tail = Some(tail);
        let vo = self.vocos.run(vec![input("mel", f32t(&[1, MELS, t], mel_in)?)]).map_err(err)?;
        let wav = vo["wav"].try_extract_tensor::<f32>().map_err(err)?.1;

        let fade = |i: usize| i as f32 / (hop - 1) as f32;
        if let Some(last) = &self.last_wav {
            for i in 0..hop {
                out.push(last[i] * fade(hop - 1 - i) + wav[i] * fade(i));
            }
            out.extend_from_slice(&wav[hop..wav.len() - hop]);
        } else {
            out.extend_from_slice(&wav[..wav.len() - hop]);
        }
        self.last_wav = Some(wav[wav.len() - hop..].to_vec());
        Ok(())
    }
}
