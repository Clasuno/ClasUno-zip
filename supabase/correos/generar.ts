// Genera las plantillas de los correos de cuenta de Supabase (Authentication → Emails → Templates) con el mismo diseño
// que los avisos: letras del sistema (nada de fuentes web), botón que se ve bien en Outlook y Gmail, texto claro y en español.
// Uso: deno run --allow-write generar.ts   → escribe los .html de esta carpeta (y asuntos.md con los asuntos).
// Los enlaces van a https://clasuno.com/confirmar.html con el token: la persona pulsa un botón allí para confirmar, así los
// antivirus de algunos correos (Outlook, empresas) que «abren» los enlaces solos no gastan el enlace antes de tiempo.

const LETRA = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const C = { papel: "#F4F4F0", hoja: "#FFFFFF", tinta: "#111412", suave: "#5E6460", linea: "#E7E7E1", verde: "#17694D", verdeClaro: "#E4F2EA", rojo: "#D2492F" };
const p = (html: string) => `<p style="margin:0 0 14px;font-family:${LETRA};font-size:16px;line-height:1.6;color:${C.tinta}">${html}</p>`;
const boton = (texto: string, url: string) => `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:24px 0 8px"><tr>
  <td style="border-radius:12px;background:${C.verde}"><a href="${url}" style="display:inline-block;padding:15px 28px;font-family:${LETRA};font-size:16px;font-weight:600;line-height:1.2;color:#FFFFFF;text-decoration:none;border-radius:12px">${texto}</a></td></tr></table>`;
const codigo = (intro: string) => `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:18px 0 6px"><tr><td style="background:${C.verdeClaro};border-radius:14px;padding:16px 18px;font-family:${LETRA};font-size:14px;line-height:1.5;color:${C.tinta}">
  ${intro}<br><span style="display:inline-block;margin-top:6px;font-family:Menlo,Consolas,'Courier New',monospace;font-size:26px;font-weight:700;letter-spacing:6px;color:${C.tinta}">{{ .Token }}</span></td></tr></table>`;
const enlaceTexto = (url: string) => p(`<span style="font-size:13px;color:${C.suave}">Si el botón no funciona, copia este enlace en el navegador:<br><a href="${url}" style="color:${C.verde};word-break:break-all">${url}</a></span>`);
const hola = `{{ if .Data.first_name }}Hola, {{ .Data.first_name }}.{{ else }}Hola.{{ end }}`;

function plantilla(preencabezado: string, titulo: string, cuerpo: string, pie: string) {
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only"><title>${titulo}</title></head>
<body style="margin:0;padding:0;background:${C.papel};-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${C.papel}">${preencabezado}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:${C.papel}"><tr><td align="center" style="padding:28px 14px">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px">
    <tr><td style="padding:0 6px 18px;font-family:${LETRA};font-size:26px;font-weight:800;letter-spacing:-1px;color:${C.tinta}">clasuno<span style="color:${C.rojo}">.</span></td></tr>
    <tr><td style="background:${C.hoja};border:1px solid ${C.linea};border-radius:20px;padding:30px 28px">
      <h1 style="margin:0 0 16px;font-family:${LETRA};font-size:24px;line-height:1.25;font-weight:700;letter-spacing:-.3px;color:${C.tinta}">${titulo}</h1>
      ${cuerpo}
    </td></tr>
    <tr><td style="padding:18px 8px 0;font-family:${LETRA};font-size:12.5px;line-height:1.6;color:${C.suave}">${pie}<br>ClasUno · Clases particulares en tu barrio · Madrid · <a href="{{ .SiteURL }}" style="color:${C.suave}">clasuno.com</a></td></tr>
  </table>
</td></tr></table></body></html>`;
}

const conf = (tipo: string) => `{{ .SiteURL }}/confirmar.html?token_hash={{ .TokenHash }}&type=${tipo}`;
const PLANTILLAS: { archivo: string; nombre: string; asunto: string; html: string }[] = [
  { archivo: "confirmar-cuenta.html", nombre: "Confirm signup", asunto: "Confirma tu correo para empezar en ClasUno",
    html: plantilla("Un clic y tu cuenta queda lista.", "Confirma tu correo",
      p(hola) +
      `{{ if .Data.role }}{{ if eq .Data.role "teacher" }}${p("Confirma tu correo y seguimos con tu perfil de profe. Después solo te falta mandarnos la documentación y la videollamada.")}{{ else }}${p("Confirma tu correo y tu cuenta de ClasUno queda lista.")}{{ end }}{{ else }}${p("Confirma tu correo y tu cuenta de ClasUno queda lista.")}{{ end }}` +
      boton("Confirmar mi correo", conf("signup")) + codigo("¿Lo abres en otro dispositivo? Escribe este código en la web:") + enlaceTexto(conf("signup")),
      "Te llega porque alguien ha creado una cuenta en ClasUno con este correo ({{ .Email }}). Si no has sido tú, ignóralo: sin confirmar no se activa nada.") },
  { archivo: "cambiar-contrasena.html", nombre: "Reset password", asunto: "Cambia tu contraseña de ClasUno",
    html: plantilla("Pulsa el botón para elegir una contraseña nueva.", "Cambia tu contraseña",
      p(hola) + p("Has pedido cambiar la contraseña de tu cuenta de ClasUno. Pulsa el botón y escribe la nueva.") +
      boton("Elegir contraseña nueva", conf("recovery")) + p(`<span style="font-size:14px;color:${C.suave}">El enlace caduca en una hora y solo vale una vez.</span>`) + enlaceTexto(conf("recovery")),
      "Si no lo has pedido tú, ignora este correo: tu contraseña no cambia.") },
  { archivo: "cambiar-correo.html", nombre: "Change email address", asunto: "Confirma tu nuevo correo en ClasUno",
    html: plantilla("Confirma el cambio de correo de tu cuenta.", "Confirma tu nuevo correo",
      p(hola) + p("Has pedido cambiar el correo de tu cuenta de ClasUno de <b>{{ .Email }}</b> a <b>{{ .NewEmail }}</b>. Confírmalo con el botón.") +
      boton("Confirmar el cambio", conf("email_change")) + enlaceTexto(conf("email_change")),
      "Si no lo has pedido tú, no pulses nada y escríbenos a gestion@clasuno.com.") },
  { archivo: "enlace-entrar.html", nombre: "Magic link", asunto: "Tu enlace para entrar en ClasUno",
    html: plantilla("Entra en tu cuenta con un clic.", "Entra en ClasUno",
      p(hola) + p("Pulsa el botón para entrar en tu cuenta. No hace falta contraseña.") +
      boton("Entrar en ClasUno", conf("magiclink")) + codigo("O escribe este código en la web:") + enlaceTexto(conf("magiclink")),
      "Si no lo has pedido tú, ignora este correo.") },
  { archivo: "invitacion.html", nombre: "Invite user", asunto: "Te han invitado a ClasUno",
    html: plantilla("Acepta la invitación y crea tu contraseña.", "Te han invitado a ClasUno",
      p("Hola. Te han invitado a crear una cuenta en ClasUno, la web de clases particulares en tu barrio.") +
      boton("Aceptar la invitación", conf("invite")) + enlaceTexto(conf("invite")),
      "Si no esperabas esta invitación, ignora este correo.") },
  { archivo: "reautenticacion.html", nombre: "Reauthentication", asunto: "Tu código de seguridad de ClasUno",
    html: plantilla("Escribe este código para confirmar que eres tú.", "Confirma que eres tú",
      p(hola) + p("Para hacer este cambio en tu cuenta necesitamos confirmar que eres tú.") + codigo("Tu código:"),
      "Si no lo has pedido tú, cambia tu contraseña y escríbenos a gestion@clasuno.com.") },
];

for (const x of PLANTILLAS) await Deno.writeTextFile(new URL(x.archivo, import.meta.url), x.html);
await Deno.writeTextFile(new URL("asuntos.md", import.meta.url), `# Correos de cuenta: dónde va cada uno

Supabase → Authentication → Emails → Templates. En cada plantilla, pega el asunto y, en «Message body», el contenido del archivo.

| Plantilla en Supabase | Asunto | Archivo |
|---|---|---|
${PLANTILLAS.map((x) => `| ${x.nombre} | ${x.asunto} | \`supabase/correos/${x.archivo}\` |`).join("\n")}

Estos archivos los genera \`generar.ts\`: si cambias el diseño, cámbialo allí y vuelve a ejecutarlo (\`deno run --allow-write --allow-read generar.ts\`).
`);
console.log(`${PLANTILLAS.length} plantillas escritas`);
