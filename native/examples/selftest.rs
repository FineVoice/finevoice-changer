// Offline self-test of the Rust DSP chain. Run: cargo run --release --example selftest
#[path = "../src/dsp.rs"]
mod dsp;

use dsp::{Chain, Params};
use std::fs;
use std::io::Write;

const SR: f32 = 48000.0;

fn synth(seconds: f32, noise_db: f32) -> Vec<f32> {
    let n = (SR * seconds) as usize;
    let noise = 10f32.powf(noise_db / 20.0);
    let mut seed = 12345u32;
    let mut rnd = || {
        seed = seed.wrapping_mul(1664525).wrapping_add(1013904223);
        seed as f32 / 4294967296.0 - 0.5
    };
    (0..n)
        .map(|i| {
            let t = i as f32 / SR;
            let phase = t % 1.5;
            let on = if phase < 1.0 { (phase * 20.0).min((1.0 - phase) * 20.0).min(1.0) } else { 0.0 };
            let f0 = 140.0 * (1.0 + 0.04 * (2.0 * std::f32::consts::PI * 5.0 * t).sin());
            let mut v = 0.0;
            for h in 1..=20 {
                let f = f0 * h as f32;
                let env = (-((f - 700.0) / 500.0).powi(2)).exp()
                    + 0.6 * (-((f - 1800.0) / 700.0).powi(2)).exp();
                v += env / h as f32 * (2.0 * std::f32::consts::PI * f * t).sin();
            }
            0.35 * on * v + noise * rnd() * 2.0
        })
        .collect()
}

fn rms(a: &[f32], from: f32, to: f32) -> f32 {
    let s = &a[(from * SR) as usize..(to * SR) as usize];
    (s.iter().map(|x| x * x).sum::<f32>() / s.len() as f32).sqrt()
}

fn db(x: f32) -> f32 {
    (20.0 * (x + 1e-9).log10() * 10.0).round() / 10.0
}

fn goertzel(a: &[f32], freq: f32) -> f32 {
    let w = 2.0 * std::f32::consts::PI * freq / SR;
    let (mut re, mut im) = (0.0f32, 0.0f32);
    for (i, x) in a.iter().enumerate() {
        re += x * (w * i as f32).cos();
        im += x * (w * i as f32).sin();
    }
    (re * re + im * im).sqrt() / a.len() as f32 * 2.0
}

fn run(chain: &mut Chain, input: &[f32], p: &Params) -> Vec<f32> {
    let mut out = vec![0.0; input.len()];
    for (i, o) in input.chunks(480).zip(out.chunks_mut(480)) {
        chain.process(i, o, p);
    }
    out
}

fn write_wav(path: &str, d: &[f32]) {
    let mut f = fs::File::create(path).unwrap();
    let n = d.len() * 2;
    f.write_all(b"RIFF").unwrap();
    f.write_all(&(36 + n as u32).to_le_bytes()).unwrap();
    f.write_all(b"WAVEfmt ").unwrap();
    f.write_all(&16u32.to_le_bytes()).unwrap();
    f.write_all(&1u16.to_le_bytes()).unwrap();
    f.write_all(&1u16.to_le_bytes()).unwrap();
    f.write_all(&48000u32.to_le_bytes()).unwrap();
    f.write_all(&96000u32.to_le_bytes()).unwrap();
    f.write_all(&2u16.to_le_bytes()).unwrap();
    f.write_all(&16u16.to_le_bytes()).unwrap();
    f.write_all(b"data").unwrap();
    f.write_all(&(n as u32).to_le_bytes()).unwrap();
    for x in d {
        f.write_all(&((x.clamp(-1.0, 1.0) * 32767.0) as i16).to_le_bytes()).unwrap();
    }
}

fn main() {
    let dir = "../out/selftest-rust";
    fs::create_dir_all(dir).unwrap();
    let presets: [(&str, [f32; 5]); 6] = [
        ("original", [0.0, 0.0, 0.0, 0.0, 0.0]),
        ("kid", [8.0, 50.0, 0.0, 0.0, 0.0]),
        ("deep-man", [-5.0, -40.0, 0.0, 0.0, 0.0]),
        ("robot", [0.0, 0.0, 0.0, 20.0, 60.0]),
        ("cave", [-1.0, 0.0, 80.0, 50.0, 0.0]),
        ("chipmunk", [11.0, 60.0, 0.0, 0.0, 0.0]),
    ];
    for noise_db in [-50.0f32, -38.0] {
        println!("== mic noise {noise_db} dB ==");
        let input = synth(6.0, noise_db);
        write_wav(&format!("{dir}/INPUT_{noise_db}.wav"), &input);
        println!(
            "INPUT      speech {:>6} dB  gap {:>6} dB",
            db(rms(&input, 0.2, 0.9)),
            db(rms(&input, 1.35, 1.48))
        );
        for (name, v) in presets {
            let p = Params {
                pitch: v[0],
                formant: v[1],
                reverb: v[2],
                echo: v[3],
                distortion: v[4],
                ..Params::default()
            };
            let mut chain = Chain::new(SR);
            let out = run(&mut chain, &input, &p);
            let peak = out.iter().fold(0.0f32, |m, x| m.max(x.abs()));
            println!(
                "{name:<10} speech {:>6} dB  gap {:>6} dB  peak {:.3}",
                db(rms(&out, 0.4, 0.9)),
                db(rms(&out, 1.35, 1.48)),
                peak
            );
            write_wav(&format!("{dir}/{name}_{noise_db}.wav"), &out);
        }
    }

    // Feedback: a 1.2 kHz tone ramps up under normal speech. The suppressor should remove it.
    let mut input = synth(8.0, -50.0);
    for (i, x) in input.iter_mut().enumerate() {
        let t = i as f32 / SR;
        let amp = (0.005 + t * 0.05).min(0.3);
        *x += amp * (2.0 * std::f32::consts::PI * 1234.0 * t).sin();
    }
    for suppress in [false, true] {
        let p = Params { suppress, gate: false, ..Params::default() };
        let mut chain = Chain::new(SR);
        let out = run(&mut chain, &input, &p);
        let tail = &out[(6.0 * SR) as usize..];
        println!(
            "feedback suppress={suppress}: 1234 Hz level in last 2 s = {} dB, notches = {}",
            db(goertzel(tail, 1234.0)),
            chain.feedback_notches()
        );
        write_wav(&format!("{dir}/feedback_{suppress}.wav"), &out);
    }
    // Speech alone must not trigger notches.
    let speech = synth(8.0, -50.0);
    let mut chain = Chain::new(SR);
    run(&mut chain, &speech, &Params::default());
    println!("speech only: notches = {}", chain.feedback_notches());
}
