//! Conexión con Google Drive para la app de escritorio.
//!
//! Google no deja iniciar sesión dentro de una vista web incrustada, así que se hace como en
//! cualquier programa de escritorio: se abre el navegador, la persona acepta, Google vuelve a
//! una dirección local (127.0.0.1) que la app escucha un momento, y la app cambia ese código por
//! los permisos (con PKCE). El permiso de larga duración se guarda en el Administrador de
//! credenciales de Windows y con él la app consigue permisos nuevos sin volver a preguntar.

use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use base64::Engine;
use serde::Serialize;
use serde_json::Value;
use sha2::{Digest, Sha256};
use std::collections::HashMap;
use std::io::{BufRead, BufReader, Write};
use std::net::{TcpListener, TcpStream};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

pub const CLIENT_ID: &str = "388910552574-mgahu5n5o18sv792jh8npkie15h7o5hq.apps.googleusercontent.com";
/// Google pide el «secreto» también a los programas de escritorio, aunque en ellos no es secreto
/// (queda dentro del programa). Se agrega al compilar para que no quede escrito en el repositorio.
const CLIENT_SECRET: Option<&str> = option_env!("HEALPER_GSECRET");

/// El secreto sin espacios ni saltos de línea que se hayan colado al pegarlo en GitHub.
fn secreto() -> Option<&'static str> {
    CLIENT_SECRET.map(str::trim).filter(|s| !s.is_empty())
}
pub const SCOPE: &str = "https://www.googleapis.com/auth/drive.appdata";
/// Tiempo máximo para aceptar en el navegador.
const ESPERA: Duration = Duration::from_secs(300);

#[derive(Clone)]
pub struct Cfg {
    pub auth: String,
    pub token: String,
    pub revoke: String,
}

impl Default for Cfg {
    fn default() -> Self {
        Cfg {
            auth: "https://accounts.google.com/o/oauth2/v2/auth".into(),
            token: "https://oauth2.googleapis.com/token".into(),
            revoke: "https://oauth2.googleapis.com/revoke".into(),
        }
    }
}

#[derive(Serialize, Debug, Clone, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Token {
    pub access_token: String,
    pub expires_in: u64,
}

/// Guarda el permiso de larga duración. En Windows, en el Administrador de credenciales.
pub trait Almacen: Send + Sync {
    fn leer(&self) -> Option<String>;
    fn guardar(&self, v: &str);
    fn borrar(&self);
}

pub struct Credenciales;

impl Credenciales {
    fn entrada() -> Option<keyring::Entry> {
        keyring::Entry::new("Healper", "google-drive").ok()
    }
}

impl Almacen for Credenciales {
    fn leer(&self) -> Option<String> {
        Self::entrada()?.get_password().ok().filter(|s| !s.is_empty())
    }
    fn guardar(&self, v: &str) {
        if let Some(e) = Self::entrada() {
            let _ = e.set_password(v);
        }
    }
    fn borrar(&self) {
        if let Some(e) = Self::entrada() {
            let _ = e.delete_credential();
        }
    }
}

enum Fallo {
    /// Google ya no acepta el permiso guardado (se lo quitaron o venció).
    Rechazado,
    /// Google contestó con un error (p. ej. el cliente o el secreto no coinciden).
    Google(String),
    /// Sin conexión: se puede reintentar más tarde.
    Red(String),
}

pub struct Google {
    pub cfg: Cfg,
    pub almacen: Arc<dyn Almacen>,
    lock: Mutex<()>,
}

impl Google {
    pub fn new(cfg: Cfg, almacen: Arc<dyn Almacen>) -> Self {
        Google { cfg, almacen, lock: Mutex::new(()) }
    }

    /// Devuelve un permiso de acceso a Drive. Si `interactivo` es falso nunca abre el navegador:
    /// responde `NEEDS_CONSENT` cuando hace falta que la persona acepte.
    pub fn token(&self, interactivo: bool, abrir: &dyn Fn(&str) -> Result<(), String>) -> Result<Token, String> {
        let _g = if interactivo {
            self.lock.lock().unwrap_or_else(|e| e.into_inner())
        } else {
            match self.lock.try_lock() {
                Ok(g) => g,
                // hay un inicio de sesión en curso en el navegador
                Err(_) => return Err("NEEDS_CONSENT".into()),
            }
        };
        if let Some(rt) = self.almacen.leer() {
            match self.refrescar(&rt) {
                Ok(t) => return Ok(t),
                Err(Fallo::Rechazado) => self.almacen.borrar(),
                Err(Fallo::Google(e)) => return Err(format!("GOOGLE: {e}")),
                Err(Fallo::Red(e)) => return Err(format!("RED: {e}")),
            }
        }
        if !interactivo {
            return Err("NEEDS_CONSENT".into());
        }
        self.iniciar_sesion(abrir)
    }

    /// Desconectar: le quita el permiso a Healper en la cuenta de Google y lo borra de la PC.
    pub fn salir(&self) {
        let _g = self.lock.lock().unwrap_or_else(|e| e.into_inner());
        if let Some(rt) = self.almacen.leer() {
            if let Ok(a) = agente() {
                let _ = a.post(&self.cfg.revoke).send_form(&[("token", rt.as_str())]);
            }
        }
        self.almacen.borrar();
    }

    fn refrescar(&self, rt: &str) -> Result<Token, Fallo> {
        let mut f = vec![("client_id", CLIENT_ID), ("refresh_token", rt), ("grant_type", "refresh_token")];
        if let Some(s) = secreto() {
            f.push(("client_secret", s));
        }
        let v = pedir(&self.cfg.token, &f)?;
        token_de(&v).ok_or_else(|| Fallo::Google("respuesta sin permiso".into()))
    }

    fn iniciar_sesion(&self, abrir: &dyn Fn(&str) -> Result<(), String>) -> Result<Token, String> {
        let oyente = TcpListener::bind("127.0.0.1:0").map_err(|e| format!("No se pudo preparar la conexión: {e}"))?;
        let puerto = oyente.local_addr().map_err(|e| e.to_string())?.port();
        let vuelta = format!("http://127.0.0.1:{puerto}");
        let verificador = aleatorio(48);
        let desafio = URL_SAFE_NO_PAD.encode(Sha256::digest(verificador.as_bytes()));
        let estado = aleatorio(18);
        let q = url::form_urlencoded::Serializer::new(String::new())
            .append_pair("client_id", CLIENT_ID)
            .append_pair("redirect_uri", &vuelta)
            .append_pair("response_type", "code")
            .append_pair("scope", SCOPE)
            .append_pair("code_challenge", &desafio)
            .append_pair("code_challenge_method", "S256")
            .append_pair("state", &estado)
            .append_pair("access_type", "offline")
            .append_pair("prompt", "consent")
            .finish();
        abrir(&format!("{}?{}", self.cfg.auth, q))?;

        oyente.set_nonblocking(true).map_err(|e| e.to_string())?;
        let limite = Instant::now() + ESPERA;
        loop {
            match oyente.accept() {
                Ok((s, _)) => {
                    if let Some(r) = self.atender(s, &estado, &verificador, &vuelta) {
                        return r;
                    }
                }
                Err(e) if e.kind() == std::io::ErrorKind::WouldBlock => {
                    if Instant::now() > limite {
                        return Err("TIEMPO".into());
                    }
                    std::thread::sleep(Duration::from_millis(120));
                }
                Err(e) => return Err(e.to_string()),
            }
        }
    }

    /// Atiende una visita a la dirección local. `None` si no era la vuelta de Google (p. ej. el ícono).
    fn atender(&self, mut s: TcpStream, estado: &str, verificador: &str, vuelta: &str) -> Option<Result<Token, String>> {
        let _ = s.set_nonblocking(false);
        let _ = s.set_read_timeout(Some(Duration::from_secs(5)));
        let mut linea = String::new();
        {
            let mut r = BufReader::new(&s);
            if r.read_line(&mut linea).is_err() {
                return None;
            }
            // descartar el resto de los encabezados
            let mut l = String::new();
            while r.read_line(&mut l).map(|n| n > 2).unwrap_or(false) {
                l.clear();
            }
        }
        let ruta = linea.split_whitespace().nth(1).unwrap_or("");
        let Some(consulta) = ruta.strip_prefix("/?") else {
            responder(&mut s, "404 Not Found", "");
            return None;
        };
        let p: HashMap<String, String> = url::form_urlencoded::parse(consulta.as_bytes()).into_owned().collect();
        if p.get("state").map(String::as_str) != Some(estado) {
            responder(&mut s, "400 Bad Request", &pagina("No se pudo conectar", "Algo no coincidió. Volvé a Healper y probá de nuevo."));
            return None;
        }
        if let Some(err) = p.get("error") {
            let cancelado = err == "access_denied";
            responder(
                &mut s,
                "200 OK",
                &pagina(
                    "No se conectó",
                    if cancelado { "No se dio el permiso. Podés cerrar esta pestaña y volver a Healper." } else { "Google no dio el permiso. Podés cerrar esta pestaña y probar de nuevo desde Healper." },
                ),
            );
            return Some(Err(if cancelado { "CANCELADO".into() } else { err.clone() }));
        }
        let Some(codigo) = p.get("code") else {
            responder(&mut s, "400 Bad Request", &pagina("No se pudo conectar", "Volvé a Healper y probá de nuevo."));
            return None;
        };
        let r = self.canjear(codigo, verificador, vuelta);
        match &r {
            Ok(_) => responder(&mut s, "200 OK", &pagina("Listo", "Healper ya está conectada con Google Drive. Podés cerrar esta pestaña y volver a la app.")),
            Err(e) if e == "SIN_PERMISO" => responder(
                &mut s,
                "200 OK",
                &pagina("Falta el permiso", "Para sincronizar, Healper necesita acceso a su carpeta en Drive. Volvé a la app y conectá de nuevo marcando ese permiso."),
            ),
            Err(e) => responder(
                &mut s,
                "200 OK",
                &pagina("No se pudo conectar", &format!("Google no respondió bien. Volvé a Healper y probá de nuevo.<br><small style=\"opacity:.7\">Detalle: {}</small>", escapar(e))),
            ),
        }
        Some(r)
    }

    fn canjear(&self, codigo: &str, verificador: &str, vuelta: &str) -> Result<Token, String> {
        let mut f = vec![
            ("code", codigo),
            ("client_id", CLIENT_ID),
            ("redirect_uri", vuelta),
            ("grant_type", "authorization_code"),
            ("code_verifier", verificador),
        ];
        if let Some(s) = secreto() {
            f.push(("client_secret", s));
        }
        let v = pedir(&self.cfg.token, &f).map_err(|e| match e {
            Fallo::Rechazado => "GOOGLE: invalid_grant (el código no sirvió)".to_string(),
            Fallo::Google(e) => format!("GOOGLE: {e}"),
            Fallo::Red(e) => format!("RED: {e}"),
        })?;
        let alcances = v.get("scope").and_then(Value::as_str).unwrap_or("");
        if !alcances.split(' ').any(|a| a == SCOPE) {
            return Err("SIN_PERMISO".into());
        }
        let t = token_de(&v).ok_or("GOOGLE: respuesta sin permiso")?;
        if let Some(rt) = v.get("refresh_token").and_then(Value::as_str) {
            self.almacen.guardar(rt);
        }
        Ok(t)
    }
}

fn agente() -> Result<ureq::Agent, String> {
    let tls = native_tls::TlsConnector::new().map_err(|e| e.to_string())?;
    Ok(ureq::AgentBuilder::new()
        .tls_connector(Arc::new(tls))
        .timeout(Duration::from_secs(25))
        .build())
}

fn pedir(url: &str, form: &[(&str, &str)]) -> Result<Value, Fallo> {
    let a = agente().map_err(Fallo::Red)?;
    match a.post(url).send_form(form) {
        Ok(r) => {
            let t = r.into_string().map_err(|e| Fallo::Red(e.to_string()))?;
            serde_json::from_str(&t).map_err(|e| Fallo::Red(e.to_string()))
        }
        Err(ureq::Error::Status(c, r)) => {
            let t = r.into_string().unwrap_or_default();
            let v: Value = serde_json::from_str(&t).unwrap_or(Value::Null);
            let e = v.get("error").and_then(Value::as_str).unwrap_or("");
            let d = v.get("error_description").and_then(Value::as_str).unwrap_or("");
            if c == 400 && e == "invalid_grant" {
                Err(Fallo::Rechazado)
            } else if c >= 500 {
                Err(Fallo::Red(format!("{c} {e}")))
            } else {
                let mut m = format!("{c} {e}");
                if !d.is_empty() {
                    m.push_str(&format!(" ({})", d.chars().take(120).collect::<String>()));
                }
                Err(Fallo::Google(m))
            }
        }
        Err(e) => Err(Fallo::Red(e.to_string())),
    }
}

fn token_de(v: &Value) -> Option<Token> {
    Some(Token {
        access_token: v.get("access_token")?.as_str()?.to_string(),
        expires_in: v.get("expires_in").and_then(Value::as_u64).unwrap_or(3600),
    })
}

fn aleatorio(n: usize) -> String {
    let mut b = vec![0u8; n];
    getrandom::getrandom(&mut b).expect("sin fuente de azar");
    URL_SAFE_NO_PAD.encode(b)
}

fn escapar(t: &str) -> String {
    t.replace('&', "&amp;").replace('<', "&lt;").replace('>', "&gt;").replace('"', "&quot;")
}

fn responder(s: &mut TcpStream, estado: &str, html: &str) {
    let _ = write!(
        s,
        "HTTP/1.1 {estado}\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: {}\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n{html}",
        html.len()
    );
    let _ = s.flush();
}

fn pagina(titulo: &str, texto: &str) -> String {
    format!(
        r#"<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Healper · {titulo}</title>
<style>body{{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b1417;color:#dfe9ec;font:17px/1.5 system-ui,"Segoe UI",sans-serif}}main{{max-width:460px;padding:32px;text-align:center}}h1{{font-size:1.5rem;margin:0 0 8px;color:#7fd6c8}}p{{color:#c3d3d8;margin:0}}</style>
</head><body><main><h1>{titulo}</h1><p>{texto}</p></main></body></html>"#
    )
}

#[cfg(test)]
mod pruebas {
    use super::*;
    use std::io::Read;
    use std::sync::atomic::{AtomicUsize, Ordering};

    #[derive(Default)]
    struct Memoria(Mutex<Option<String>>);
    impl Almacen for Memoria {
        fn leer(&self) -> Option<String> {
            self.0.lock().unwrap().clone()
        }
        fn guardar(&self, v: &str) {
            *self.0.lock().unwrap() = Some(v.into());
        }
        fn borrar(&self) {
            *self.0.lock().unwrap() = None;
        }
    }

    /// Un Google de mentira: atiende /token y /revoke y anota lo que le piden.
    fn google_falso(respuestas: Vec<(u16, String)>) -> (String, Arc<Mutex<Vec<String>>>) {
        let l = TcpListener::bind("127.0.0.1:0").unwrap();
        let base = format!("http://{}", l.local_addr().unwrap());
        let pedidos = Arc::new(Mutex::new(Vec::new()));
        let p2 = pedidos.clone();
        std::thread::spawn(move || {
            let mut it = respuestas.into_iter();
            for s in l.incoming() {
                let mut s = s.unwrap();
                let mut r = BufReader::new(s.try_clone().unwrap());
                let mut primera = String::new();
                r.read_line(&mut primera).unwrap();
                let mut largo = 0;
                loop {
                    let mut h = String::new();
                    r.read_line(&mut h).unwrap();
                    if h.trim().is_empty() {
                        break;
                    }
                    if let Some(v) = h.to_ascii_lowercase().strip_prefix("content-length:") {
                        largo = v.trim().parse().unwrap();
                    }
                }
                let mut cuerpo = vec![0; largo];
                r.read_exact(&mut cuerpo).unwrap();
                p2.lock().unwrap().push(format!("{} {}", primera.split_whitespace().nth(1).unwrap(), String::from_utf8(cuerpo).unwrap()));
                let (c, b) = it.next().unwrap_or((200, "{}".into()));
                write!(s, "HTTP/1.1 {c} X\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{b}", b.len()).unwrap();
            }
        });
        (base, pedidos)
    }

    fn cfg(base: &str) -> Cfg {
        Cfg { auth: format!("{base}/auth"), token: format!("{base}/token"), revoke: format!("{base}/revoke") }
    }

    /// Hace de navegador: lee la dirección de Google y visita la vuelta con `extra` como respuesta.
    fn navegador(extra: impl Fn(&HashMap<String, String>) -> String + Send + Sync + 'static) -> (impl Fn(&str) -> Result<(), String>, Arc<Mutex<Vec<String>>>) {
        let paginas = Arc::new(Mutex::new(Vec::new()));
        let p2 = paginas.clone();
        let extra = Arc::new(extra);
        (
            move |u: &str| {
                let u = url::Url::parse(u).unwrap();
                let q: HashMap<String, String> = u.query_pairs().into_owned().collect();
                let vuelta = q["redirect_uri"].clone();
                let consulta = extra(&q);
                let p3 = p2.clone();
                std::thread::spawn(move || {
                    std::thread::sleep(Duration::from_millis(300));
                    // primero el navegador pide el ícono: la app lo tiene que ignorar
                    let r = ureq::get(&format!("{vuelta}/favicon.ico")).call();
                    assert!(matches!(r, Err(ureq::Error::Status(404, _))));
                    let t = match ureq::get(&format!("{vuelta}/?{consulta}")).call() {
                        Ok(r) => r.into_string().unwrap(),
                        Err(ureq::Error::Status(_, r)) => r.into_string().unwrap(),
                        Err(e) => panic!("{e}"),
                    };
                    p3.lock().unwrap().push(t);
                });
                Ok(())
            },
            paginas,
        )
    }

    #[test]
    fn conecta_guarda_y_renueva_sin_preguntar() {
        let (base, pedidos) = google_falso(vec![
            (200, format!(r#"{{"access_token":"A1","expires_in":3599,"refresh_token":"R1","scope":"{SCOPE}","token_type":"Bearer"}}"#)),
            (200, r#"{"access_token":"A2","expires_in":3599}"#.into()),
        ]);
        let mem = Arc::new(Memoria::default());
        let g = Google::new(cfg(&base), mem.clone());
        let (abrir, paginas) = navegador(|q| {
            assert_eq!(q["client_id"], CLIENT_ID);
            assert_eq!(q["scope"], SCOPE);
            assert_eq!(q["code_challenge_method"], "S256");
            assert_eq!(q["access_type"], "offline");
            assert!(q["redirect_uri"].starts_with("http://127.0.0.1:"));
            format!("state={}&code=COD1&scope={}", q["state"], SCOPE)
        });
        // sin permiso guardado y sin preguntar: avisa que hace falta aceptar
        assert_eq!(g.token(false, &abrir), Err("NEEDS_CONSENT".into()));
        let t = g.token(true, &abrir).unwrap();
        assert_eq!(t, Token { access_token: "A1".into(), expires_in: 3599 });
        assert_eq!(mem.leer().as_deref(), Some("R1"));
        std::thread::sleep(Duration::from_millis(100));
        assert!(paginas.lock().unwrap()[0].contains("Listo"));
        let p = pedidos.lock().unwrap().clone();
        assert!(p[0].starts_with("/token "));
        assert!(p[0].contains("grant_type=authorization_code") && p[0].contains("code=COD1") && p[0].contains("code_verifier="));
        // la segunda vez no abre el navegador
        let t2 = g.token(false, &|_| panic!("no tenía que abrir el navegador")).unwrap();
        assert_eq!(t2.access_token, "A2");
        assert!(pedidos.lock().unwrap()[1].contains("grant_type=refresh_token") && pedidos.lock().unwrap()[1].contains("refresh_token=R1"));
    }

    #[test]
    fn permiso_vencido_pide_aceptar_de_nuevo() {
        let (base, _) = google_falso(vec![(400, r#"{"error":"invalid_grant"}"#.into())]);
        let mem = Arc::new(Memoria::default());
        mem.guardar("VIEJO");
        let g = Google::new(cfg(&base), mem.clone());
        assert_eq!(g.token(false, &|_| panic!()), Err("NEEDS_CONSENT".into()));
        assert_eq!(mem.leer(), None);
    }

    #[test]
    fn sin_internet_no_borra_el_permiso() {
        let (base, _) = google_falso(vec![(503, r#"{"error":"backend"}"#.into())]);
        let mem = Arc::new(Memoria::default());
        mem.guardar("R");
        let g = Google::new(cfg(&base), mem.clone());
        assert!(g.token(false, &|_| panic!()).unwrap_err().starts_with("RED"));
        assert_eq!(mem.leer().as_deref(), Some("R"));
    }

    #[test]
    fn secreto_equivocado_explica_y_no_borra() {
        let (base, _) = google_falso(vec![
            (401, r#"{"error":"invalid_client","error_description":"Unauthorized"}"#.into()),
            (401, r#"{"error":"invalid_client","error_description":"Unauthorized"}"#.into()),
        ]);
        let mem = Arc::new(Memoria::default());
        mem.guardar("R");
        let g = Google::new(cfg(&base), mem.clone());
        assert_eq!(g.token(false, &|_| panic!()), Err("GOOGLE: 401 invalid_client (Unauthorized)".into()));
        assert_eq!(mem.leer().as_deref(), Some("R"));
        // al conectar: el detalle llega a la app y a la página del navegador
        mem.borrar();
        let (abrir, paginas) = navegador(|q| format!("state={}&code=C", q["state"]));
        assert_eq!(g.token(true, &abrir), Err("GOOGLE: 401 invalid_client (Unauthorized)".into()));
        std::thread::sleep(Duration::from_millis(100));
        assert!(paginas.lock().unwrap()[0].contains("Detalle: GOOGLE: 401 invalid_client (Unauthorized)"));
    }

    #[test]
    fn cancelar_en_el_navegador() {
        let (base, pedidos) = google_falso(vec![]);
        let g = Google::new(cfg(&base), Arc::new(Memoria::default()));
        let (abrir, paginas) = navegador(|q| format!("state={}&error=access_denied", q["state"]));
        assert_eq!(g.token(true, &abrir), Err("CANCELADO".into()));
        std::thread::sleep(Duration::from_millis(100));
        assert!(paginas.lock().unwrap()[0].contains("No se dio el permiso"));
        assert!(pedidos.lock().unwrap().is_empty());
    }

    #[test]
    fn sin_el_permiso_de_drive() {
        let (base, _) = google_falso(vec![(200, r#"{"access_token":"A","expires_in":3599,"refresh_token":"R","scope":"openid"}"#.into())]);
        let mem = Arc::new(Memoria::default());
        let g = Google::new(cfg(&base), mem.clone());
        let (abrir, paginas) = navegador(|q| format!("state={}&code=C", q["state"]));
        assert_eq!(g.token(true, &abrir), Err("SIN_PERMISO".into()));
        assert_eq!(mem.leer(), None);
        std::thread::sleep(Duration::from_millis(100));
        assert!(paginas.lock().unwrap()[0].contains("Falta el permiso"));
    }

    #[test]
    fn un_estado_falso_no_entra() {
        // una visita con otro «state» se rechaza y la app sigue esperando la verdadera
        let (base, _) = google_falso(vec![(200, format!(r#"{{"access_token":"A","expires_in":10,"refresh_token":"R","scope":"{SCOPE}"}}"#))]);
        let g = Google::new(cfg(&base), Arc::new(Memoria::default()));
        let n = Arc::new(AtomicUsize::new(0));
        let n2 = n.clone();
        let abrir = move |u: &str| {
            let u = url::Url::parse(u).unwrap();
            let q: HashMap<String, String> = u.query_pairs().into_owned().collect();
            let v = q["redirect_uri"].clone();
            let st = q["state"].clone();
            let n3 = n2.clone();
            std::thread::spawn(move || {
                std::thread::sleep(Duration::from_millis(200));
                let r = ureq::get(&format!("{v}/?state=OTRO&code=X")).call();
                assert!(matches!(r, Err(ureq::Error::Status(400, _))));
                n3.fetch_add(1, Ordering::SeqCst);
                ureq::get(&format!("{v}/?state={st}&code=BIEN")).call().unwrap();
            });
            Ok(())
        };
        assert_eq!(g.token(true, &abrir).unwrap().access_token, "A");
        assert_eq!(n.load(Ordering::SeqCst), 1);
    }

    #[test]
    fn salir_revoca_y_borra() {
        let (base, pedidos) = google_falso(vec![(200, "{}".into())]);
        let mem = Arc::new(Memoria::default());
        mem.guardar("R9");
        let g = Google::new(cfg(&base), mem.clone());
        g.salir();
        assert_eq!(mem.leer(), None);
        assert_eq!(pedidos.lock().unwrap()[0], "/revoke token=R9");
    }
}
