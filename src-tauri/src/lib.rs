mod commands;
mod processing;
mod state;

use state::AppState;
use std::sync::Mutex;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .manage(Mutex::new(AppState::default()))
        .invoke_handler(tauri::generate_handler![
            commands::file::open_image,
            commands::file::get_current_image,
            commands::process::apply_adjustments,
            commands::process::reset_adjustments,
            commands::process::get_histogram,
            commands::export::export_image,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
