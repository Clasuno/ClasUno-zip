// ClasUno · Función «push»: los avisos en el móvil (iPhone por Apple, Android por Google y navegadores por Web Push).
// Sin librerías: todo con lo que trae Deno. Guía paso a paso: LEEME.md (en esta carpeta).
//
// Quién la llama:
//   · La base de datos (supabase/29-avisos-movil.sql), con la cabecera «x-clave-push»: { para, titulo, texto, ir, tag, solo }.
//   · La web o la app: { tipo: "estado" } (qué está configurado, para enseñar o no el interruptor) y, con sesión, { tipo: "prueba" }.
//
// Secretos (Supabase → Edge Functions → Secrets). Ninguno va en el código. Cada bloque es independiente: lo que no esté, no se usa.
//   PUSH_CLAVE     la que enseña: select decrypted_secret from vault.decrypted_secrets where name = 'push_clave';
//   Web:           VAPID_PUBLICA, VAPID_PRIVADA (se hacen con generar-claves.html)
//   Android:       FCM_CUENTA (el archivo .json de la cuenta de servicio de Firebase, entero)
//   iPhone:        APNS_CLAVE (el archivo .p8, entero), APNS_KEY_ID, APNS_TEAM_ID · APNS_PRUEBAS=1 solo para compilaciones hechas desde Xcode
// Se despliega con «Verify JWT» desactivado: la función comprueba ella misma quién llama.

const env = (k: string) => (Deno.env.get(k) ?? "").trim();
const URL_SB = env("SUPABASE_URL"), SERVICIO = env("SUPABASE_SERVICE_ROLE_KEY"), CLAVE = env("PUSH_CLAVE");
const WEB = (env("WEB_PUBLICA") || "https://clasuno.com").replace(/\/$/, "");
const VAPID = { publica: env("VAPID_PUBLICA"), privada: env("VAPID_PRIVADA"), contacto: env("VAPID_CONTACTO") || "mailto:gestion@clasuno.com" };
const APNS = { clave: env("APNS_CLAVE"), kid: env("APNS_KEY_ID"), equipo: env("APNS_TEAM_ID"), app: env("APNS_BUNDLE") || "com.clasuno.app", pruebas: env("APNS_PRUEBAS") === "1" };
type CuentaGoogle = { project_id: string; client_email: string; private_key: string };
const GOOGLE: CuentaGoogle | null = (() => { try { const c = JSON.parse(env("FCM_CUENTA")); return c.project_id && c.client_email && c.private_key ? c : null; } catch { return null; } })();
const hay = { web: !!(VAPID.publica && VAPID.privada), android: !!GOOGLE, ios: !!(APNS.clave && APNS.kid && APNS.equipo) };

const ORIGENES = [WEB, "https://www.clasuno.com", "http://localhost:8130", "capacitor://localhost", "https://localhost"];
const cors = (req: Request) => {
  const o = req.headers.get("origin") ?? "";
  return {
    "Access-Control-Allow-Origin": ORIGENES.includes(o) || /^https:\/\/[a-z0-9-]+--clasuno\.netlify\.app$/.test(o) ? o : WEB,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
};
const json = (req: Request, cuerpo: unknown, estado = 200) => new Response(JSON.stringify(cuerpo), { status: estado, headers: { ...cors(req), "Content-Type": "application/json; charset=utf-8" } });

// ---------- Bytes, base64url y firmas ----------
const txt = (s: string) => new TextEncoder().encode(s);
const b64u = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const deB64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/").replace(/\s/g, "")), (c) => c.charCodeAt(0));
const juntar = (...p: Uint8Array[]) => { const r = new Uint8Array(p.reduce((a, x) => a + x.length, 0)); let i = 0; for (const x of p) { r.set(x, i); i += x.length; } return r; };
const dePem = (pem: string) => deB64u(pem.replace(/\\n/g, "\n").replace(/-----[^-]+-----/g, ""));
const ES256 = { name: "ECDSA", namedCurve: "P-256" };
async function jwt(cabecera: Record<string, string>, datos: Record<string, unknown>, clave: CryptoKey, algoritmo: AlgorithmIdentifier | EcdsaParams) {
  const cuerpo = b64u(txt(JSON.stringify(cabecera))) + "." + b64u(txt(JSON.stringify(datos)));
  return cuerpo + "." + b64u(await crypto.subtle.sign(algoritmo, clave, txt(cuerpo)));
}
const ahora = () => Math.floor(Date.now() / 1000);
// Las credenciales firmadas valen un rato: se guardan mientras la función sigue despierta
const guardadas = new Map<string, { v: string; hasta: number }>();
async function guardada(k: string, segundos: number, hacer: () => Promise<string>) {
  const g = guardadas.get(k); if (g && g.hasta > ahora()) return g.v;
  const v = await hacer(); guardadas.set(k, { v, hasta: ahora() + segundos }); return v;
}

// ---------- Web Push (RFC 8291 y 8292) ----------
export async function cifrarWeb(texto: Uint8Array, p256dh: string, auth: string, fijo?: { sal: Uint8Array; par: CryptoKeyPair }) {
  const ua = deB64u(p256dh), secreto = deB64u(auth), sal = fijo?.sal ?? crypto.getRandomValues(new Uint8Array(16));
  const par = fijo?.par ?? await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]) as CryptoKeyPair;
  const mia = new Uint8Array(await crypto.subtle.exportKey("raw", par.publicKey));
  const suya = await crypto.subtle.importKey("raw", ua, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const comun = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: suya }, par.privateKey, 256));
  const hkdf = async (salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, bytes: number) =>
    new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]), bytes * 8));
  const ikm = await hkdf(secreto, comun, juntar(txt("WebPush: info\0"), ua, mia), 32);
  const cek = await hkdf(sal, ikm, txt("Content-Encoding: aes128gcm\0"), 16), nonce = await hkdf(sal, ikm, txt("Content-Encoding: nonce\0"), 12);
  const k = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const cifrado = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, k, juntar(texto, new Uint8Array([2]))));
  return juntar(sal, new Uint8Array([0, 0, 16, 0, mia.length]), mia, cifrado);
}
export async function firmaVapid(direccion: string, v = VAPID) {
  const aud = new URL(direccion).origin;
  const t = await guardada("vapid:" + aud, 6 * 3600, async () => {
    const pub = deB64u(v.publica);
    const clave = await crypto.subtle.importKey("jwk", { kty: "EC", crv: "P-256", x: b64u(pub.slice(1, 33)), y: b64u(pub.slice(33, 65)), d: v.privada }, ES256, false, ["sign"]);
    return jwt({ typ: "JWT", alg: "ES256" }, { aud, exp: ahora() + 12 * 3600, sub: v.contacto }, clave, { name: "ECDSA", hash: "SHA-256" });
  });
  return `vapid t=${t}, k=${v.publica}`;
}
const SERVICIOS_WEB = /^https:\/\/(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9.-]+\.notify\.windows\.com)\//;

// ---------- Los tres envíos. Devuelven «baja» si ese dispositivo ya no existe ----------
type Aviso = { titulo: string; texto: string; ir: string; tag: string };
type Dispositivo = { id: number; plataforma: "ios" | "android" | "web"; token: string; claves: { p256dh: string; auth: string } | null };
type Resultado = "ok" | "baja" | "fallo";
const corte = () => AbortSignal.timeout(10_000);
const topic = async (tag: string) => b64u(await crypto.subtle.digest("SHA-256", txt(tag))).slice(0, 32); // máx. 32 letras de base64url

async function aWeb(d: Dispositivo, a: Aviso): Promise<Resultado> {
  if (!hay.web || !d.claves || !SERVICIOS_WEB.test(d.token)) return "fallo";
  const cuerpo = await cifrarWeb(txt(JSON.stringify(a)), d.claves.p256dh, d.claves.auth);
  const r = await fetch(d.token, { method: "POST", signal: corte(), body: cuerpo, headers: {
    Authorization: await firmaVapid(d.token), "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: "86400", Urgency: "high", ...(a.tag ? { Topic: await topic(a.tag) } : {}) } });
  if (r.ok) return "ok";
  if (r.status === 404 || r.status === 410) return "baja";
  console.error("web", r.status, (await r.text()).slice(0, 200)); return "fallo";
}
async function aAndroid(d: Dispositivo, a: Aviso): Promise<Resultado> {
  if (!GOOGLE) return "fallo";
  const acceso = await guardada("google", 3000, async () => {
    const clave = await crypto.subtle.importKey("pkcs8", dePem(GOOGLE.private_key), { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
    const t = await jwt({ typ: "JWT", alg: "RS256" }, { iss: GOOGLE.client_email, scope: "https://www.googleapis.com/auth/firebase.messaging", aud: "https://oauth2.googleapis.com/token", iat: ahora(), exp: ahora() + 3600 }, clave, "RSASSA-PKCS1-v1_5");
    const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", signal: corte(), headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: t }) });
    if (!r.ok) throw new Error("Google no acepta la cuenta de servicio: " + r.status);
    return (await r.json()).access_token;
  });
  const r = await fetch(`https://fcm.googleapis.com/v1/projects/${GOOGLE.project_id}/messages:send`, { method: "POST", signal: corte(), headers: { Authorization: `Bearer ${acceso}`, "Content-Type": "application/json" },
    body: JSON.stringify({ message: { token: d.token, notification: { title: a.titulo, body: a.texto }, data: { ir: a.ir }, android: { priority: "HIGH", ttl: "86400s", notification: { channel_id: "avisos", ...(a.tag ? { tag: a.tag } : {}) } } } }) });
  if (r.ok) return "ok";
  const t = await r.text(); if (r.status === 404 && /UNREGISTERED|NOT_FOUND/.test(t)) return "baja";
  console.error("android", r.status, t.slice(0, 200)); return "fallo";
}
async function aIphone(d: Dispositivo, a: Aviso): Promise<Resultado> {
  if (!hay.ios) return "fallo";
  // Apple pide renovar la firma entre 20 y 60 minutos
  const t = await guardada("apple", 2400, async () => jwt({ alg: "ES256", kid: APNS.kid }, { iss: APNS.equipo, iat: ahora() }, await crypto.subtle.importKey("pkcs8", dePem(APNS.clave), ES256, false, ["sign"]), { name: "ECDSA", hash: "SHA-256" }));
  const r = await fetch(`https://${APNS.pruebas ? "api.sandbox.push.apple.com" : "api.push.apple.com"}/3/device/${d.token}`, { method: "POST", signal: corte(),
    headers: { authorization: `bearer ${t}`, "apns-topic": APNS.app, "apns-push-type": "alert", "apns-priority": "10", "apns-expiration": String(ahora() + 86400), ...(a.tag ? { "apns-collapse-id": a.tag.slice(0, 60) } : {}) },
    body: JSON.stringify({ aps: { alert: { title: a.titulo, body: a.texto }, sound: "default", ...(a.tag ? { "thread-id": a.tag } : {}) }, ir: a.ir }) });
  if (r.ok) return "ok";
  const m = await r.text(); if (r.status === 410 || /Unregistered/.test(m)) return "baja";
  console.error("iphone", r.status, m.slice(0, 200)); return "fallo";
}

// ---------- Base de datos y sesión ----------
const deServicio = { apikey: SERVICIO, Authorization: `Bearer ${SERVICIO}` };
async function mandar(usuario: string, a: Aviso, solo?: string | null) {
  const r = await fetch(`${URL_SB}/rest/v1/dispositivos?select=id,plataforma,token,claves&usuario=eq.${usuario}${solo === "web" ? "&plataforma=eq.web" : ""}`, { headers: deServicio });
  if (!r.ok) throw new Error("No se han podido leer los dispositivos: " + r.status);
  const lista: Dispositivo[] = await r.json(), cuenta = { enviados: 0, bajas: 0, fallos: 0 };
  await Promise.all(lista.map(async (d) => {
    let que: Resultado = "fallo";
    try { que = await (d.plataforma === "web" ? aWeb : d.plataforma === "android" ? aAndroid : aIphone)(d, a); } catch (e) { console.error(d.plataforma, (e as Error).message); }
    cuenta[que === "ok" ? "enviados" : que === "baja" ? "bajas" : "fallos"]++;
    if (que === "baja") await fetch(`${URL_SB}/rest/v1/dispositivos?id=eq.${d.id}`, { method: "DELETE", headers: deServicio }).catch(() => {});
  }));
  return cuenta;
}
async function usuarioDe(req: Request): Promise<string | null> {
  const t = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, ""); if (t.split(".").length !== 3) return null;
  const r = await fetch(`${URL_SB}/auth/v1/user`, { headers: { apikey: SERVICIO, Authorization: `Bearer ${t}` } });
  return r.ok ? (await r.json()).id ?? null : null;
}
const iguales = (a: string, b: string) => { if (!a || !b || a.length !== b.length) return false; let x = 0; for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i); return x === 0; };
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const corto = (s: unknown, n: number) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, n);
const ultimaPrueba = new Map<string, number>();

export async function atender(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(req) });
  if (req.method !== "POST") return json(req, { ok: false, error: "Usa POST" }, 405);
  let c: Record<string, unknown>; try { c = await req.json(); } catch { return json(req, { ok: false, error: "JSON no válido" }, 400); }
  try {
    const clave = req.headers.get("x-clave-push");
    if (clave !== null) {
      if (!iguales(clave, CLAVE)) return json(req, { ok: false, error: "No autorizado" }, 401);
      const para = String(c.para ?? ""); if (!UUID.test(para) || !c.titulo) return json(req, { ok: false, error: "Faltan datos" }, 400);
      const ir = /^[\w-]+\.html([?#][\w\-=&#?.%]*)?$/.test(String(c.ir ?? "")) ? String(c.ir) : "panel.html";
      return json(req, { ok: true, ...(await mandar(para, { titulo: corto(c.titulo, 80), texto: corto(c.texto, 160), ir, tag: corto(c.tag, 60) }, c.solo as string)) });
    }
    if (c.tipo === "estado") return json(req, { ok: true, ios: !!CLAVE && hay.ios, android: !!CLAVE && hay.android, web: CLAVE && hay.web ? VAPID.publica : null });
    if (c.tipo === "prueba") {
      const yo = await usuarioDe(req); if (!yo) return json(req, { ok: false, error: "Hace falta iniciar sesión" }, 401);
      if (Date.now() - (ultimaPrueba.get(yo) ?? 0) < 10_000) return json(req, { ok: false, error: "Espera unos segundos antes de probar otra vez" }, 429);
      ultimaPrueba.set(yo, Date.now());
      const n = await mandar(yo, { titulo: "Los avisos funcionan", texto: "Así te llegarán los de tus clases y mensajes.", ir: "panel.html", tag: "prueba" });
      return json(req, { ok: n.enviados > 0, ...n, ...(n.enviados ? {} : { error: "No ha llegado a ningún dispositivo" }) });
    }
    return json(req, { ok: false, error: "Tipo desconocido" }, 400);
  } catch (e) { console.error((e as Error).message); return json(req, { ok: false, error: "No se ha podido mandar" }, 500); }
}
if (env("PUSH_PRUEBAS") !== "1") Deno.serve(atender); // PUSH_PRUEBAS=1: solo para pruebas/probar.mjs
