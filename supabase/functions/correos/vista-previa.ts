// Vista previa de los correos, sin mandarlos: deno run --allow-env --allow-write --allow-read --allow-net vista-previa.ts [carpeta]
// Escribe un .html por correo, con datos de ejemplo, para abrirlo en el navegador.
Deno.env.set("CORREOS_VISTA_PREVIA", "1");
Deno.env.set("SUPABASE_URL", Deno.env.get("SUPABASE_URL") ?? "https://ejemplo.supabase.co");
Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "vista-previa");
const { CORREOS, EJEMPLOS } = await import("./index.ts");
const dir = Deno.args[0] ?? "vista-previa";
await Deno.mkdir(dir, { recursive: true });
const indice: string[] = [];
for (const [nombre, f] of Object.entries(CORREOS)) {
  const { asunto, html } = f({ email: "marta@ejemplo.com", nombre: "Marta Pérez" }, EJEMPLOS[nombre] ?? {});
  await Deno.writeTextFile(`${dir}/${nombre}.html`, html);
  indice.push(`<li><a href="${nombre}.html">${nombre}</a> · ${asunto}</li>`);
}
await Deno.writeTextFile(`${dir}/index.html`, `<!doctype html><meta charset="utf-8"><title>Correos de ClasUno</title><ul style="font:16px system-ui;line-height:2">${indice.join("")}</ul>`);
console.log(`${indice.length} correos en ${dir}/`);