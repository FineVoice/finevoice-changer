# mvc_onnx

Folder for MeanVC2 ONNX models. Model files are not committed.

## Which files the client needs

| File | Used for | Where to get it |
| --- | --- | --- |
| `asr.onnx`, `vc.onnx`, `vocos.onnx`, `meanvc.json` | Real-time conversion in the app | Export them yourself (see below) |
| `*.spk` | A voice (256 float32, 1 KB) | Built-in samples, "Create my voice" in the app, or the speaker encoder below |
| `speaker/speaker.int8.onnx` or `speaker/speaker.onnx` | Optional: compute a `.spk` locally | Hugging Face (below) |

## Download the speaker encoder

Source: <https://huggingface.co/DennisFs/MeanVC2-speaker-onnx> (WavLM-Large + ECAPA-TDNN, CC BY-SA 3.0), exported from the upstream MeanVC2 checkpoint with our own `export_speaker.py` (included in that repository).

| File | Size |
| --- | --- |
| `speaker/speaker.int8.onnx` | 388 MB (recommended, INT8 per-channel dynamic quantization, about 2.4x faster, cosine >= 0.999 vs the PyTorch original) |
| `speaker/speaker.onnx` | 1.3 GB (FP32, cosine >= 0.9999998) |

Download with the Hugging Face CLI:

```bash
pip install -U "huggingface_hub[cli]"
huggingface-cli download DennisFs/MeanVC2-speaker-onnx speaker/speaker.int8.onnx NOTICE SHA256SUMS --local-dir mvc_onnx
```

Or download a single file directly:

```bash
curl -L -o mvc_onnx/speaker.int8.onnx https://huggingface.co/DennisFs/MeanVC2-speaker-onnx/resolve/main/speaker/speaker.int8.onnx
```

PowerShell:

```powershell
Invoke-WebRequest -Uri "https://huggingface.co/DennisFs/MeanVC2-speaker-onnx/resolve/main/speaker/speaker.int8.onnx" -OutFile mvc_onnx\speaker.int8.onnx
```

Check the file against `SHA256SUMS` from the same repository (`Get-FileHash <file>` on Windows, `sha256sum` elsewhere).

### Make a `.spk`

Input `wav`: `[1, samples]` float32, 16 kHz mono, first 15 s only. Output `embedding`: `[1, 256]` float32, not normalized.

```python
import numpy as np, onnxruntime as ort, soundfile as sf
wav, sr = sf.read('my_voice.wav', dtype='float32')   # must be 16 kHz mono
wav = wav[: 15 * 16000][None]
emb = ort.InferenceSession('mvc_onnx/speaker.int8.onnx').run(None, {'wav': wav})[0]
emb.astype('<f4').reshape(256).tofile('my_voice.spk')
```

## Get `asr.onnx`, `vc.onnx`, `vocos.onnx`

These come from this repository's own export (`research/meanvc/export_meanvc.py`); see "AI voice (MeanVC2) models" in the [main README](../README.md). Put the three files, `meanvc.json` and the `.spk` voices in `research/meanvc/models/` for development (packaged into `resources/ai` by `electron-builder.yml`).

The community export [kiarina/MeanVC2-ONNX](https://huggingface.co/kiarina/MeanVC2-ONNX) uses a different graph split (`fbank`, `asr`, `gtm`, `dit`, `vocos`), so its files are not drop-in replacements for this app. Only its speaker encoder has the same input/output interface (`wav` -> `embedding`), so it is interchangeable with the encoder above.

## Licenses

- MeanVC2 conversion graphs: Apache-2.0.
- Speaker encoder: CC BY-SA 3.0; keep the `NOTICE` and `licenses/` from the Hugging Face repository when you redistribute it.
- Only use reference voices with the speaker's consent.
