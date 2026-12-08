use cpal::traits::{DeviceTrait, HostTrait, StreamTrait};
use std::sync::{Arc, Mutex};

#[path = "../src/dsp.rs"]
mod dsp;
use dsp::{Chain, Params};

fn db(x: f32) -> f32 {
    20.0 * x.max(1e-9).log10()
}

fn main() {
    let host = cpal::default_host();
    for dev in host.input_devices().unwrap() {
        let name = dev.name().unwrap_or_default();
        let Ok(cfg) = dev.default_input_config() else { continue };
        let buf = Arc::new(Mutex::new(Vec::<f32>::new()));
        let b = buf.clone();
        let ch = cfg.channels() as usize;
        let fmt = cfg.sample_format();
        let stream = match fmt {
            cpal::SampleFormat::F32 => dev.build_input_stream(
                &cfg.clone().into(),
                move |d: &[f32], _| b.lock().unwrap().extend(d.chunks(ch).map(|f| f[0])),
                |_| {},
                None,
            ),
            cpal::SampleFormat::I16 => dev.build_input_stream(
                &cfg.clone().into(),
                move |d: &[i16], _| {
                    b.lock().unwrap().extend(d.chunks(ch).map(|f| f[0] as f32 / 32768.0))
                },
                |_| {},
                None,
            ),
            _ => continue,
        };
        let Ok(stream) = stream else { continue };
        stream.play().unwrap();
        std::thread::sleep(std::time::Duration::from_secs(2));
        drop(stream);
        let v = buf.lock().unwrap();
        let skip = v.len() / 4;
        let v = &v[skip..];
        let n = v.len().max(1) as f32;
        let dc = v.iter().sum::<f32>() / n;
        let rms = (v.iter().map(|x| (x - dc).powi(2)).sum::<f32>() / n).sqrt();
        let pk = v.iter().fold(0.0f32, |a, x| a.max((x - dc).abs()));
        let mut chain = Chain::new(48000.0);
        let p = Params { pitch: 0.0, ..Params::default() };
        let mut out = vec![0.0f32; v.len()];
        chain.process(v, &mut out, &p);
        let tail = &out[out.len() / 2..];
        let orms = (tail.iter().map(|x| x * x).sum::<f32>() / tail.len().max(1) as f32).sqrt();
        println!("   chain(default params) out rms {:.1}dB", db(orms));
        println!(
            "{name} {:?} {}ch {}Hz  dc {:.4} rms {:.1}dB peak {:.1}dB",
            fmt,
            ch,
            cfg.sample_rate().0,
            dc,
            20.0 * rms.max(1e-9).log10(),
            20.0 * pk.max(1e-9).log10()
        );
    }
}
