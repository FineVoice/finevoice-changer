# FineVoice Changer

A desktop [real-time voice changer](https://finevoice.ai/real-time-voice-changer) built with Electron, React, TypeScript and a native Rust audio engine.

![FineVoice Changer](docs/app-home.png)

## Download

- Windows: [FineVoice-Changer-Setup-1.0.3.exe](https://github.com/FineVoice/finevoice-changer/releases/latest/download/FineVoice-Changer-Setup-1.0.3.exe) (signed installer, also on the [Releases](https://github.com/FineVoice/finevoice-changer/releases) page)

## Features

- [Real-time voice changing](https://finevoice.ai/real-time-voice-changer) from your microphone with low latency (Rust DSP engine via N-API, `cpal` for audio I/O)
- Voice effects library, a [soundboard](https://finevoice.ai/soundboard) and file-based voice conversion
- AI voices: offline zero-shot voice conversion (MeanVC2 on ONNX Runtime, CPU only, about 0.4 s latency)
- Custom AI voices: upload a few seconds of speech and use that voice in real time
- [AI sound-effect generation](https://finevoice.ai/ai-sound-effect-generator) through your FineVoice account
- Real-time voice changing, effects and the soundboard work without an account; sign in only for AI sound effects and custom voices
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

### Signing in

AI sound-effect generation and custom-voice creation need a FineVoice account. Click the person icon in the top bar: the app opens finevoice.ai in your browser (OAuth 2.0 authorization code + PKCE with a `127.0.0.1` loopback callback, client `finevoice-changer-desktop`). Tokens are encrypted with the OS keychain (Electron `safeStorage`) in `auth.bin` under the user data folder and are never written to the repository. Sign out from the same icon; an expired session (401) is cleared automatically.

## Using AI voices

Open the **AI** category. Built-in AI voices work offline once the app is installed. AI conversion adds about 0.4 s of latency, so wear headphones: with speakers the microphone picks up the output and you hear an echo.

The Tune panel applies pitch, timbre, reverb, echo and distortion on top of the AI output. For the best likeness keep them at 0 (use **Restore preset**).

### Create my voice

Click **Create my voice** in the AI category, choose a recording, give it a name (and optionally an avatar), then submit.

- Format: wav, mp3, m4a, flac, ogg or aac, at most 5 MB.
- Length: 3-30 s. Only the first 15 s are used, so 3-15 s of clean, single-speaker speech works best (no music, noise or reverb).
- Only use recordings you have the right to use, such as your own voice or with the speaker's consent.
- The audio is uploaded to the FineVoice speaker-embedding service (`POST /v1/api/render/speaker`), which returns a 1 KB `.spk` file. It is saved to `<userData>/voices/<id>.spk` and used locally; conversion itself never leaves your machine.
- This step requires you to be signed in (see above); the sign-in flow starts if you are not, or if the session has expired (401).
- Errors: 400 audio does not meet the requirements, 413 file over 5 MB, 429 rate limited (retry later), 502/503 service unavailable.
- Deleting a custom voice also deletes its `.spk` file.

## Scripts

```bash
npm run dev          # build native module and start in dev mode
npm run typecheck    # type-check main and renderer
npm run lint         # eslint
npm run format       # prettier
npm run build:win    # Windows installer (NSIS payload wrapped by the custom installer)
npm run build:mac    # macOS package
```

## Project Structure

```
src/main       Electron main process (IPC, audio control, sign-in and custom voice storage)
src/preload    Preload bridge
src/renderer   React UI (CustomVoice.tsx: create-voice dialog)
native/        Rust audio engine (DSP, capture, playback, ai.rs MeanVC2 inference)
installer/     Custom Windows installer UI (Rust)
research/      MeanVC2 ONNX export and reference scripts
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

### How the app uses the models

```
mic (any rate) -> resample 16 kHz -> asr.onnx -> vc.onnx (+ .spk) -> vocos.onnx -> resample -> DSP chain -> output / virtual cable
```

- The model folder is `research/meanvc/models/` in development and `resources/ai` in the packaged app (copied by `extraResources` in `electron-builder.yml`). It must contain the three ONNX files, `meanvc.json` and the built-in `.spk` files.
- Built-in voices are `man.spk`, `egirl.spk` and `grandpa.spk`; the voice's `ai` field (`src/renderer/src/data.ts`) selects the file. Custom voices use `custom:<id>`, resolved to `<userData>/voices/<id>.spk` (see "Create my voice").
- `engine:start` (`src/main/index.ts`) calls `engineSetAi(modelDir, speakerFile)` for AI voices and `engineSetAi('', '')` for normal voices.
- Inference runs on the CPU in a worker thread of the Rust engine (`native/src/ai.rs`, `ort` 2.0.0-rc.15); no GPU or network is needed. Expect about 0.4-0.5 s of end-to-end latency with the 120ms model.
- The reverb, echo, distortion, pitch and formant effects run after the AI output.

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

A voice is the 256-dim speaker embedding of a reference recording (a few seconds to ~30 s of clean speech from one person; get the person's consent). The app normally gets it from the FineVoice service (see "Create my voice"); you can also compute it yourself.

#### Option A: speaker encoder ONNX (no PyTorch)

Download the WavLM-Large + ECAPA-TDNN speaker encoder from Hugging Face: <https://huggingface.co/DennisFs/MeanVC2-speaker-onnx>. It is exported from the upstream MeanVC2 checkpoint with our own `export_speaker.py` (included in that repository).

| File | Size | Notes |
| --- | --- | --- |
| `speaker/speaker.onnx` | 1.3 GB | FP32 |
| `speaker/speaker.int8.onnx` | 388 MB | INT8 (per-channel dynamic quantization), about 2.4x faster, cosine >= 0.999 vs the PyTorch original |

Input `wav`: `[1, samples]` float32, 16 kHz mono (decode, average to mono, resample, keep the first 15 s). Output `embedding`: `[1, 256]` float32, not normalized. Verify downloads with the repo's `SHA256SUMS`.

```python
import numpy as np, onnxruntime as ort, soundfile as sf
wav, sr = sf.read('my_voice.wav', dtype='float32')          # must be 16 kHz mono
wav = wav[: 15 * 16000][None]
emb = ort.InferenceSession('speaker/speaker.int8.onnx').run(None, {'wav': wav})[0]
emb.astype('<f4').reshape(256).tofile('my_voice.spk')
```

#### Option B: original PyTorch script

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

Model files are not committed (`research/meanvc/models/` is git-ignored). To build or run the app with AI voices, export them with the steps above and place the files in that folder (the `mvc_onnx/` folder in the repo is a placeholder for exported models).

### Licenses and credits

- MeanVC2: Apache-2.0, <https://github.com/ASLP-lab/MeanVC2>.
- ONNX export approach: [iamjorj/voxel](https://github.com/iamjorj/voxel), MIT.
- MeanVC2's code is Apache-2.0, and its authors list the Emilia dataset as training data.
- The `man.spk` sample voice is CC BY; keep its attribution when you redistribute it.
- The speaker encoder ONNX on Hugging Face is CC BY-SA 3.0 (exported from the upstream checkpoint with our own script); see its `NOTICE` and `licenses/` before redistributing.

## Windows installer

`npm run build:win` builds the app with electron-builder (silent NSIS payload `dist/*-payload.exe`), then `scripts/make-installer.mjs` compiles `installer/` (Rust) and appends the payload to produce `dist/FineVoice-Changer-Setup-<version>.exe`. Sign that final file before distributing. AI models are shipped under `resources/ai` (`extraResources`).

## Contributing

Issues and pull requests are welcome. Please run `npm run lint` and `npm run typecheck` before submitting.

## License

[MIT](./LICENSE)
