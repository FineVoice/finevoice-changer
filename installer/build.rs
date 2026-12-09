fn main() {
    if std::env::var("CARGO_CFG_TARGET_OS").as_deref() == Ok("windows") {
        let mut res = winresource::WindowsResource::new();
        res.set_icon("../build/icon.ico");
        res.set("ProductName", "FineVoice Changer");
        res.set("FileDescription", "FineVoice Changer Setup");
        if let Err(e) = res.compile() {
            println!("cargo:warning=resource compile skipped: {e}");
        }
    }
}
