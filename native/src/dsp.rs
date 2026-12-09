//! Real-time voice DSP chain (mono). No audio-device code lives here so it can be tested offline.

use std::f32::consts::PI;

#[derive(Clone, Copy, Debug)]
pub struct Params {
    pub pitch: f32,      // semitones
    pub formant: f32,    // -100..100
    pub reverb: f32,     // 0..100
    pub echo: f32,       // 0..100
    pub distortion: f32, // 0..100
    pub ring: f32,       // 0..100, ring modulator mix
    pub chorus: f32,     // 0..100
    pub tremolo: f32,    // 0..100
    pub phone: f32,      // 0..100, telephone band-pass mix
    pub input_gain: f32, // 0..100
    pub gate: bool,
    pub suppress: bool,
}

impl Default for Params {
    fn default() -> Self {
        Self {
            pitch: 0.0,
            formant: 0.0,
            reverb: 0.0,
            echo: 0.0,
            distortion: 0.0,
            ring: 0.0,
            chorus: 0.0,
            tremolo: 0.0,
            phone: 0.0,
            input_gain: 80.0,
            gate: true,
            suppress: true,
        }
    }
}

#[derive(Clone, Copy, Default)]
struct Biquad {
    b0: f32,
    b1: f32,
    b2: f32,
    a1: f32,
    a2: f32,
    z1: f32,
    z2: f32,
}

impl Biquad {
    fn passthrough() -> Self {
        Self { b0: 1.0, ..Default::default() }
    }

    fn set(&mut self, b0: f32, b1: f32, b2: f32, a0: f32, a1: f32, a2: f32) {
        self.b0 = b0 / a0;
        self.b1 = b1 / a0;
        self.b2 = b2 / a0;
        self.a1 = a1 / a0;
        self.a2 = a2 / a0;
    }

    fn shelf(&mut self, sr: f32, freq: f32, gain_db: f32, high: bool) {
        let a = 10f32.powf(gain_db / 40.0);
        let w = 2.0 * PI * freq / sr;
        let (sn, cs) = (w.sin(), w.cos());
        let alpha = sn / 2.0 * 2f32.sqrt();
        let beta = 2.0 * a.sqrt() * alpha;
        if high {
            self.set(
                a * ((a + 1.0) + (a - 1.0) * cs + beta),
                -2.0 * a * ((a - 1.0) + (a + 1.0) * cs),
                a * ((a + 1.0) + (a - 1.0) * cs - beta),
                (a + 1.0) - (a - 1.0) * cs + beta,
                2.0 * ((a - 1.0) - (a + 1.0) * cs),
                (a + 1.0) - (a - 1.0) * cs - beta,
            );
        } else {
            self.set(
                a * ((a + 1.0) - (a - 1.0) * cs + beta),
                2.0 * a * ((a - 1.0) - (a + 1.0) * cs),
                a * ((a + 1.0) - (a - 1.0) * cs - beta),
                (a + 1.0) + (a - 1.0) * cs + beta,
                -2.0 * ((a - 1.0) + (a + 1.0) * cs),
                (a + 1.0) + (a - 1.0) * cs - beta,
            );
        }
    }

    fn notch(&mut self, sr: f32, freq: f32, q: f32) {
        let w = 2.0 * PI * freq / sr;
        let alpha = w.sin() / (2.0 * q);
        let cs = w.cos();
        self.set(1.0, -2.0 * cs, 1.0, 1.0 + alpha, -2.0 * cs, 1.0 - alpha);
    }

    fn pass(&mut self, sr: f32, freq: f32, q: f32, high: bool) {
        let w = 2.0 * PI * freq / sr;
        let alpha = w.sin() / (2.0 * q);
        let cs = w.cos();
        let (b0, b1) = if high { ((1.0 + cs) / 2.0, -(1.0 + cs)) } else { ((1.0 - cs) / 2.0, 1.0 - cs) };
        self.set(b0, b1, b0, 1.0 + alpha, -2.0 * cs, 1.0 - alpha);
    }

    #[inline]
    fn run(&mut self, x: f32) -> f32 {
        let y = self.b0 * x + self.z1;
        self.z1 = self.b1 * x - self.a1 * y + self.z2;
        self.z2 = self.b2 * x - self.a2 * y;
        y
    }
}

fn fft(re: &mut [f32], im: &mut [f32]) {
    let n = re.len();
    let mut j = 0;
    for i in 1..n {
        let mut bit = n >> 1;
        while j & bit != 0 {
            j ^= bit;
            bit >>= 1;
        }
        j ^= bit;
        if i < j {
            re.swap(i, j);
            im.swap(i, j);
        }
    }
    let mut len = 2;
    while len <= n {
        let ang = -2.0 * PI / len as f32;
        let (wr, wi) = (ang.cos(), ang.sin());
        for start in (0..n).step_by(len) {
            let (mut cr, mut ci) = (1.0f32, 0.0f32);
            for k in 0..len / 2 {
                let (a, b) = (start + k, start + k + len / 2);
                let tr = re[b] * cr - im[b] * ci;
                let ti = re[b] * ci + im[b] * cr;
                re[b] = re[a] - tr;
                im[b] = im[a] - ti;
                re[a] += tr;
                im[a] += ti;
                let nr = cr * wr - ci * wi;
                ci = cr * wi + ci * wr;
                cr = nr;
            }
        }
        len <<= 1;
    }
}

const FFT_N: usize = 2048;
const HOP: usize = 1024;
const MAX_NOTCHES: usize = 6;
const NOTCH_LIFE_FRAMES: u32 = 700; // ~15 s at 48 kHz

/// Detects sustained, isolated tones (acoustic feedback "howl") and notches them out.
struct FeedbackSuppressor {
    sr: f32,
    ring: Vec<f32>,
    pos: usize,
    since_hop: usize,
    window: Vec<f32>,
    re: Vec<f32>,
    im: Vec<f32>,
    cand_bin: usize,
    cand_frames: u32,
    cand_mag: [f32; 8],
    notches: Vec<(Biquad, u32)>,
}

impl FeedbackSuppressor {
    fn new(sr: f32) -> Self {
        let window = (0..FFT_N)
            .map(|i| 0.5 - 0.5 * (2.0 * PI * i as f32 / FFT_N as f32).cos())
            .collect();
        Self {
            sr,
            ring: vec![0.0; FFT_N],
            pos: 0,
            since_hop: 0,
            window,
            re: vec![0.0; FFT_N],
            im: vec![0.0; FFT_N],
            cand_bin: 0,
            cand_frames: 0,
            cand_mag: [0.0; 8],
            notches: Vec::new(),
        }
    }

    fn count(&self) -> usize {
        self.notches.len()
    }

    fn process(&mut self, x: f32, enabled: bool) -> f32 {
        let mut y = x;
        if enabled {
            for (n, _) in self.notches.iter_mut() {
                y = n.run(y);
            }
        }
        self.ring[self.pos] = y;
        self.pos = (self.pos + 1) % FFT_N;
        self.since_hop += 1;
        if self.since_hop >= HOP {
            self.since_hop = 0;
            self.notches.retain_mut(|(_, life)| {
                *life = life.saturating_sub(1);
                *life > 0
            });
            if enabled {
                self.analyse();
            } else {
                self.notches.clear();
            }
        }
        y
    }

    fn analyse(&mut self) {
        for i in 0..FFT_N {
            self.re[i] = self.ring[(self.pos + i) % FFT_N] * self.window[i];
            self.im[i] = 0.0;
        }
        fft(&mut self.re, &mut self.im);
        let half = FFT_N / 2;
        let mags: Vec<f32> = (0..half)
            .map(|i| (self.re[i] * self.re[i] + self.im[i] * self.im[i]).sqrt() / FFT_N as f32)
            .collect();
        let lo = (100.0 / self.sr * FFT_N as f32) as usize;
        let mut k = lo;
        for i in lo..half - 1 {
            if mags[i] > mags[k] {
                k = i;
            }
        }
        let peak = mags[k];
        let mean = mags[lo..].iter().sum::<f32>() / (half - lo) as f32;
        let mut second = 0.0f32;
        for (i, &m) in mags.iter().enumerate().skip(lo) {
            if (i as i32 - k as i32).abs() > 6 && m > second {
                second = m;
            }
        }
        let tonal = peak > 0.004 && peak > second * 4.0 && peak > mean * 20.0;
        if !tonal {
            self.cand_frames = 0;
            return;
        }
        if (k as i32 - self.cand_bin as i32).abs() <= 1 && self.cand_frames > 0 {
            self.cand_frames += 1;
        } else {
            self.cand_frames = 1;
        }
        self.cand_bin = k;
        let slot = (self.cand_frames as usize) % self.cand_mag.len();
        let earlier = self.cand_mag[slot];
        self.cand_mag[slot] = peak;
        // ~170 ms of a steady, not-decaying isolated tone.
        if self.cand_frames >= 8 && peak >= earlier * 0.8 {
            let (a, b, c) = (mags[k - 1], mags[k], mags[k + 1]);
            let denom = a - 2.0 * b + c;
            let off = if denom.abs() > 1e-12 { 0.5 * (a - c) / denom } else { 0.0 };
            let freq = (k as f32 + off) * self.sr / FFT_N as f32;
            if self.notches.len() >= MAX_NOTCHES {
                self.notches.remove(0);
            }
            let mut n = Biquad::passthrough();
            n.notch(self.sr, freq, 30.0);
            self.notches.push((n, NOTCH_LIFE_FRAMES));
            self.cand_frames = 0;
        }
    }
}

struct Gate {
    env: f32,
    floor: f32,
    hold: f32,
    g: f32,
    up: f32,
    down: f32,
    hold_len: f32,
}

impl Gate {
    fn new(sr: f32) -> Self {
        Self {
            env: 0.0,
            floor: 0.02,
            hold: 0.0,
            g: 0.0,
            up: 1.0 - (-1.0 / (sr * 0.004)).exp(),
            down: 1.0 - (-1.0 / (sr * 0.06)).exp(),
            hold_len: sr * 0.2,
        }
    }

    #[inline]
    fn run(&mut self, x: f32, enabled: bool) -> f32 {
        let a = x.abs();
        self.env += (a - self.env) * 0.002;
        if self.env < self.floor {
            self.floor = self.env;
        } else {
            self.floor += (self.env - self.floor) * 0.000004;
        }
        let thr = if enabled { (0.005f32).max(self.floor * 3.5) } else { 0.0 };
        if a > thr {
            self.hold = self.hold_len;
        } else if self.hold > 0.0 {
            self.hold -= 1.0;
        }
        let target = if !enabled || self.hold > 0.0 { 1.0 } else { 0.0 };
        let rate = if target > self.g { self.up } else { self.down };
        self.g += (target - self.g) * rate;
        x * self.g
    }
}

/// Two Hann-windowed read heads on a delay line moving at `ratio` speed (granular pitch shift).
struct PitchShifter {
    buf: Vec<f32>,
    w: usize,
    phase: f32,
    win: f32,
}

impl PitchShifter {
    const MASK: usize = 16383;

    fn new(sr: f32) -> Self {
        Self { buf: vec![0.0; Self::MASK + 1], w: 0, phase: 0.0, win: (sr * 0.05).round() }
    }

    #[inline]
    fn read(&self, delay: f32) -> f32 {
        let pos = self.w as f32 - delay;
        let base = pos.floor();
        let f = pos - base;
        let i = base as isize as usize;
        let a = self.buf[i & Self::MASK];
        let b = self.buf[(i + 1) & Self::MASK];
        a + (b - a) * f
    }

    #[inline]
    fn run(&mut self, x: f32, ratio: f32) -> f32 {
        self.buf[self.w & Self::MASK] = x;
        let p1 = self.phase;
        let p2 = (self.phase + 0.5) % 1.0;
        let g1 = 0.5 - 0.5 * (2.0 * PI * p1).cos();
        let g2 = 0.5 - 0.5 * (2.0 * PI * p2).cos();
        let y = self.read(p1 * self.win + 2.0) * g1 + self.read(p2 * self.win + 2.0) * g2;
        self.w = self.w.wrapping_add(1);
        self.phase += (1.0 - ratio) / self.win;
        if self.phase >= 1.0 {
            self.phase -= 1.0;
        } else if self.phase < 0.0 {
            self.phase += 1.0;
        }
        y
    }
}

struct Comb {
    buf: Vec<f32>,
    i: usize,
    store: f32,
}

impl Comb {
    fn new(len: usize) -> Self {
        Self { buf: vec![0.0; len], i: 0, store: 0.0 }
    }
    #[inline]
    fn run(&mut self, x: f32, feedback: f32, damp: f32) -> f32 {
        let out = self.buf[self.i];
        self.store = out * (1.0 - damp) + self.store * damp;
        self.buf[self.i] = x + self.store * feedback;
        self.i = (self.i + 1) % self.buf.len();
        out
    }
}

struct Allpass {
    buf: Vec<f32>,
    i: usize,
}

impl Allpass {
    fn new(len: usize) -> Self {
        Self { buf: vec![0.0; len], i: 0 }
    }
    #[inline]
    fn run(&mut self, x: f32) -> f32 {
        let b = self.buf[self.i];
        let out = b - x;
        self.buf[self.i] = x + b * 0.5;
        self.i = (self.i + 1) % self.buf.len();
        out
    }
}

struct Reverb {
    combs: Vec<Comb>,
    allpass: Vec<Allpass>,
}

impl Reverb {
    fn new(sr: f32) -> Self {
        let s = sr / 44100.0;
        let sc = |n: f32| ((n * s) as usize).max(1);
        Self {
            combs: [1116.0, 1188.0, 1277.0, 1356.0, 1422.0, 1491.0, 1557.0, 1617.0]
                .iter()
                .map(|&n| Comb::new(sc(n)))
                .collect(),
            allpass: [556.0, 441.0, 341.0, 225.0].iter().map(|&n| Allpass::new(sc(n))).collect(),
        }
    }
    #[inline]
    fn run(&mut self, x: f32) -> f32 {
        let input = x * 0.015;
        let mut y = 0.0;
        for c in self.combs.iter_mut() {
            y += c.run(input, 0.86, 0.25);
        }
        for a in self.allpass.iter_mut() {
            y = a.run(y);
        }
        y
    }
}

pub struct Chain {
    sr: f32,
    suppressor: FeedbackSuppressor,
    gate: Gate,
    pitch: PitchShifter,
    low: Biquad,
    high: Biquad,
    reverb: Reverb,
    echo_buf: Vec<f32>,
    echo_i: usize,
    limiter_env: f32,
    last_formant: f32,
    phone: [Biquad; 4],
    chorus_buf: Vec<f32>,
    chorus_i: usize,
    ring_ph: f32,
    trem_ph: f32,
    cho_ph: f32,
}

impl Chain {
    pub fn new(sr: f32) -> Self {
        let mut phone = [Biquad::passthrough(); 4];
        phone[0].pass(sr, 320.0, 0.8, true);
        phone[1].pass(sr, 320.0, 0.8, true);
        phone[2].pass(sr, 3200.0, 0.8, false);
        phone[3].pass(sr, 3200.0, 0.8, false);
        Self {
            phone,
            chorus_buf: vec![0.0; (sr * 0.06) as usize + 2],
            chorus_i: 0,
            ring_ph: 0.0,
            trem_ph: 0.0,
            cho_ph: 0.0,
            sr,
            suppressor: FeedbackSuppressor::new(sr),
            gate: Gate::new(sr),
            pitch: PitchShifter::new(sr),
            low: Biquad::passthrough(),
            high: Biquad::passthrough(),
            reverb: Reverb::new(sr),
            echo_buf: vec![0.0; (sr * 0.26) as usize],
            echo_i: 0,
            limiter_env: 0.0,
            last_formant: f32::NAN,
        }
    }

    pub fn feedback_notches(&self) -> usize {
        self.suppressor.count()
    }

    pub fn process(&mut self, input: &[f32], out: &mut [f32], p: &Params) {
        if p.formant != self.last_formant {
            self.last_formant = p.formant;
            self.low.shelf(self.sr, 400.0, -p.formant * 0.12, false);
            self.high.shelf(self.sr, 2500.0, p.formant * 0.12, true);
        }
        let ratio = 2f32.powf(p.pitch / 12.0);
        let gain = p.input_gain / 100.0 * 1.5;
        let k = p.distortion / 100.0 * 25.0;
        let echo_wet = p.echo / 100.0 * 0.7;
        let rev_wet = p.reverb / 100.0 * 0.9;
        let dry = 1.0 - p.reverb / 100.0 * 0.3;
        let ring = p.ring / 100.0;
        let trem = p.tremolo / 100.0 * 0.85;
        let cho = p.chorus / 100.0;
        let phone = p.phone / 100.0;
        let tau = 2.0 * PI;
        let (ring_step, trem_step, cho_step) = (tau * 55.0 / self.sr, tau * 5.5 / self.sr, tau * 0.9 / self.sr);
        let cl = self.chorus_buf.len();

        for (o, &i) in out.iter_mut().zip(input) {
            let mut x = self.suppressor.process(i * gain, p.suppress);
            x = self.gate.run(x, p.gate);
            x = self.pitch.run(x, ratio);
            x = self.high.run(self.low.run(x));
            if k > 0.0 {
                x = ((1.0 + k) * x) / (1.0 + k * x.abs());
            }
            if phone > 0.0 {
                let mut b = x;
                for f in self.phone.iter_mut() {
                    b = f.run(b);
                }
                x = x * (1.0 - phone) + b * 1.6 * phone;
            }
            if ring > 0.0 {
                x = x * (1.0 - ring) + x * self.ring_ph.sin() * ring * 1.4;
                self.ring_ph = (self.ring_ph + ring_step) % tau;
            }
            if trem > 0.0 {
                x *= 1.0 - trem * (0.5 + 0.5 * self.trem_ph.sin());
                self.trem_ph = (self.trem_ph + trem_step) % tau;
            }
            if cho > 0.0 {
                self.chorus_buf[self.chorus_i] = x;
                let tap = |delay: f32, buf: &[f32], i: usize| {
                    let pos = (i as f32 - delay + cl as f32) % cl as f32;
                    let (a, f) = (pos as usize % cl, pos.fract());
                    buf[a] * (1.0 - f) + buf[(a + 1) % cl] * f
                };
                let d1 = (0.016 + 0.004 * self.cho_ph.sin()) * self.sr;
                let d2 = (0.024 + 0.004 * (self.cho_ph * 1.27 + 1.5).sin()) * self.sr;
                let wet = (tap(d1, &self.chorus_buf, self.chorus_i) + tap(d2, &self.chorus_buf, self.chorus_i)) * 0.5;
                x = x * (1.0 - cho * 0.3) + wet * cho * 0.8;
                self.chorus_i = (self.chorus_i + 1) % cl;
                self.cho_ph = (self.cho_ph + cho_step) % tau;
            }
            let delayed = self.echo_buf[self.echo_i];
            self.echo_buf[self.echo_i] = x + delayed * 0.4;
            self.echo_i = (self.echo_i + 1) % self.echo_buf.len();
            let mut y = x * dry + delayed * echo_wet;
            if rev_wet > 0.0 {
                y += self.reverb.run(x) * rev_wet;
            }

            let a = y.abs();
            self.limiter_env = if a > self.limiter_env { a } else { self.limiter_env * 0.9998 };
            if self.limiter_env > 0.8 {
                y *= 0.8 / self.limiter_env;
            }
            *o = (y * 1.2).tanh() / 1.2f32.tanh();
        }
    }
}
