//! cpal capture -> DSP chain -> playback, running on a dedicated thread that owns the streams.

use crate::ai::{self, MeanVc};
use crate::dsp::{Chain, Params};
use cpal::traits::{DeviceTrait, HostTrait, StreamTrait};
use cpal::{FromSample, Sample, SampleFormat, SizedSample};
use ringbuf::traits::{Consumer, Observer, Producer, Split};
use ringbuf::HeapRb;
use std::sync::atomic::{AtomicBool, AtomicU32, Ordering};
use std::sync::mpsc;
use std::sync::{Arc, Mutex, OnceLock};
use std::thread::JoinHandle;

pub struct Shared {
    pub params: Mutex<Params>,
    pub volume: AtomicU32,
    pub virtual_volume: AtomicU32,
    pub level: AtomicU32,
    pub notches: AtomicU32,
}

fn shared() -> &'static Arc<Shared> {
    static S: OnceLock<Arc<Shared>> = OnceLock::new();
    S.get_or_init(|| {
        Arc::new(Shared {
            params: Mutex::new(Params::default()),
            volume: AtomicU32::new(0.8f32.to_bits()),
            virtual_volume: AtomicU32::new(0.8f32.to_bits()),
            level: AtomicU32::new(0),
            notches: AtomicU32::new(0),
        })
    })
}

pub fn set_params(p: Params, volume: f32, virtual_volume: f32) {
    let s = shared();
    if let Ok(mut g) = s.params.lock() {
        *g = p;
    }
    s.volume.store(volume.to_bits(), Ordering::Relaxed);
    s.virtual_volume.store(virtual_volume.to_bits(), Ordering::Relaxed);
}

pub fn level() -> f32 {
    f32::from_bits(shared().level.load(Ordering::Relaxed))
}

pub fn notches() -> u32 {
    shared().notches.load(Ordering::Relaxed)
}

struct Handle {
    stop: Arc<AtomicBool>,
    join: Option<JoinHandle<()>>,
}

static ENGINE: Mutex<Option<Handle>> = Mutex::new(None);

/// (model dir, speaker file) used by the next `start`; None = plain DSP voice changer.
static AI_CONFIG: Mutex<Option<(String, String)>> = Mutex::new(None);

pub fn set_ai(model_dir: &str, speaker_file: &str) {
    if let Ok(mut g) = AI_CONFIG.lock() {
        *g = if model_dir.is_empty() { None } else { Some((model_dir.to_string(), speaker_file.to_string())) };
    }
}

pub fn stop() {
    let handle = ENGINE.lock().ok().and_then(|mut g| g.take());
    if let Some(mut h) = handle {
        h.stop.store(true, Ordering::Relaxed);
        if let Some(j) = h.join.take() {
            let _ = j.join();
        }
    }
    shared().level.store(0, Ordering::Relaxed);
}

/// `virtual_out` is an optional second playback device (e.g. VB-Cable) that gets the same processed audio.
pub fn start(input: &str, output: &str, virtual_out: &str) -> Result<(), String> {
    stop();
    let stop_flag = Arc::new(AtomicBool::new(false));
    let (tx, rx) = mpsc::channel::<Result<(), String>>();
    let (inp, outp, virt) = (input.to_string(), output.to_string(), virtual_out.to_string());
    let flag = stop_flag.clone();
    let join = std::thread::spawn(move || match build(&inp, &outp, &virt) {
        Ok(_streams) => {
            let _ = tx.send(Ok(()));
            while !flag.load(Ordering::Relaxed) {
                std::thread::sleep(std::time::Duration::from_millis(30));
            }
        }
        Err(e) => {
            let _ = tx.send(Err(e));
        }
    });
    match rx.recv_timeout(std::time::Duration::from_secs(8)) {
        Ok(Ok(())) => {
            if let Ok(mut g) = ENGINE.lock() {
                *g = Some(Handle { stop: stop_flag, join: Some(join) });
            }
            Ok(())
        }
        Ok(Err(e)) => {
            let _ = join.join();
            Err(e)
        }
        Err(_) => {
            stop_flag.store(true, Ordering::Relaxed);
            Err("音频设备启动超时".into())
        }
    }
}

fn pick_input(host: &cpal::Host, name: &str) -> Option<cpal::Device> {
    if !name.is_empty() {
        if let Ok(mut devs) = host.input_devices() {
            if let Some(d) = devs.find(|d| d.name().map(|n| n == name).unwrap_or(false)) {
                return Some(d);
            }
        }
    }
    // Other voice changers' virtual mics already carry processed audio/noise; prefer a real mic.
    let virtual_dev = |n: &str| {
        let l = n.to_lowercase();
        ["voicemod", "virtual", "vb-audio", "cable", "camera", "voicetrans"].iter().any(|k| l.contains(k))
    };
    let default = host.default_input_device();
    if default.as_ref().and_then(|d| d.name().ok()).map(|n| !virtual_dev(&n)).unwrap_or(false) {
        return default;
    }
    host.input_devices()
        .ok()
        .and_then(|mut it| it.find(|d| d.name().map(|n| !virtual_dev(&n)).unwrap_or(false)))
        .or(default)
}

fn pick_output(host: &cpal::Host, name: &str) -> Option<cpal::Device> {
    if !name.is_empty() {
        if let Ok(mut devs) = host.output_devices() {
            if let Some(d) = devs.find(|d| d.name().map(|n| n == name).unwrap_or(false)) {
                return Some(d);
            }
        }
    }
    host.default_output_device()
}

struct Streams {
    _input: cpal::Stream,
    _outputs: Vec<cpal::Stream>,
    _ai: Option<AiWorker>,
}

/// Linear resampler writing into a ring buffer.
struct Sink {
    step: f32,
    pos: f32,
    prev: f32,
    prod: Prod,
}

impl Sink {
    fn push(&mut self, cur: f32) {
        while self.pos < 1.0 {
            let _ = self.prod.try_push(self.prev + (cur - self.prev) * self.pos);
            self.pos += self.step;
        }
        self.pos -= 1.0;
        self.prev = cur;
    }
}

struct AiWorker {
    stop: Arc<AtomicBool>,
    join: Option<JoinHandle<()>>,
}

impl Drop for AiWorker {
    fn drop(&mut self) {
        self.stop.store(true, Ordering::Relaxed);
        if let Some(j) = self.join.take() {
            let _ = j.join();
        }
    }
}

/// Runs the model off the audio callbacks: 16 kHz mic samples in, converted audio resampled to every output.
fn spawn_ai(mut model: MeanVc, mut cons: Cons, mut sinks: Vec<Sink>) -> AiWorker {
    let stop = Arc::new(AtomicBool::new(false));
    let flag = stop.clone();
    let join = std::thread::spawn(move || {
        let mut buf = [0.0f32; ai::FEED_LEN];
        let mut out = Vec::new();
        // Stay near real time: if the model fell behind, drop the backlog rather than build up delay.
        let max_backlog = ai::SAMPLE_RATE as usize * 2 / 5;
        while !flag.load(Ordering::Relaxed) {
            let have = cons.occupied_len();
            if have > max_backlog {
                cons.skip(have - have % ai::FEED_LEN - ai::FEED_LEN * 2);
            }
            if cons.occupied_len() < ai::FEED_LEN {
                std::thread::sleep(std::time::Duration::from_millis(2));
                continue;
            }
            cons.pop_slice(&mut buf);
            out.clear();
            if let Err(e) = model.process(&buf, &mut out) {
                eprintln!("{e}");
                continue;
            }
            for &s in &out {
                for k in sinks.iter_mut() {
                    k.push(s);
                }
            }
        }
    });
    AiWorker { stop, join: Some(join) }
}

/// `prebuffer` > 0 holds output back until that many samples are queued and keeps the queue near it.
fn open_output(dev: &cpal::Device, cons: Cons, virt: bool, prebuffer: usize) -> Result<cpal::Stream, String> {
    let cfg = dev.default_output_config().map_err(|e| format!("输出设备配置失败：{e}"))?;
    let rate = cfg.sample_rate().0 as f32;
    match cfg.sample_format() {
        SampleFormat::F32 => build_output::<f32>(dev, &cfg.into(), rate, cons, virt, prebuffer),
        SampleFormat::I16 => build_output::<i16>(dev, &cfg.into(), rate, cons, virt, prebuffer),
        SampleFormat::U16 => build_output::<u16>(dev, &cfg.into(), rate, cons, virt, prebuffer),
        f => Err(format!("不支持的输出格式：{f:?}")),
    }
}

fn build(input: &str, output: &str, virtual_out: &str) -> Result<Streams, String> {
    let ai_cfg = AI_CONFIG.lock().ok().and_then(|g| g.clone());
    let model = match &ai_cfg {
        Some((dir, spk)) => Some(MeanVc::new(dir, ai::read_speaker(spk)?)?),
        None => None,
    };
    let delay_ms = model.as_ref().map(|m| m.delay_ms()).unwrap_or(0);
    let host = cpal::default_host();
    let in_dev = pick_input(&host, input).ok_or("没有可用的输入设备")?;
    let in_cfg = in_dev.default_input_config().map_err(|e| format!("输入设备配置失败：{e}"))?;
    let in_rate = in_cfg.sample_rate().0 as f32;

    let mut devs = vec![(pick_output(&host, output).ok_or("没有可用的输出设备")?, false)];
    if !virtual_out.is_empty() {
        let dev = host
            .output_devices()
            .ok()
            .and_then(|mut it| it.find(|d| d.name().map(|n| n == virtual_out).unwrap_or(false)))
            .ok_or("未找到虚拟麦克风设备，请确认已安装 VB-Cable")?;
        devs.push((dev, true));
    }

    let mut outputs = Vec::new();
    let mut sinks = Vec::new();
    for (dev, virt) in &devs {
        let rate = dev
            .default_output_config()
            .map_err(|e| format!("输出设备配置失败：{e}"))?
            .sample_rate()
            .0 as f32;
        let ai_rate = ai::SAMPLE_RATE as f32;
        // With AI, the sinks are fed by the worker at the model rate; otherwise by the mic callback.
        let src_rate = if model.is_some() { ai_rate } else { in_rate };
        let cap = if model.is_some() { rate as usize } else { rate as usize / 2 };
        let (prod, cons) = HeapRb::<f32>::new(cap).split();
        outputs.push(open_output(dev, cons, *virt, (rate * delay_ms as f32 / 1000.0) as usize)?);
        sinks.push(Sink { step: src_rate / rate, pos: 0.0, prev: 0.0, prod });
    }

    let (input_sinks, ai_worker) = match model {
        Some(model) => {
            let (prod, cons) = HeapRb::<f32>::new(ai::SAMPLE_RATE as usize).split();
            let mic = Sink { step: in_rate / ai::SAMPLE_RATE as f32, pos: 0.0, prev: 0.0, prod };
            (vec![mic], Some(spawn_ai(model, cons, sinks)))
        }
        None => (sinks, None),
    };

    let input_stream = match in_cfg.sample_format() {
        SampleFormat::F32 => build_input::<f32>(&in_dev, &in_cfg.into(), input_sinks),
        SampleFormat::I16 => build_input::<i16>(&in_dev, &in_cfg.into(), input_sinks),
        SampleFormat::U16 => build_input::<u16>(&in_dev, &in_cfg.into(), input_sinks),
        f => Err(format!("不支持的输入格式：{f:?}")),
    }?;
    input_stream.play().map_err(|e| format!("启动输入失败：{e}"))?;
    for o in &outputs {
        o.play().map_err(|e| format!("启动输出失败：{e}"))?;
    }
    Ok(Streams { _input: input_stream, _outputs: outputs, _ai: ai_worker })
}

type Prod = ringbuf::HeapProd<f32>;
type Cons = ringbuf::HeapCons<f32>;

fn build_input<T>(
    dev: &cpal::Device,
    cfg: &cpal::StreamConfig,
    mut sinks: Vec<Sink>,
) -> Result<cpal::Stream, String>
where
    T: SizedSample,
    f32: FromSample<T>,
{
    let channels = cfg.channels as usize;
    let mut peak = 0.0f32;
    let sh = shared().clone();
    dev.build_input_stream(
        cfg,
        move |data: &[T], _| {
            for frame in data.chunks(channels) {
                let mut m = 0.0;
                for s in frame {
                    m += f32::from_sample(*s);
                }
                let cur = m / channels as f32;
                peak = peak.max(cur.abs());
                for k in sinks.iter_mut() {
                    k.push(cur);
                }
            }
            let old = f32::from_bits(sh.level.load(Ordering::Relaxed));
            let shown = peak.max(old * 0.85);
            sh.level.store(shown.to_bits(), Ordering::Relaxed);
            peak = 0.0;
        },
        |e| eprintln!("input stream error: {e}"),
        None,
    )
    .map_err(|e| format!("打开输入设备失败：{e}"))
}

fn build_output<T>(
    dev: &cpal::Device,
    cfg: &cpal::StreamConfig,
    out_rate: f32,
    mut cons: Cons,
    virt: bool,
    prebuffer: usize,
) -> Result<cpal::Stream, String>
where
    T: SizedSample + FromSample<f32>,
{
    let channels = cfg.channels as usize;
    let mut chain = Chain::new(out_rate);
    let mut params = Params::default();
    let mut scratch = vec![0.0f32; 16384];
    let mut mono = vec![0.0f32; 16384];
    let sh = shared().clone();
    let (high_water, target) = if prebuffer > 0 {
        (prebuffer * 2, prebuffer)
    } else {
        ((out_rate * 0.12) as usize, (out_rate * 0.03) as usize)
    };
    let mut primed = prebuffer == 0;
    dev.build_output_stream(
        cfg,
        move |data: &mut [T], _| {
            if !primed {
                if cons.occupied_len() < prebuffer {
                    data.fill(T::from_sample(0.0));
                    return;
                }
                primed = true;
            }
            // Keep latency bounded if the two device clocks drift apart.
            if cons.occupied_len() > high_water {
                let drop = cons.occupied_len() - target;
                cons.skip(drop);
            }
            if let Ok(g) = sh.params.try_lock() {
                params = *g;
            }
            let vol = if virt { &sh.virtual_volume } else { &sh.volume };
            let volume = f32::from_bits(vol.load(Ordering::Relaxed));
            for chunk in data.chunks_mut(scratch.len() * channels) {
                let n = chunk.len() / channels;
                let got = cons.pop_slice(&mut scratch[..n]);
                scratch[got..n].fill(0.0);
                chain.process(&scratch[..n], &mut mono[..n], &params);
                for (frame, &v) in chunk.chunks_mut(channels).zip(&mono[..n]) {
                    let s = T::from_sample(v * volume);
                    frame.fill(s);
                }
            }
            if !virt {
                sh.notches.store(chain.feedback_notches() as u32, Ordering::Relaxed);
            }
        },
        |e| eprintln!("output stream error: {e}"),
        None,
    )
    .map_err(|e| format!("打开输出设备失败：{e}"))
}

#[allow(dead_code)]
fn _assert_sample<T: Sample>() {}
