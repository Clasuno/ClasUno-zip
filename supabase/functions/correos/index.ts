// ClasUno · Función «correos»: los avisos por correo (solicitudes, clases aceptadas, mensajes, informes, recordatorios…)
// y los contactos para las campañas, todo a través de Brevo (proveedor europeo de correo).
//
// Quién la llama:
//   · La base de datos (supabase/11-correos.sql): cuando pasa algo, prepara el aviso (a quién, qué y si esa persona lo quiere)
//     y lo manda aquí con la cabecera «x-clave-correos». Aquí solo se pinta el correo y se envía.
//   · El panel (preferencia «Novedades») y admin.html (correos de prueba, pasar la lista de espera a Brevo), con la sesión del usuario.
//
// Secretos (Supabase → Edge Functions → Secrets). Ninguno va en el código:
//   BREVO_API_KEY          clave de la API de Brevo (SMTP & API → API keys)
//   CORREOS_CLAVE          una contraseña larga inventada; la misma que se guarda en el Vault con el SQL 11
//   CORREO_REMITENTE       opcional, por defecto avisos@clasuno.com (tiene que ser del dominio verificado en Brevo)
//   CORREO_RESPUESTAS      opcional, por defecto gestion@clasuno.com (a dónde llegan las respuestas)
//   BREVO_LISTA_ESPERA     opcional, número de la lista de Brevo para la lista de espera
//   BREVO_LISTA_NOVEDADES  opcional, número de la lista de Brevo para quien acepta recibir novedades (publicidad)
// Se despliega con «Verify JWT» desactivado: la función comprueba ella misma quién llama.
import { createClient } from "npm:@supabase/supabase-js@2";

const BREVO = Deno.env.get("BREVO_API_KEY") ?? "";
const CLAVE = Deno.env.get("CORREOS_CLAVE") ?? "";
const WEB = (Deno.env.get("WEB_PUBLICA") ?? "https://clasuno.com").replace(/\/$/, "");
const REMITENTE = { name: "ClasUno", email: Deno.env.get("CORREO_REMITENTE") ?? "avisos@clasuno.com" };
const RESPUESTAS = { name: "ClasUno", email: Deno.env.get("CORREO_RESPUESTAS") ?? "gestion@clasuno.com" };
const LISTA_ESPERA = Number(Deno.env.get("BREVO_LISTA_ESPERA") ?? 0) || 0;
const LISTA_NOVEDADES = Number(Deno.env.get("BREVO_LISTA_NOVEDADES") ?? 0) || 0;
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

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
const json = (req: Request, cuerpo: unknown, estado = 200) =>
  new Response(JSON.stringify(cuerpo), { status: estado, headers: { ...cors(req), "Content-Type": "application/json; charset=utf-8" } });

// ---------- Diseño común ----------
// Letras del sistema (las de cada móvil y ordenador): nada de fuentes web, que en Outlook y Gmail salen raras o no cargan.
const LETRA = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const C = { papel: "#F4F4F0", hoja: "#FFFFFF", tinta: "#111412", suave: "#5E6460", linea: "#E7E7E1", verde: "#17694D", verdeClaro: "#E4F2EA", rojo: "#D2492F" };
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const fechaLarga = (iso: string) => new Date(iso).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Madrid" });
const hora = (iso: string) => new Date(iso).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" });
const cuando = (iso: string) => `${fechaLarga(iso)} a las ${hora(iso)}`;
const nombrePila = (n: string) => String(n || "").trim().split(/\s+/)[0] || "";

// Botón que se ve igual en todos los correos (también en Outlook): una tabla con el fondo pintado
const boton = (texto: string, url: string) => `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:26px 0 6px"><tr>
  <td style="border-radius:12px;background:${C.verde}"><a href="${esc(url)}" style="display:inline-block;padding:14px 26px;font-family:${LETRA};font-size:16px;font-weight:600;line-height:1.2;color:#FFFFFF;text-decoration:none;border-radius:12px">${esc(texto)}</a></td></tr></table>`;
const caja = (html: string, fondo = C.verdeClaro) => `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:18px 0"><tr><td style="background:${fondo};border-radius:14px;padding:16px 18px;font-family:${LETRA};font-size:15px;line-height:1.55;color:${C.tinta}">${html}</td></tr></table>`;
const fila = (k: string, v: string) => `<tr><td style="padding:6px 12px 6px 0;font-family:${LETRA};font-size:14px;color:${C.suave};white-space:nowrap;vertical-align:top">${esc(k)}</td><td style="padding:6px 0;font-family:${LETRA};font-size:15px;color:${C.tinta};font-weight:600">${v}</td></tr>`;
const tabla = (filas: string) => `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:16px 0">${filas}</table>`;
const p = (html: string) => `<p style="margin:0 0 14px;font-family:${LETRA};font-size:16px;line-height:1.6;color:${C.tinta}">${html}</p>`;

function plantilla({ preencabezado, titulo, cuerpo, pie }: { preencabezado: string; titulo: string; cuerpo: string; pie: string }) {
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only"><title>${esc(titulo)}</title></head>
<body style="margin:0;padding:0;background:${C.papel};-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${C.papel}">${esc(preencabezado)}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:${C.papel}"><tr><td align="center" style="padding:28px 14px">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px">
    <tr><td style="padding:0 6px 18px;font-family:${LETRA};font-size:26px;font-weight:800;letter-spacing:-1px;color:${C.tinta}">clasuno<span style="color:${C.rojo}">.</span></td></tr>
    <tr><td style="background:${C.hoja};border:1px solid ${C.linea};border-radius:20px;padding:30px 28px">
      <h1 style="margin:0 0 16px;font-family:${LETRA};font-size:24px;line-height:1.25;font-weight:700;letter-spacing:-.3px;color:${C.tinta}">${esc(titulo)}</h1>
      ${cuerpo}
    </td></tr>
    <tr><td style="padding:18px 8px 0;font-family:${LETRA};font-size:12.5px;line-height:1.6;color:${C.suave}">${pie}<br>ClasUno · Clases particulares en tu barrio · Madrid · <a href="${WEB}" style="color:${C.suave}">clasuno.com</a></td></tr>
  </table>
</td></tr></table></body></html>`;
}
const pieAvisos = `Te escribimos porque tienes cuenta en ClasUno. <a href="${WEB}/panel.html#ajustes" style="color:${C.suave}">Elige qué avisos quieres recibir</a>.`;
// Versión en texto (la leen algunos gestores de correo y ayuda a no caer en spam)
const texto = (html: string) => html.replace(/<style[\s\S]*?<\/style>/g, "").replace(/<br\s*\/?>/g, "\n").replace(/<\/(p|tr|h1|table)>/g, "\n").replace(/<a [^>]*href="([^"]+)"[^>]*>([^<]*)<\/a>/g, "$2 ($1)")
  .replace(/<[^>]+>/g, "").replace(/&nbsp;|&#8199;|&#65279;|&#847;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
  .replace(/[ \t]+/g, " ").replace(/\n\s*\n\s*\n+/g, "\n\n").trim();

// ---------- Los correos ----------
type Persona = { email: string; nombre?: string };
// deno-lint-ignore no-explicit-any
type Datos = Record<string, any>;
const TIPO = { prueba: "la primera clase a prueba", suelta: "una clase suelta", bono: "un bono de 10 clases", grupo: "una plaza en un grupo de estudio" } as Record<string, string>;
const MODALIDAD = (m: string) => (m === "online" ? "online" : "en persona");

export const CORREOS: Record<string, (para: Persona, d: Datos) => { asunto: string; html: string }> = {
  solicitud: (para, d) => ({
    asunto: `Nueva solicitud de clase: ${d.alumno || d.familia}`,
    html: plantilla({ preencabezado: `${d.familia} te pide ${TIPO[d.tipo] ?? "una clase"} para el ${fechaLarga(d.empieza)}.`, titulo: "Tienes una solicitud de clase",
      cuerpo: p(`Hola${para.nombre ? ", " + esc(nombrePila(para.nombre)) : ""}. <b>${esc(d.familia)}</b> te pide ${TIPO[d.tipo] ?? "una clase"}:`) +
        tabla(fila("Alumno", esc(d.alumno || "—") + (d.curso ? ` · ${esc(d.curso)}` : "")) + fila("Cuándo", esc(cuando(d.empieza))) + fila("Duración", `${esc(d.minutos)} min`) + fila("Cómo", esc(MODALIDAD(d.modalidad))) + (d.precio ? fila("Te llegan", `${esc(Number(d.neto ?? d.precio).toFixed(2).replace(".", ","))} €`) : "")) +
        p("Acéptala o propón otra hora desde tu panel. Cuanto antes contestes, más fácil es que la familia se quede contigo.") + boton("Responder la solicitud", `${WEB}/panel.html#solicitudes`),
      pie: pieAvisos }),
  }),
  aceptada: (para, d) => ({
    asunto: `${nombrePila(d.profe)} ha aceptado la clase del ${fechaLarga(d.empieza)}`,
    html: plantilla({ preencabezado: `${cuando(d.empieza)} · ${MODALIDAD(d.modalidad)}.`, titulo: `¡Clase confirmada con ${nombrePila(d.profe)}!`,
      cuerpo: p(`Hola${para.nombre ? ", " + esc(nombrePila(para.nombre)) : ""}. <b>${esc(d.profe)}</b> ha aceptado la clase:`) +
        tabla(fila("Alumno", esc(d.alumno || "—")) + fila("Cuándo", esc(cuando(d.empieza))) + fila("Duración", `${esc(d.minutos)} min`) + fila("Cómo", esc(MODALIDAD(d.modalidad)))) +
        (d.modalidad === "online" ? p("El enlace de la videollamada te llega por el chat antes de la clase.") : p("El sitio exacto lo acordáis por el chat de ClasUno.")) +
        (d.tipo === "prueba" ? caja("<b>Es la primera clase a prueba.</b> Si no encaja, avísanos en las 24 horas siguientes y no la pagas.") : "") +
        boton("Ver en mi calendario", `${WEB}/panel.html#calendario`),
      pie: pieAvisos }),
  }),
  rechazada: (para, d) => ({
    asunto: `${nombrePila(d.profe)} no puede dar la clase del ${fechaLarga(d.empieza)}`,
    html: plantilla({ preencabezado: "Te enseñamos otros profes con hueco cerca de ti.", titulo: "Esta vez no ha podido ser",
      cuerpo: p(`Hola${para.nombre ? ", " + esc(nombrePila(para.nombre)) : ""}. <b>${esc(d.profe)}</b> no puede dar la clase del ${esc(cuando(d.empieza))}. No se te ha cobrado nada.`) +
        p("Puedes escribirle para buscar otra hora o mirar otros profes de tu zona.") + boton("Buscar otro profe", `${WEB}/buscar.html`),
      pie: pieAvisos }),
  }),
  informe: (_para, d) => ({
    asunto: `Informe de la clase de ${d.alumno || "hoy"}: ${d.tema || "qué tal ha ido"}`,
    html: plantilla({ preencabezado: d.bien ? `Bien: ${d.bien}` : "Qué ha ido bien, qué cuesta y qué toca después.", titulo: `Qué tal la clase${d.alumno ? " de " + d.alumno : ""}`,
      cuerpo: p(`<b>${esc(d.profe)}</b> ha escrito el informe de la clase${d.tema ? ` sobre <b>${esc(d.tema)}</b>` : ""}:`) +
        caja(`<b style="color:${C.verde}">Ha ido bien</b><br>${esc(d.bien)}`) + caja(`<b style="color:${C.rojo}">Le cuesta</b><br>${esc(d.cuesta)}`, "#FBEDE8") + caja(`<b>Lo siguiente</b><br>${esc(d.luego)}`, C.papel) +
        boton("Ver cómo va en el panel", `${WEB}/panel.html#informes`),
      pie: pieAvisos }),
  }),
  mensaje: (_para, d) => ({
    asunto: `${nombrePila(d.de)} te ha escrito`,
    html: plantilla({ preencabezado: String(d.texto || "").slice(0, 110), titulo: `Mensaje de ${d.de}`,
      cuerpo: caja(esc(String(d.texto || "").slice(0, 600)).replace(/\n/g, "<br>") + (String(d.texto || "").length > 600 ? "…" : ""), C.papel) +
        p(`Contesta desde ClasUno: así queda todo en un sitio y, si hay cualquier problema, podemos ayudaros.`) + boton("Contestar", `${WEB}/panel.html#mensajes`),
      pie: `Si os escribís mucho, como mucho te avisamos una vez cada media hora. ${pieAvisos}` }),
  }),
  publicada: (para, d) => ({
    asunto: "¡Tu ficha ya está publicada en ClasUno!",
    html: plantilla({ preencabezado: d.fundador ? "Eres profe fundador: comisión mínima los primeros meses." : "Las familias de tu zona ya te pueden encontrar.", titulo: `¡Ya estás en ClasUno${para.nombre ? ", " + nombrePila(para.nombre) : ""}!`,
      cuerpo: p("Hemos revisado tu documentación y tu ficha ya sale en el buscador y en el plano de tu zona.") +
        (d.fundador ? caja(`<b>Eres profe fundador.</b> Comisión mínima (5 %) en tus clases hasta el ${esc(d.fin_fundador || "30 de junio")}, sello «Fundador» y sales primero en tu barrio el día que abrimos.`) : "") +
        p("Tres cosas que hacen que te escriban más: una foto con buena luz, un «Sobre ti» que cuente cómo das clase y huecos libres en tu horario.") +
        boton("Ver mi ficha", `${WEB}/profe.html?id=${encodeURIComponent(d.id)}`),
      pie: pieAvisos }),
  }),
  lista: (_para, d) => ({
    asunto: "Estás en la lista de ClasUno",
    html: plantilla({ preencabezado: `Te avisamos antes de abrir el ${d.apertura}.`, titulo: "¡Estás en la lista!",
      cuerpo: p(`Te escribiremos antes del <b>${esc(d.anticipado)}</b> para que puedas reservar antes que nadie${d.zona ? ` con profes de <b>${esc(d.zona)}</b>` : ""}. Abrimos a todo el mundo el ${esc(d.apertura)}.`) +
        p("Mientras tanto, ya puedes usar gratis el corrector de deberes: haz una foto a la hoja y te dice qué está bien, dónde falla y por qué.") +
        boton("Probar el corrector", `${WEB}/deberes.html`) +
        p(`<span style="font-size:14px;color:${C.suave}">¿Conoces a otra familia del cole? En grupo de estudio, de 2 a 4 alumnos, la clase sale hasta un 50 % más barata.</span>`),
      pie: `Te has apuntado en clasuno.com con este correo. Si no has sido tú o ya no quieres el aviso, responde a este correo con «baja» y te borramos.` }),
  }),
  recordatorio: (_para, d) => ({
    asunto: `Mañana: clase ${d.rol === "profe" ? "con " + (d.alumno || d.familia) : "con " + nombrePila(d.profe)} a las ${hora(d.empieza)}`,
    html: plantilla({ preencabezado: `${cuando(d.empieza)} · ${MODALIDAD(d.modalidad)}.`, titulo: "Mañana tienes clase",
      cuerpo: tabla((d.rol === "profe" ? fila("Alumno", esc(d.alumno || d.familia)) : fila("Profe", esc(d.profe)) + fila("Alumno", esc(d.alumno || "—"))) +
          fila("Cuándo", esc(cuando(d.empieza))) + fila("Duración", `${esc(d.minutos)} min`) + fila("Cómo", esc(MODALIDAD(d.modalidad)))) +
        p(d.rol === "profe" ? "Al llegar, pulsa «He llegado» en tu agenda; al acabar, cuenta el informe en 30 segundos." : "Si necesitáis cambiar algo, escribíos por el chat. Cancelar es gratis hasta 24 horas antes.") +
        boton("Ver la clase", `${WEB}/panel.html#calendario`),
      pie: pieAvisos }),
  }),
  resumen: (para, d) => ({
    asunto: `Tu semana en ClasUno: ${d.clases_semana} ${d.clases_semana === 1 ? "clase" : "clases"}`,
    html: plantilla({ preencabezado: `La semana pasada te llegaron ${d.ingresos} €.`, titulo: `Tu semana${para.nombre ? ", " + nombrePila(para.nombre) : ""}`,
      cuerpo: tabla(fila("Clases esta semana", esc(d.clases_semana)) + fila("Hechas la semana pasada", esc(d.hechas)) + fila("Te llegaron", `${esc(d.ingresos)} €`) + fila("Solicitudes sin contestar", esc(d.pendientes))) +
        (d.pendientes ? p("Tienes solicitudes esperando: contestar rápido es lo que más hace que una familia se quede.") : "") + boton("Ir a mi panel", `${WEB}/panel.html`),
      pie: `Te mandamos este resumen los lunes porque lo tienes activado. ${pieAvisos}` }),
  }),
  grupo: (_para, d) => ({
    asunto: `Nuevo grupo de ${d.asignatura} de ${d.curso} en ${d.zona}`,
    html: plantilla({ preencabezado: "En grupo, cada familia paga hasta la mitad.", titulo: "Hay un grupo de estudio nuevo en tu zona",
      cuerpo: tabla(fila("Asignatura", esc(d.asignatura)) + fila("Curso", esc(d.curso)) + fila("Zona", esc(d.zona)) + fila("Cuándo", !d.dia || d.dia === "Por decidir" ? "Por decidir entre las familias y el profe" : `${esc(d.dia)} a las ${esc(d.hora)}`) + fila("Plazas", esc(d.plazas))) +
        p("Entre 2 y 4 alumnos del mismo curso y barrio comparten profe. Cuantos más sois, menos paga cada familia.") + boton("Ver el grupo", `${WEB}/grupos.html?grupo=${encodeURIComponent(d.id)}`),
      pie: pieAvisos }),
  }),
  bienvenida_profe: (para, d) => ({
    asunto: "Tus 3 siguientes pasos para dar clases en ClasUno",
    html: plantilla({ preencabezado: "Manda tu certificado y tu título y completa tu ficha.", titulo: `¡Te damos la bienvenida${para.nombre ? ", " + nombrePila(para.nombre) : ""}!`,
      cuerpo: p("Ya tienes tu cuenta de profe. Para publicar tu ficha nos faltan tres cosas:") +
        caja(`<b>1. Tu documentación.</b> Manda a <a href="mailto:gestion@clasuno.com?subject=${encodeURIComponent("Verificación de profe · " + (para.nombre || ""))}" style="color:${C.verde}">gestion@clasuno.com</a> el certificado negativo de delitos sexuales (gratis en la sede del Ministerio de Justicia) y tu título o matrícula.<br><br><b>2. La videollamada.</b> Te escribimos para fijar 15 minutos. Ten a mano tu DNI.<br><br><b>3. Tu ficha al 100 %.</b> Foto, «Sobre ti» y horario, desde tu panel.`) +
        (d.fundador ? p(`Si tu ficha está publicada el ${esc(d.apertura)}, eres <b>profe fundador</b>: comisión mínima (5 %) los primeros meses.`) : "") +
        boton("Completar mi ficha", `${WEB}/panel.html?rol=profe`),
      pie: "Te escribimos porque te acabas de dar de alta como profe en ClasUno." }),
  }),
  bienvenida_familia: (para, d) => ({
    asunto: "Tu cuenta de ClasUno está lista",
    html: plantilla({ preencabezado: d.abierto ? "Busca profe en tu barrio; la primera clase es a prueba." : `Reservas antes que nadie desde el ${d.anticipado}.`, titulo: `¡Hola${para.nombre ? ", " + nombrePila(para.nombre) : ""}!`,
      cuerpo: p("Tu cuenta de ClasUno ya está lista.") +
        (d.abierto ? p("Busca profe en tu barrio y pide la primera clase a prueba: si no encaja, no la pagas.") : caja(`<b>Abrimos el ${esc(d.apertura)}.</b> Como ya tienes cuenta, podrás reservar desde el <b>${esc(d.anticipado)}</b>, antes que nadie. Te avisaremos.`)) +
        p("Mientras tanto, gratis: el corrector de deberes (una foto y te dice dónde falla) y el plan de estudio día a día para los exámenes.") +
        boton(d.abierto ? "Buscar profe" : "Ir a mi panel", `${WEB}/${d.abierto ? "buscar.html" : "panel.html"}`),
      pie: "Te escribimos porque te acabas de crear una cuenta en ClasUno." }),
  }),
};

// ---------- Brevo ----------
async function brevo(ruta: string, cuerpo: unknown, metodo = "POST") {
  if (!BREVO) throw new Error("Falta el secreto BREVO_API_KEY");
  const r = await fetch(`https://api.brevo.com/v3${ruta}`, { method: metodo, headers: { "api-key": BREVO, "content-type": "application/json", accept: "application/json" }, body: cuerpo == null ? undefined : JSON.stringify(cuerpo) });
  if (!r.ok && r.status !== 204) { const t = await r.text(); throw new Error(`Brevo ${r.status}: ${t.slice(0, 300)}`); }
  return r.status === 204 ? null : r.json().catch(() => null);
}
async function enviar(nombre: string, para: Persona, datos: Datos) {
  const f = CORREOS[nombre]; if (!f) throw new Error("Correo desconocido: " + nombre);
  if (!para?.email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(para.email)) throw new Error("Falta un correo válido");
  const { asunto, html } = f(para, datos || {});
  await brevo("/smtp/email", { sender: REMITENTE, replyTo: RESPUESTAS, to: [{ email: para.email, ...(para.nombre ? { name: para.nombre } : {}) }],
    subject: asunto, htmlContent: html, textContent: texto(html), tags: [nombre] });
}
// Contacto en una lista de Brevo (para las campañas): se crea o se actualiza
// Los atributos propios (ZONA, CURSO, TIPO, ASIGNATURAS, ROL) hay que crearlos una vez en Brevo; si aún no están, se guarda solo el nombre.
async function contacto(email: string, atributos: Datos, listas: number[], quitarDe: number[] = []) {
  const listIds = listas.filter(Boolean);
  for (const id of quitarDe.filter(Boolean)) await brevo(`/contacts/lists/${id}/contacts/remove`, { emails: [email] }).catch(() => {});
  if (!listIds.length) return;
  try { await brevo("/contacts", { email, attributes: atributos, updateEnabled: true, listIds }); }
  catch (e) {
    if (!/attribute/i.test((e as Error).message)) throw e;
    await brevo("/contacts", { email, attributes: { FIRSTNAME: atributos.FIRSTNAME ?? "" }, updateEnabled: true, listIds });
  }
}

// ---------- Quién llama ----------
async function usuarioDe(req: Request) {
  const t = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!t || t.startsWith("sb_")) return null;
  const { data } = await sb.auth.getUser(t);
  return data?.user ?? null;
}
const esAdmin = async (id: string) => !!(await sb.from("profiles").select("is_admin").eq("id", id).maybeSingle()).data?.is_admin;
const iguales = (a: string, b: string) => { if (!a || !b || a.length !== b.length) return false; let x = 0; for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i); return x === 0; };

// Datos de ejemplo para los correos de prueba (admin.html)
export const EJEMPLOS: Record<string, Datos> = {
  solicitud: { familia: "Marta P.", alumno: "Lucas", curso: "3º ESO", tipo: "prueba", empieza: new Date(Date.now() + 3 * 864e5).toISOString(), minutos: 60, modalidad: "presencial", precio: 18, neto: 15.3 },
  aceptada: { profe: "Laura Méndez", alumno: "Lucas", tipo: "prueba", empieza: new Date(Date.now() + 3 * 864e5).toISOString(), minutos: 60, modalidad: "presencial" },
  rechazada: { profe: "Laura Méndez", empieza: new Date(Date.now() + 3 * 864e5).toISOString() },
  informe: { profe: "Laura Méndez", alumno: "Lucas", tema: "Ecuaciones de segundo grado", bien: "Ya aplica la fórmula sin mirar los apuntes.", cuesta: "Se lía con los signos al despejar.", luego: "Problemas con enunciado y repaso de signos." },
  mensaje: { de: "Laura Méndez", texto: "Hola, Marta. Hoy hemos avanzado mucho con las ecuaciones. Le he dejado 5 ejercicios para el jueves." },
  publicada: { id: "laura", fundador: true, fin_fundador: "30 de junio de 2027" },
  lista: { zona: "Chamberí", apertura: "miércoles 6 de enero", anticipado: "domingo 3 de enero" },
  recordatorio: { rol: "familia", profe: "Laura Méndez", alumno: "Lucas", empieza: new Date(Date.now() + 864e5).toISOString(), minutos: 60, modalidad: "presencial" },
  resumen: { clases_semana: 7, hechas: 6, ingresos: 112, pendientes: 1 },
  grupo: { id: "g1", asignatura: "Matemáticas", curso: "4º ESO", zona: "Chamberí", dia: "Martes", hora: "18:00", plazas: 3 },
  bienvenida_profe: { fundador: true, apertura: "miércoles 6 de enero" },
  bienvenida_familia: { abierto: false, apertura: "miércoles 6 de enero", anticipado: "domingo 3 de enero" },
};

// Con CORREOS_VISTA_PREVIA=1 no arranca el servidor: lo usa vista-previa.ts para ver los correos sin mandarlos
if (Deno.env.get("CORREOS_VISTA_PREVIA") !== "1") Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(req) });
  if (req.method !== "POST") return json(req, { ok: false, error: "Método no permitido" }, 405);
  let body: Datos; try { body = await req.json(); } catch { return json(req, { ok: false, error: "JSON no válido" }, 400); }

  try {
    // 1) Desde la base de datos (SQL 11): {correo, para, datos} o {correos: [...]}, con la clave compartida
    if (req.headers.get("x-clave-correos") !== null) {
      if (!CLAVE || !iguales(req.headers.get("x-clave-correos") ?? "", CLAVE)) return json(req, { ok: false, error: "No autorizado" }, 401);
      const lista = Array.isArray(body.correos) ? body.correos : [body];
      const resultados = [];
      for (const c of lista.slice(0, 300)) { // el mismo tope que pone el SQL (11 y 15) en «grupo nuevo en tu zona»
        try {
          if (c.correo === "contacto_lista") { await contacto(c.para.email, c.datos ?? {}, [LISTA_ESPERA]); resultados.push({ ok: true }); continue; }
          await enviar(c.correo, c.para, c.datos); resultados.push({ ok: true });
        } catch (e) { console.error("correo", c?.correo, (e as Error).message); resultados.push({ ok: false, error: (e as Error).message }); }
      }
      return json(req, { ok: resultados.every((r) => r.ok), resultados });
    }

    // 2) Desde la web, con la sesión del usuario
    const u = await usuarioDe(req);
    if (!u) return json(req, { ok: false, error: "Hace falta iniciar sesión" }, 401);

    // Novedades (publicidad): darse de alta o de baja en la lista de Brevo. Solo con su permiso explícito (casilla en Ajustes).
    if (body.tipo === "novedades") {
      const m = u.user_metadata ?? {};
      if (!LISTA_NOVEDADES) return json(req, { ok: true, aviso: "Lista de novedades sin configurar" });
      if (body.alta) await contacto(u.email!, { FIRSTNAME: m.first_name ?? "", LASTNAME: m.last_name ?? "", ROL: m.role === "teacher" ? "profe" : "familia", ZONA: m.zona ?? "" }, [LISTA_NOVEDADES]);
      else await contacto(u.email!, {}, [], [LISTA_NOVEDADES]).catch(() => {});
      return json(req, { ok: true });
    }

    // Solo el equipo: correos de prueba y pasar la lista de espera a Brevo
    if (!(await esAdmin(u.id))) return json(req, { ok: false, error: "Solo para el equipo" }, 403);
    if (body.tipo === "prueba") {
      const nombres = body.correo ? [String(body.correo)] : Object.keys(CORREOS);
      const hechos: string[] = [], fallos: string[] = [];
      for (const n of nombres) {
        try { await enviar(n, { email: u.email!, nombre: u.user_metadata?.first_name ?? "" }, EJEMPLOS[n] ?? {}); hechos.push(n); }
        catch (e) { fallos.push(`${n}: ${(e as Error).message}`); }
      }
      return json(req, { ok: !fallos.length, enviados: hechos, fallos, a: u.email });
    }
    if (body.tipo === "sincronizar_lista") {
      if (!LISTA_ESPERA) return json(req, { ok: false, error: "Falta el secreto BREVO_LISTA_ESPERA (número de la lista en Brevo)" }, 400);
      const { data, error } = await sb.from("lista_espera").select("email, nombre, tipo, zona, curso, asignaturas");
      if (error) throw error;
      let n = 0;
      for (const x of data ?? []) {
        try { await contacto(x.email, { FIRSTNAME: x.nombre ?? "", TIPO: x.tipo ?? "", ZONA: x.zona ?? "", CURSO: x.curso ?? "", ASIGNATURAS: (x.asignaturas ?? []).join(", ") }, [LISTA_ESPERA]); n++; }
        catch (e) { console.error("contacto", (e as Error).message); }
      }
      return json(req, { ok: true, contactos: n, total: (data ?? []).length });
    }
    if (body.tipo === "estado") return json(req, { ok: true, brevo: !!BREVO, clave: !!CLAVE, remitente: REMITENTE.email, listas: { espera: LISTA_ESPERA, novedades: LISTA_NOVEDADES } });
    return json(req, { ok: false, error: "Tipo desconocido" }, 400);
  } catch (e) {
    console.error((e as Error).message);
    return json(req, { ok: false, error: (e as Error).message }, 500);
  }
});
