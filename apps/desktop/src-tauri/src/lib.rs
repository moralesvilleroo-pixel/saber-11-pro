/// Arranca la ventana con el cliente sin conexión (apps/offline). El progreso se guarda en el
/// almacenamiento local del WebView, dentro de la carpeta de datos del usuario.
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("no se pudo iniciar Saber11 Pro");
}
