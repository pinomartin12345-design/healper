# Código fuente de Healper

La app publicada es un único `index.html` armado con estas piezas:

| Archivo | Qué tiene |
|---|---|
| `shell.html` | estructura de la página (barra lateral, cabecera, logo) |
| `app.css` | diseño (paleta oscura, tipografías, cabecera del paciente, diales) |
| `catalog.js` | poblaciones, campos de la anamnesis y evaluación, tests y cuestionarios |
| `app.js` | pantallas, ficha, sesiones, rutina, objetivos, bibliografía, respaldo |
| `features.js` | exportar a Word, reevaluación, evolución, ficha en blanco |
| `design.js` | piezas visuales: silueta, ilustraciones por zona, línea del tratamiento |
| `qol.js` | versión y novedades, aviso de actualización, «atrás», menú contextual, deshacer, gestos, atajos y buscador rápido |
| `native.js` | lo que cambia cuando Healper corre dentro de una app: en Android (Capacitor, carpeta `app/`) permiso de Google nativo, «Compartir» y aviso de fin del descanso; en Windows (Tauri, carpeta `desktop/`) conexión con Google por el navegador, «Guardar como», PDF con el programa de la PC y links al navegador |
| `fitness.js` | espacio Fitness: perfiles de entrenamiento, rutina por días, entrenar serie por serie, descanso, récords, progreso, medidas y constancia |
| `rutina.js` | rutina con dosis por partes, edición en el lugar, progresión en un toque, rutina dentro de la sesión y progreso por ejercicio |
| `crypto.js` | cifrado AES-GCM con clave derivada de la contraseña |
| `drive.js` | sincronización cifrada con Google Drive (versión publicada) |
| `cloud.js` | nube de Claude (versión que vive dentro de Claude) |
| `webboot.js`, `boot.js` | arranque, descargas, instalación y uso sin internet |

Para publicar cambios: subir el número en `APP_VERSION` y agregar la entrada en `CHANGELOG` (los dos en `qol.js`), correr `python3 build.py` y subir `index.html`, `version.json` y `sw.js` si cambió.
