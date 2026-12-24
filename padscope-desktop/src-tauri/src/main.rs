#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

// PadScope: la interfaz (src/index.html) lee el joystick con la Gamepad API
// del WebView2 de Windows, incluida la vibración. El lado Rust solo abre la
// ventana; no hace falta ningún comando nativo por ahora.
fn main() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("error al iniciar PadScope");
}
