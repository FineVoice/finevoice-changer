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

## Contributing

Issues and pull requests are welcome. Please run `npm run lint` and `npm run typecheck` before submitting.

## License

[MIT](./LICENSE)
