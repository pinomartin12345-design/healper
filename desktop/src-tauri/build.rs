// Las órdenes que la página publicada de Healper puede pedirle a la app (ver capabilities/healper.json).
fn main() {
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(
        tauri_build::AppManifest::new().commands(&[
            "google_token",
            "google_salir",
            "guardar_archivo",
            "abrir_archivo",
            "abrir_externo",
        ]),
    ))
    .expect("no se pudo preparar la compilación de Healper");
}
