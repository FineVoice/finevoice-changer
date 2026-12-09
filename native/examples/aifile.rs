// Offline AI voice test: converts a 16 kHz mono WAV in 20 ms pieces and reports run time.
// Run: cargo run --release --example aifile -- <model dir> <speaker.spk> <in.wav> <out.wav>
#[path = "../src/ai.rs"]
mod ai;

use std::time::Instant;

fn read_wav(path: &str) -> Result<Vec<f32>, String> {
    let b = std::fs::read(path).map_err(|e| e.to_string())?;
    if b.len() < 44 || &b[..4] != b"RIFF" {
        return Err("不是 WAV 文件".into());
    }
    let (mut pos, mut fmt, mut data) = (12, None, None);
    while pos + 8 <= b.len() {
        let size = u32::from_le_bytes([b[pos + 4], b[pos + 5], b[pos + 6], b[pos + 7]]) as usize;
        let body = &b[pos + 8..(pos + 8 + size).min(b.len())];
        match &b[pos..pos + 4] {
            b"fmt " => fmt = Some((u16::from_le_bytes([body[0], body[1]]), u16::from_le_bytes([body[2], body[3]]), u32::from_le_bytes([body[4], body[5], body[6], body[7]]), u16::from_le_bytes([body[14], body[15]]))),
            b"data" => data = Some(body),
            _ => {}
        }
        pos += 8 + size + (size & 1);
    }
    let ((tag, ch, rate, bits), data) = fmt.zip(data).ok_or("WAV 缺少 fmt 或 data")?;
    if ch != 1 || rate != ai::SAMPLE_RATE {
        return Err(format!("需要 16 kHz 单声道，实际 {rate} Hz / {ch} 声道"));
    }
    match (tag, bits) {
        (1, 16) => Ok(data.chunks_exact(2).map(|c| i16::from_le_bytes([c[0], c[1]]) as f32 / 32768.0).collect()),
        (3, 32) => Ok(data.chunks_exact(4).map(|c| f32::from_le_bytes([c[0], c[1], c[2], c[3]])).collect()),
        _ => Err(format!("不支持的 WAV 格式 tag={tag} bits={bits}")),
    }
}

fn write_wav(path: &str, samples: &[f32]) -> std::io::Result<()> {
    let data_len = (samples.len() * 2) as u32;
    let mut out = Vec::with_capacity(44 + data_len as usize);
    out.extend_from_slice(b"RIFF");
    out.extend_from_slice(&(36 + data_len).to_le_bytes());
    out.extend_from_slice(b"WAVEfmt ");
    out.extend_from_slice(&16u32.to_le_bytes());
    out.extend_from_slice(&1u16.to_le_bytes());
    out.extend_from_slice(&1u16.to_le_bytes());
    out.extend_from_slice(&ai::SAMPLE_RATE.to_le_bytes());
    out.extend_from_slice(&(ai::SAMPLE_RATE * 2).to_le_bytes());
    out.extend_from_slice(&2u16.to_le_bytes());
    out.extend_from_slice(&16u16.to_le_bytes());
    out.extend_from_slice(b"data");
    out.extend_from_slice(&data_len.to_le_bytes());
    for s in samples {
        out.extend_from_slice(&((s.clamp(-1.0, 1.0) * 32767.0) as i16).to_le_bytes());
    }
    std::fs::write(path, out)
}

fn run() -> Result<(), String> {
    let a: Vec<String> = std::env::args().skip(1).collect();
    if a.len() != 4 {
        return Err("用法：aifile <model dir> <speaker.spk> <in.wav> <out.wav>".into());
    }
    let input = read_wav(&a[2])?;
    let t0 = Instant::now();
    let mut model = ai::MeanVc::new(&a[0], ai::read_speaker(&a[1])?)?;
    println!("模型加载与预热：{:.2}s，建议输出缓冲 {} ms", t0.elapsed().as_secs_f32(), model.delay_ms());

    let (mut out, mut worst) = (Vec::new(), 0.0f32);
    let t0 = Instant::now();
    for piece in input.chunks(ai::FEED_LEN) {
        let t = Instant::now();
        model.process(piece, &mut out)?;
        worst = worst.max(t.elapsed().as_secs_f32() * 1000.0);
    }
    let total = t0.elapsed().as_secs_f32();
    let secs = input.len() as f32 / ai::SAMPLE_RATE as f32;
    println!("音频 {secs:.1}s，推理 {total:.2}s（单核占用 {:.0}%），单次最慢 {worst:.0} ms", total / secs * 100.0);
    println!("输出 {} 样本，输入 {} 样本", out.len(), input.len());
    write_wav(&a[3], &out).map_err(|e| e.to_string())
}

fn main() {
    if let Err(e) = run() {
        eprintln!("{e}");
        std::process::exit(1);
    }
}
