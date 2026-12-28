mod db;

use tauri::Manager;

#[tauri::command]
fn db_load_all(state: tauri::State<'_, db::Database>) -> Result<Option<serde_json::Value>, String> {
    state.load_all()
}

#[tauri::command]
fn db_save_all(
    state: tauri::State<'_, db::Database>,
    payload: serde_json::Value,
) -> Result<(), String> {
    state.save_all(payload)
}

#[tauri::command]
fn db_info(state: tauri::State<'_, db::Database>) -> Result<db::DbInfo, String> {
    state.info()
}

#[tauri::command]
fn db_reveal_folder(state: tauri::State<'_, db::Database>) -> Result<(), String> {
    state.reveal_folder()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .setup(|app| {
            let data_dir = app
                .path()
                .app_data_dir()
                .map_err(|e| format!("could not resolve app data directory: {e}"))?;
            let database = db::Database::new(&data_dir)?;
            app.manage(database);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            db_load_all,
            db_save_all,
            db_info,
            db_reveal_folder
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
