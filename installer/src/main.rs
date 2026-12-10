#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::{
    env,
    fs::{self, File},
    io::{Read, Seek, SeekFrom, Write},
    os::windows::process::CommandExt,
    path::{Path, PathBuf},
    process::Command,
    sync::{
        atomic::{AtomicBool, Ordering},
        Arc,
    },
    thread,
    time::Duration,
};

use base64::Engine;
use tao::{
    dpi::{LogicalSize, PhysicalPosition},
    event::{Event, WindowEvent},
    event_loop::{ControlFlow, EventLoopBuilder, EventLoopProxy},
    window::WindowBuilder,
};
use wry::WebViewBuilder;

const MAGIC: &[u8; 8] = b"FVPAYLD1";
const HTML: &str = include_str!("ui.html");
const LOGO: &[u8] = include_bytes!("../../build/icon.png");
const CREATE_NO_WINDOW: u32 = 0x0800_0000;
const DIR_NAME: &str = "FineVoice-Changer";

struct Payload {
    start: u64,
    len: u64,
    meta: serde_json::Value,
}

enum Ev {
    Js(String),
    Quit,
}

// signtool 会把证书表追加到文件尾，payload 结尾标记要在证书表之前找
fn payload_end(f: &mut File, len: u64) -> Option<u64> {
    let mut dos = [0u8; 0x40];
    f.seek(SeekFrom::Start(0)).ok()?;
    f.read_exact(&mut dos).ok()?;
    let pe = u32::from_le_bytes(dos[0x3C..0x40].try_into().ok()?) as u64;
    let mut hdr = [0u8; 24 + 112 + 40];
    f.seek(SeekFrom::Start(pe)).ok()?;
    f.read_exact(&mut hdr).ok()?;
    let dd = if u16::from_le_bytes([hdr[24], hdr[25]]) == 0x20b { 24 + 112 } else { 24 + 96 };
    let cert = u32::from_le_bytes(hdr[dd + 32..dd + 36].try_into().ok()?) as u64;
    let mut end = if cert > 0 && cert <= len { cert } else { len };
    let mut b = [0u8; 1];
    for _ in 0..8 {
        f.seek(SeekFrom::Start(end - 1)).ok()?;
        f.read_exact(&mut b).ok()?;
        if b[0] != 0 {
            break;
        }
        end -= 1;
    }
    Some(end)
}

// Layout: [payload][meta json][meta_len u32][payload_len u64][MAGIC]
fn read_payload(exe: &Path) -> Option<Payload> {
    let mut f = File::open(exe).ok()?;
    let total = f.metadata().ok()?.len();
    let end = payload_end(&mut f, total).unwrap_or(total);
    if end < 20 {
        return None;
    }
    let mut tail = [0u8; 20];
    f.seek(SeekFrom::Start(end - 20)).ok()?;
    f.read_exact(&mut tail).ok()?;
    if &tail[12..] != MAGIC {
        return None;
    }
    let meta_len = u32::from_le_bytes(tail[0..4].try_into().ok()?) as u64;
    let len = u64::from_le_bytes(tail[4..12].try_into().ok()?);
    let meta_start = end.checked_sub(20 + meta_len)?;
    let start = meta_start.checked_sub(len)?;
    let mut buf = vec![0u8; meta_len as usize];
    f.seek(SeekFrom::Start(meta_start)).ok()?;
    f.read_exact(&mut buf).ok()?;
    Some(Payload { start, len, meta: serde_json::from_slice(&buf).ok()? })
}

fn dir_size(p: &Path) -> u64 {
    let Ok(rd) = fs::read_dir(p) else { return 0 };
    rd.flatten()
        .map(|e| match e.metadata() {
            Ok(m) if m.is_dir() => dir_size(&e.path()),
            Ok(m) => m.len(),
            Err(_) => 0,
        })
        .sum()
}

fn default_dir() -> String {
    let base = env::var("LOCALAPPDATA").unwrap_or_else(|_| "C:\\".into());
    format!("{base}\\Programs\\{DIR_NAME}")
}

fn js_str(s: &str) -> String {
    serde_json::to_string(s).unwrap_or_else(|_| "\"\"".into())
}

fn send(p: &EventLoopProxy<Ev>, script: String) {
    let _ = p.send_event(Ev::Js(script));
}

fn extract(exe: &Path, pl: &Payload, to: &Path, mut on: impl FnMut(f64)) -> std::io::Result<()> {
    let mut src = File::open(exe)?;
    src.seek(SeekFrom::Start(pl.start))?;
    let mut dst = File::create(to)?;
    let mut buf = vec![0u8; 1 << 20];
    let (mut done, mut last) = (0u64, 0.0f64);
    while done < pl.len {
        let want = (pl.len - done).min(buf.len() as u64) as usize;
        let n = src.read(&mut buf[..want])?;
        if n == 0 {
            return Err(std::io::ErrorKind::UnexpectedEof.into());
        }
        dst.write_all(&buf[..n])?;
        done += n as u64;
        let r = done as f64 / pl.len as f64;
        if r - last > 0.02 {
            last = r;
            on(r);
        }
    }
    Ok(())
}

fn install(exe: PathBuf, pl: Option<Payload>, dir: String, p: EventLoopProxy<Ev>, busy: Arc<AtomicBool>) {
    let result: Result<(), String> = (|| {
        let Some(pl) = pl else {
            if !cfg!(debug_assertions) {
                return Err("installer payload not found".into());
            }
            // No payload (dev build): simulate so the UI can be previewed.
            for i in 1..=100 {
                thread::sleep(Duration::from_millis(40));
                send(&p, format!("fv.progress({})", i as f64 / 100.0));
            }
            return Ok(());
        };
        let tmp = env::temp_dir().join("fv-setup");
        let _ = fs::remove_dir_all(&tmp);
        fs::create_dir_all(&tmp).map_err(|e| e.to_string())?;
        let setup = tmp.join("setup.exe");
        extract(&exe, &pl, &setup, |r| send(&p, format!("fv.progress({:.4})", r * 0.08)))
            .map_err(|e| format!("extract: {e}"))?;

        let expected = pl.meta["installedSize"].as_u64().unwrap_or(1).max(1) as f64;
        let mut child = Command::new(&setup)
            .raw_arg(format!("/S /D={dir}"))
            .creation_flags(CREATE_NO_WINDOW)
            .spawn()
            .map_err(|e| format!("launch: {e}"))?;
        let status = loop {
            if let Some(s) = child.try_wait().map_err(|e| e.to_string())? {
                break s;
            }
            let r = (dir_size(Path::new(&dir)) as f64 / expected).min(0.99);
            send(&p, format!("fv.progress({:.4})", 0.08 + r * 0.9));
            thread::sleep(Duration::from_millis(200));
        };
        let _ = fs::remove_dir_all(&tmp);
        let found = Path::new(&dir).join("finevoice-changer.exe").exists();
        let _ = fs::write(
            env::temp_dir().join("fv-setup.log"),
            format!("dir={dir}\nexit={:?}\nfound={found}\n", status.code()),
        );
        if status.success() && !found {
            Err(format!("no files written to {dir}"))
        } else if status.success() {
            Ok(())
        } else {
            Err(format!("setup exit code {}", status.code().unwrap_or(-1)))
        }
    })();
    busy.store(false, Ordering::SeqCst);
    match result {
        Ok(()) => send(&p, "fv.done()".into()),
        Err(e) => send(&p, format!("fv.fail({})", js_str(&e))),
    }
}

// Fallback when WebView2 is missing: run the stock installer with its own UI.
fn run_plain(exe: &Path, pl: &Payload) {
    let tmp = env::temp_dir().join("fv-setup");
    let _ = fs::create_dir_all(&tmp);
    let setup = tmp.join("setup.exe");
    if extract(exe, pl, &setup, |_| {}).is_ok() {
        let _ = Command::new(&setup).status();
    }
}

fn main() {
    std::panic::set_hook(Box::new(|i| {
        let _ = fs::write(env::temp_dir().join("fv-setup-panic.log"), i.to_string());
    }));
    let exe = env::current_exe().unwrap_or_default();
    let payload = read_payload(&exe);
    let (name, version) = match &payload {
        Some(p) => (
            p.meta["name"].as_str().unwrap_or("FineVoice Changer").to_string(),
            p.meta["version"].as_str().unwrap_or("").to_string(),
        ),
        None => ("FineVoice Changer".into(), "dev".into()),
    };
    let dir0 = default_dir();
    let logo = base64::engine::general_purpose::STANDARD.encode(LOGO);
    let html = HTML.replace("{{LOGO}}", &logo);
    let init = format!(
        "window.FV={{name:{},version:{},dir:{}}};",
        js_str(&name),
        js_str(&version),
        js_str(&dir0)
    );

    let event_loop = EventLoopBuilder::<Ev>::with_user_event().build();
    let proxy = event_loop.create_proxy();
    // 命令行 --auto=<dir> 不经界面直接安装，用于自动化验证
    if let Some(d) = env::args().find_map(|a| a.strip_prefix("--auto=").map(str::to_string)) {
        install(exe, payload, d, proxy, Arc::new(AtomicBool::new(true)));
        return;
    }
    let window = WindowBuilder::new()
        .with_title(format!("{name} Setup"))
        .with_inner_size(LogicalSize::new(780.0, 500.0))
        .with_resizable(false)
        .with_decorations(false)
        .with_maximizable(false)
        .build(&event_loop)
        .expect("window");
    if let Some(m) = window.current_monitor() {
        let (ms, ws) = (m.size(), window.outer_size());
        window.set_outer_position(PhysicalPosition::new(
            m.position().x + (ms.width.saturating_sub(ws.width) / 2) as i32,
            m.position().y + (ms.height.saturating_sub(ws.height) / 2) as i32,
        ));
    }

    let busy = Arc::new(AtomicBool::new(false));
    let (ipc_proxy, ipc_busy, ipc_exe) = (proxy.clone(), busy.clone(), exe.clone());
    let payload_cell = Arc::new(std::sync::Mutex::new(payload));
    let ipc_payload = payload_cell.clone();
    let dir_cell = Arc::new(std::sync::Mutex::new(dir0));
    let ipc_dir = dir_cell.clone();

    let built = WebViewBuilder::new()
        .with_initialization_script(&init)
        .with_html(html)
        .with_ipc_handler({
            move |req| {
                let msg = req.body().as_str();
                let v: serde_json::Value = serde_json::from_str(msg).unwrap_or_default();
                match v["cmd"].as_str().unwrap_or("") {
                    "close" => {
                        if !ipc_busy.load(Ordering::SeqCst) {
                            let _ = ipc_proxy.send_event(Ev::Quit);
                        }
                    }
                    "min" => send(&ipc_proxy, "__min".into()),
                    "drag" => send(&ipc_proxy, "__drag".into()),
                    "browse" => {
                        let p = ipc_proxy.clone();
                        let name = DIR_NAME.to_string();
                        thread::spawn(move || {
                            if let Some(d) = rfd::FileDialog::new().pick_folder() {
                                let s = d.to_string_lossy().to_string();
                                let s = if s.ends_with(&name) { s } else { d.join(&name).to_string_lossy().to_string() };
                                send(&p, format!("fv.setDir({})", js_str(&s)));
                            }
                        });
                    }
                    "install" => {
                        let dir = v["dir"].as_str().unwrap_or("").trim().to_string();
                        if dir.len() < 4 || !dir.contains(':') || dir.contains('"') {
                            send(&ipc_proxy, "fv.badDir()".into());
                            return;
                        }
                        if ipc_busy.swap(true, Ordering::SeqCst) {
                            return;
                        }
                        *ipc_dir.lock().unwrap() = dir.clone();
                        let (p, b, e) = (ipc_proxy.clone(), ipc_busy.clone(), ipc_exe.clone());
                        let pl = ipc_payload.lock().unwrap().take();
                        thread::spawn(move || install(e, pl, dir, p, b));
                    }
                    "launch" => {
                        let d = ipc_dir.lock().unwrap().clone();
                        let _ = Command::new(Path::new(&d).join("finevoice-changer.exe")).current_dir(&d).spawn();
                        let _ = ipc_proxy.send_event(Ev::Quit);
                    }
                    _ => {}
                }
            }
        })
        .build(&window);

    let webview = match built {
        Ok(w) => w,
        Err(_) => {
            if let Some(pl) = payload_cell.lock().unwrap().take() {
                run_plain(&exe, &pl);
            }
            return;
        }
    };

    event_loop.run(move |event, _, flow| {
        *flow = ControlFlow::Wait;
        match event {
            Event::UserEvent(Ev::Js(s)) => match s.as_str() {
                "__min" => window.set_minimized(true),
                "__drag" => {
                    let _ = window.drag_window();
                }
                _ => {
                    let _ = webview.evaluate_script(&s);
                }
            },
            Event::UserEvent(Ev::Quit) => *flow = ControlFlow::Exit,
            Event::WindowEvent { event: WindowEvent::CloseRequested, .. } => {
                if !busy.load(Ordering::SeqCst) {
                    *flow = ControlFlow::Exit;
                }
            }
            _ => {}
        }
    });
}
