# FineVoice Changer

A desktop [real-time voice changer](https://finevoice.ai/real-time-voice-changer) built with Electron, React, TypeScript and a native Rust audio engine.

## Features

- [Real-time voice changing](https://finevoice.ai/real-time-voice-changer) from your microphone with low latency (Rust DSP engine via N-API, `cpal` for audio I/O)
- Voice effects library, a [soundboard](https://finevoice.ai/soundboard) and file-based voice conversion
- [AI sound-effect generation](https://finevoice.ai/ai-sound-effect-generator) through the FineVoice API (bring your own API key)
- No account or login required
- Windows and macOS builds

## Tech Stack

- **UI**: Electron + React + TypeScript (electron-vite)
- **Native engine**: Rust (`native/`, built as a `cdylib` with napi-rs)

## Prerequisites

- Node.js 18+
- Rust toolchain (stable) - <https://rustup.rs>
- Windows: Visual Studio Build Tools (C++); macOS: Xcode command line tools

## Getting Started

```bash
npm install
npm run dev
```

### FineVoice API key

AI sound-effect generation needs a FineVoice API key. Get a key at <https://api.finevoice.ai/>, then click the key icon in the top bar and paste it in. The key is encrypted with the OS keychain (Electron `safeStorage`) and stored locally; it is never written to the repository or sent anywhere except the FineVoice API.

## Scripts

```bash
npm run dev          # build native module and start in dev mode
npm run typecheck    # type-check main and renderer
npm run lint         # eslint
npm run format       # prettier
npm run build:win    # Windows installer
npm run build:mac    # macOS package
```

## Project Structure

```
src/main       Electron main process (IPC, audio control, API key storage)
src/preload    Preload bridge
src/renderer   React UI
native/        Rust audio engine (DSP, capture, playback)
scripts/       Build helpers
```

## AI voice (MeanVC2) models

The native engine can run [MeanVC2](https://github.com/ASLP-lab/MeanVC2) (Apache-2.0) zero-shot voice conversion on the CPU through ONNX Runtime (`native/src/ai.rs`, enabled with `engineSetAi(modelDir, speakerFile)` before `engineStart`). It needs three ONNX files plus a speaker file. The export flow is adapted from [iamjorj/voxel](https://github.com/iamjorj/voxel) (MIT).

| File | Content |
| --- | --- |
| `asr.onnx` | Kaldi fbank + Fast-U2++ content encoder: 16 kHz audio window to 40 ms content frames |
| `vc.onnx` | DiT converter (both ODE steps, fixed-size KV caches): content + speaker to mel chunk |
| `vocos.onnx` | Vocos vocoder (ISTFT as matrix math): mel to waveform |
| `meanvc.json` | Window sizes, cache lengths and delay read by the Rust engine |
| `*.spk` | A voice: 256 little-endian float32 (1 KB) |

### 1. Prepare MeanVC2

Python 3.11 is recommended (MeanVC2's target); run from the MeanVC2 checkout.

```bash
git clone https://github.com/ASLP-lab/MeanVC2.git
cd MeanVC2
pip install torch==2.5.1 torchaudio==2.5.1      # CPU is enough
pip install -r requirements.txt
pip install onnx onnxruntime
python initialization.py --task all             # downloads checkpoints from Hugging Face
```

`initialization.py` places the files the exporter reads: `preprocess/ckpts/fastu2pp_160ms.pt` (and `fastu2pp_80ms.pt`), `ckpts/pretrained_models/meanvc2_120ms_40ms.safetensors` (and `meanvc2_40ms_40ms`), `ckpts/vocos/vocos.pt`. It also downloads WavLM-Large, but `preprocess/ckpts/wavlm_large_finetune.pth` (ECAPA-TDNN) must be downloaded by hand from the Google Drive link it prints; it is only needed for step 3.

### 2. Export the ONNX models

```bash
python research/meanvc/export_meanvc.py <MeanVC2 dir> <out dir> 120ms
```

Use `40ms` instead of `120ms` for the lower-latency model (the 120ms model is the one tested in this repo). The script:

1. Re-implements Kaldi fbank as plain matrix ops and prepends it to the TorchScript Fast-U2++ encoder (`asr.onnx`), keeping the streaming attention/CNN caches and frame offset as inputs/outputs.
2. Rewrites the DiT step with static shapes: fixed-length KV caches per layer, rotary positions counted from the start of the cache, and both ODE steps in one call (`vc.onnx`).
3. Rewrites Vocos with its ISTFT as matrix math plus overlap-add (`vocos.onnx`).
4. Checks every part against the original PyTorch output (fbank, 6 streaming ASR calls, 6 DiT calls, Vocos at two lengths) and aborts if the difference is too large.
5. Writes `meanvc.json` with the chunk/block/cache sizes and the worst-case streaming delay.

Expected sizes: `asr.onnx` ~73 MB, `vc.onnx` ~68 MB, `vocos.onnx` ~35 MB.

### 3. Create a voice (`.spk`)

A voice is the 256-dim speaker embedding of a reference recording (a few seconds to ~30 s of clean speech from one person; get the person's consent).

```bash
mkdir ref && cp my_voice.wav ref/
python preprocess/extract_spk_emb.py --input_dir ref --output_dir spk --device cpu
python -c "import numpy as np; np.load('spk/my_voice.npy').astype('<f4').reshape(256).tofile('my_voice.spk')"
```

### 4. Test offline

```bash
cd native
cargo run --release --example aifile -- <out dir> my_voice.spk input_16k_mono.wav out.wav
```

It prints load time, CPU use and the slowest single run. `research/meanvc/stream_ort.py` is the equivalent Python reference loop (`python -I stream_ort.py <out dir> spk/my_voice.npy in.wav out.wav`).

Model files are not committed (`research/meanvc/models/` is git-ignored). MeanVC2 was trained partly on the Emilia dataset, some of which carries a non-commercial license: check the terms before shipping the models commercially.

## Contributing

Issues and pull requests are welcome. Please run `npm run lint` and `npm run typecheck` before submitting.

## License

[MIT](./LICENSE)
