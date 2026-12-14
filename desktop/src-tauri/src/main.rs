// Healper para Windows: una ventana propia que abre la Healper publicada (se actualiza sola)
// y le suma lo que el navegador no puede hacer bien dentro de un programa:
// conectar Google Drive por el navegador, guardar archivos con «Guardar como»,
// abrir los PDF con el programa de la PC y mandar los links externos al navegador.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod google;

use base64::Engine;
use std::path::PathBuf;
use std::sync::Arc;
use tauri::webview::NewWindowResponse;
use tauri::{Manager, Url, WebviewUrl, WebviewWindowBuilder};
use tauri_plugin_dialog::DialogExt;
use tauri_plugin_opener::OpenerExt;

const INICIO: &str = "https://pinomartin12345-design.github.io/healper/";

/// La dirección de la app. Solo en las compilaciones de prueba se puede cambiar con HEALPER_URL.
fn inicio() -> String {
    #[cfg(debug_assertions)]
    if let Ok(u) = std::env::var("HEALPER_URL") {
        return u;
    }
    INICIO.to_string()
}

struct Estado {
    google: google::Google,
}

fn es_de_healper(u: &Url) -> bool {
    u.as_str().starts_with(&inicio())
}

/// Abre una dirección web en el navegador de la PC (solo http, https y mailto).
fn abrir_web(app: &tauri::AppHandle, url: &str) -> Result<(), String> {
    let u = Url::parse(url).map_err(|e| e.to_string())?;
    if !matches!(u.scheme(), "https" | "http" | "mailto") {
        return Err("Esa dirección no se puede abrir".into());
    }
    app.opener().open_url(u.as_str(), None::<&str>).map_err(|e| e.to_string())
}

fn al_frente(app: &tauri::AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.unminimize();
        let _ = w.show();
        let _ = w.set_focus();
    }
}

/// Un nombre de archivo que Windows acepta.
fn nombre_limpio(n: &str) -> String {
    let mut s: String = n
        .chars()
        .map(|c| if c.is_control() || "<>:\"/\\|?*".contains(c) { '-' } else { c })
        .collect();
    s = s.trim().trim_matches('.').to_string();
    if s.chars().count() > 150 {
        s = s.chars().rev().take(150).collect::<Vec<_>>().into_iter().rev().collect();
    }
    if s.is_empty() {
        s = "archivo".into();
    }
    s
}

fn extension(n: &str) -> Option<String> {
    std::path::Path::new(n).extension().and_then(|e| e.to_str()).map(|e| e.to_lowercase())
}

fn tipo(ext: &str) -> &'static str {
    match ext {
        "pdf" => "Documento PDF",
        "docx" => "Documento de Word",
        "json" => "Respaldo de Healper",
        "png" | "jpg" | "jpeg" | "webp" => "Imagen",
        _ => "Archivo",
    }
}

fn decodificar(datos: &str) -> Result<Vec<u8>, String> {
    base64::engine::general_purpose::STANDARD.decode(datos).map_err(|e| e.to_string())
}

#[tauri::command]
async fn google_token(app: tauri::AppHandle, interactive: bool) -> Result<google::Token, String> {
    let a = app.clone();
    let r = tauri::async_runtime::spawn_blocking(move || {
        let st = a.state::<Estado>();
        let abrir = |u: &str| abrir_web(&a, u);
        st.google.token(interactive, &abrir)
    })
    .await
    .map_err(|e| e.to_string())?;
    if interactive {
        al_frente(&app);
    }
    r
}

#[tauri::command]
async fn google_salir(app: tauri::AppHandle) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || app.state::<Estado>().google.salir())
        .await
        .map_err(|e| e.to_string())
}

/// «Guardar como»: devuelve false si la persona cancela.
#[tauri::command]
async fn guardar_archivo(app: tauri::AppHandle, window: tauri::WebviewWindow, nombre: String, datos: String) -> Result<bool, String> {
    let bytes = decodificar(&datos)?;
    drop(datos);
    let nombre = nombre_limpio(&nombre);
    tauri::async_runtime::spawn_blocking(move || {
        let mut d = app.dialog().file().set_title("Guardar").set_file_name(&nombre).set_parent(&window);
        if let Some(e) = extension(&nombre) {
            d = d.add_filter(tipo(&e), &[e.as_str()]);
        }
        match d.blocking_save_file() {
            None => Ok(false),
            Some(p) => {
                let p = p.into_path().map_err(|e| e.to_string())?;
                std::fs::write(&p, &bytes).map_err(|e| format!("No se pudo guardar: {e}"))?;
                Ok(true)
            }
        }
    })
    .await
    .map_err(|e| e.to_string())?
}

/// Abre un archivo (por ejemplo un PDF) con el programa que la PC tenga para eso.
#[tauri::command]
async fn abrir_archivo(app: tauri::AppHandle, nombre: String, datos: String) -> Result<(), String> {
    let bytes = decodificar(&datos)?;
    drop(datos);
    let dir: PathBuf = std::env::temp_dir().join("Healper");
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let p = dir.join(nombre_limpio(&nombre));
    std::fs::write(&p, &bytes).map_err(|e| format!("No se pudo abrir: {e}"))?;
    app.opener().open_path(p.to_string_lossy(), None::<&str>).map_err(|e| e.to_string())
}

#[tauri::command]
fn abrir_externo(app: tauri::AppHandle, url: String) -> Result<(), String> {
    abrir_web(&app, &url)
}

/// Borra los PDF que se abrieron en sesiones anteriores.
fn limpiar_temporales() {
    let dir = std::env::temp_dir().join("Healper");
    let _ = std::fs::remove_dir_all(dir);
}

fn main() {
    limpiar_temporales();
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| al_frente(app)))
        .plugin(tauri_plugin_window_state::Builder::default().build())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .manage(Estado {
            google: google::Google::new(google::Cfg::default(), Arc::new(google::Credenciales)),
        })
        .invoke_handler(tauri::generate_handler![
            google_token,
            google_salir,
            guardar_archivo,
            abrir_archivo,
            abrir_externo
        ])
        .setup(|app| {
            let h = app.handle().clone();
            let h2 = app.handle().clone();
            let url: Url = inicio().parse().expect("dirección de Healper");
            WebviewWindowBuilder::new(app, "main", WebviewUrl::External(url))
                .title("Healper")
                .inner_size(1280.0, 820.0)
                .min_inner_size(360.0, 560.0)
                .center()
                .background_color(tauri::window::Color(11, 20, 23, 255))
                .disable_drag_drop_handler()
                .use_https_scheme(true)
                // lo que no es Healper se abre en el navegador de la PC
                .on_navigation(move |u| {
                    if es_de_healper(u) || matches!(u.scheme(), "about" | "data" | "blob") {
                        return true;
                    }
                    if matches!(u.scheme(), "http" | "https" | "mailto") {
                        let _ = abrir_web(&h, u.as_str());
                    }
                    false
                })
                .on_new_window(move |u, _| {
                    if matches!(u.scheme(), "http" | "https" | "mailto") {
                        let _ = abrir_web(&h2, u.as_str());
                    }
                    NewWindowResponse::Deny
                })
                .build()?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("no se pudo abrir Healper");
}

#[cfg(test)]
mod pruebas {
    use super::*;

    #[test]
    fn nombres_que_windows_acepta() {
        assert_eq!(nombre_limpio("respaldo-healper-2026-12-14.json"), "respaldo-healper-2026-12-14.json");
        assert_eq!(nombre_limpio("Ficha: Ana/Pérez?.docx"), "Ficha- Ana-Pérez-.docx");
        assert_eq!(nombre_limpio("..\\..\\x.pdf"), "-..-x.pdf");
        assert_eq!(nombre_limpio("  "), "archivo");
        assert!(nombre_limpio(&"a".repeat(400)).chars().count() <= 150);
        assert_eq!(extension("Ficha.DOCX").as_deref(), Some("docx"));
    }

    /// El pedido de la página llega solo con el origen (https://sitio/), sin la carpeta:
    /// un permiso limitado a /healper/ deja a la app sin poder conectar con Google.
    #[test]
    fn el_permiso_de_la_pagina_va_por_sitio() {
        let c: serde_json::Value = serde_json::from_str(include_str!("../capabilities/healper.json")).unwrap();
        let urls = c["remote"]["urls"].as_array().unwrap();
        assert!(!urls.is_empty());
        for u in urls {
            let u = u.as_str().unwrap();
            let sin = u.strip_suffix("/*").expect("tiene que terminar en /*");
            assert!(!sin.trim_start_matches("https://").contains('/'), "{u} no puede tener carpeta");
            assert!(INICIO.starts_with(sin), "{u} tiene que ser el sitio de {INICIO}");
        }
    }
}
