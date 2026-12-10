mod ai;
mod dsp;
mod engine;

use cpal::traits::{DeviceTrait, HostTrait};
use napi::bindgen_prelude::{AsyncTask, Buffer};
use napi::{Env, Error, Result, Task};
use napi_derive::napi;

pub struct ExtractTask {
    model: String,
    samples: Vec<f32>,
}

impl Task for ExtractTask {
    type Output = Vec<f32>;
    type JsValue = Buffer;

    fn compute(&mut self) -> Result<Self::Output> {
        ai::extract_speaker(&self.model, &self.samples).map_err(Error::from_reason)
    }

    fn resolve(&mut self, _env: Env, out: Self::Output) -> Result<Self::JsValue> {
        Ok(out.iter().flat_map(|v| v.to_le_bytes()).collect::<Vec<u8>>().into())
    }
}

/// `samples` is little-endian f32 mono PCM at 16 kHz; resolves to 256 little-endian f32 values.
#[napi]
pub fn extract_speaker(model_path: String, samples: Buffer) -> AsyncTask<ExtractTask> {
    let samples = samples.chunks_exact(4).map(|b| f32::from_le_bytes([b[0], b[1], b[2], b[3]])).collect();
    AsyncTask::new(ExtractTask { model: model_path, samples })
}

pub struct ConvertTask {
    model_dir: String,
    speaker_file: String,
    samples: Vec<f32>,
}

impl Task for ConvertTask {
    type Output = Vec<f32>;
    type JsValue = Buffer;

    fn compute(&mut self) -> Result<Self::Output> {
        let run = || -> std::result::Result<Vec<f32>, String> {
            let mut m = ai::MeanVc::new(&self.model_dir, ai::read_speaker(&self.speaker_file)?)?;
            let mut out = Vec::new();
            for c in self.samples.chunks(ai::FEED_LEN) {
                let mut buf = c.to_vec();
                buf.resize(ai::FEED_LEN, 0.0);
                m.process(&buf, &mut out)?;
            }
            // Flush the model's lookahead with silence.
            let tail = vec![0.0f32; ai::FEED_LEN];
            for _ in 0..(ai::SAMPLE_RATE as usize * 2 / ai::FEED_LEN) {
                m.process(&tail, &mut out)?;
            }
            Ok(out)
        };
        run().map_err(Error::from_reason)
    }

    fn resolve(&mut self, _env: Env, out: Self::Output) -> Result<Self::JsValue> {
        Ok(out.iter().flat_map(|v| v.to_le_bytes()).collect::<Vec<u8>>().into())
    }
}

/// Offline AI conversion: `samples` is little-endian f32 mono PCM at 16 kHz; resolves to the same format.
#[napi]
pub fn convert_ai(model_dir: String, speaker_file: String, samples: Buffer) -> AsyncTask<ConvertTask> {
    let samples = samples.chunks_exact(4).map(|b| f32::from_le_bytes([b[0], b[1], b[2], b[3]])).collect();
    AsyncTask::new(ConvertTask { model_dir, speaker_file, samples })
}

#[napi(object)]
pub struct AudioDevice {
    pub name: String,
    pub is_input: bool,
    pub is_default: bool,
}

#[napi]
pub fn native_version() -> String {
    env!("CARGO_PKG_VERSION").to_string()
}

#[napi]
pub fn list_devices() -> Vec<AudioDevice> {
    let host = cpal::default_host();
    let default_in = host.default_input_device().and_then(|d| d.name().ok());
    let default_out = host.default_output_device().and_then(|d| d.name().ok());
    let mut out = Vec::new();
    if let Ok(devs) = host.input_devices() {
        out.extend(devs.filter_map(|d| d.name().ok()).map(|name| AudioDevice {
            is_default: Some(&name) == default_in.as_ref(),
            name,
            is_input: true,
        }));
    }
    if let Ok(devs) = host.output_devices() {
        out.extend(devs.filter_map(|d| d.name().ok()).map(|name| AudioDevice {
            is_default: Some(&name) == default_out.as_ref(),
            name,
            is_input: false,
        }));
    }
    out
}

#[napi(object)]
pub struct VoiceSettings {
    pub pitch: f64,
    pub formant: f64,
    pub reverb: f64,
    pub echo: f64,
    pub distortion: f64,
    pub ring: Option<f64>,
    pub chorus: Option<f64>,
    pub tremolo: Option<f64>,
    pub phone: Option<f64>,
    pub input_gain: f64,
    pub output_volume: f64,
    pub virtual_volume: f64,
    pub gate: bool,
    pub suppress: bool,
}

#[napi]
pub fn engine_start(input_device: String, output_device: String, virtual_device: String) -> Result<()> {
    engine::start(&input_device, &output_device, &virtual_device).map_err(Error::from_reason)
}

#[napi]
pub fn engine_stop() {
    engine::stop();
}

/// Applies to the next `engine_start`. An empty `model_dir` turns AI voice conversion off.
#[napi]
pub fn engine_set_ai(model_dir: String, speaker_file: String) {
    engine::set_ai(&model_dir, &speaker_file);
}

#[napi]
pub fn engine_set(s: VoiceSettings) {
    engine::set_params(
        dsp::Params {
            pitch: s.pitch as f32,
            formant: s.formant as f32,
            reverb: s.reverb as f32,
            echo: s.echo as f32,
            distortion: s.distortion as f32,
            ring: s.ring.unwrap_or(0.0) as f32,
            chorus: s.chorus.unwrap_or(0.0) as f32,
            tremolo: s.tremolo.unwrap_or(0.0) as f32,
            phone: s.phone.unwrap_or(0.0) as f32,
            input_gain: s.input_gain as f32,
            gate: s.gate,
            suppress: s.suppress,
        },
        (s.output_volume / 100.0) as f32,
        (s.virtual_volume / 100.0) as f32,
    );
}

/// Offline processing: `samples` is little-endian f32 mono PCM.
#[napi]
pub fn process_buffer(samples: napi::bindgen_prelude::Buffer, sample_rate: u32, s: VoiceSettings) -> napi::bindgen_prelude::Buffer {
    let input: Vec<f32> = samples
        .chunks_exact(4)
        .map(|b| f32::from_le_bytes([b[0], b[1], b[2], b[3]]))
        .collect();
    let params = dsp::Params {
        pitch: s.pitch as f32,
        formant: s.formant as f32,
        reverb: s.reverb as f32,
        echo: s.echo as f32,
        distortion: s.distortion as f32,
        ring: s.ring.unwrap_or(0.0) as f32,
        chorus: s.chorus.unwrap_or(0.0) as f32,
        tremolo: s.tremolo.unwrap_or(0.0) as f32,
        phone: s.phone.unwrap_or(0.0) as f32,
        input_gain: s.input_gain as f32,
        gate: s.gate,
        suppress: s.suppress,
    };
    let mut chain = dsp::Chain::new(sample_rate as f32);
    let mut out = vec![0.0f32; input.len()];
    for (i, o) in input.chunks(1024).zip(out.chunks_mut(1024)) {
        chain.process(i, o, &params);
    }
    out.iter().flat_map(|v| v.to_le_bytes()).collect::<Vec<u8>>().into()
}

#[napi]
pub fn engine_level() -> f64 {
    (engine::level() as f64 * 1.6).min(1.0)
}

#[napi]
pub fn engine_notches() -> u32 {
    engine::notches()
}
