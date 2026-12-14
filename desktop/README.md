# Healper para Windows

Programa de Windows hecho con [Tauri 2](https://tauri.app). Abre la Healper publicada
(`https://pinomartin12345-design.github.io/healper/`) en su propia ventana, así que se actualiza sola,
y le suma lo que una vista web no puede hacer:

- **Google Drive**: Google no deja iniciar sesión dentro de un programa, así que se abre el navegador,
  Google vuelve a una dirección local (127.0.0.1) y la app cambia el código por los permisos (PKCE).
  El permiso de larga duración queda en el Administrador de credenciales de Windows. Ver `src-tauri/src/google.rs`.
- **Guardar como** para respaldos y Word, **PDF** con el programa de la PC y **links** al navegador.

La página solo puede pedirle a la app las cinco órdenes de `src-tauri/capabilities/healper.json`.

GitHub lo compila solo (`.github/workflows/windows.yml`) y publica el instalador en
`releases/download/windows/Healper-Windows.exe`. Necesita el secreto del repo `HEALPER_GSECRET`
(el secreto del cliente de OAuth «Healper Windows»; Google lo pide aunque en un programa de escritorio no es secreto).

Pruebas: `cd src-tauri && cargo test`.
