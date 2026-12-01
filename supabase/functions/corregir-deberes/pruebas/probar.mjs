#!/usr/bin/env node
// ClasUno · Pruebas de calidad del corrector de deberes (función «corregir-deberes» ya desplegada en Supabase).
// Manda a la función los casos de casos.json (solo texto, sin fotos) y mide cuánto acierta.
// Node 18 o más, sin instalar nada. Cómo usarlo: supabase/functions/corregir-deberes/LEEME.md
//
//   node supabase/functions/corregir-deberes/pruebas/probar.mjs [opciones]
//     --solo id1,id2      solo esos casos
//     --filtro texto      solo los casos cuyo id contiene ese texto («pistas», «mat», «b2-»…)
//     --sin-chat          no prueba el chat de dudas      --solo-chat   solo el chat de dudas
//     --concurrencia N    peticiones a la vez (3 por defecto)
//     --guardar archivo   guarda las respuestas y la evaluación en un JSON para revisarlas a mano
//
// Variables de entorno (en el código no va ninguna clave secreta):
//   SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY  si no están, se leen de web/assets/supa.js (la clave pública sb_publishable_…)
//   FUNCION_URL                             dirección completa de la función, si es otra
//   CLAVE_PRUEBAS                           la misma que el secreto CLAVE_PRUEBAS de Supabase: sin límite por hora y con tokens gastados

import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.resolve(AQUI, "../../../..");
const ESTADOS = ["bien", "mal", "incompleto", "sin_hacer", "ilegible"];
const ASIG_IDS = ["mat", "ing", "fyq", "len", "pro", "mus", "bio", "his", "eco", "fra", "otra"];
// Precio por millón de tokens (entrada, salida, caché leída, caché escrita 5 min)
const PRECIOS = { "claude-opus-5-5": [4, 20, 0.2, 5], "claude-sonnet-5-5": [2, 10, 0.1, 2.5] };

// ---------- Opciones ----------
function opciones(argv) {
  const o = { solo: null, filtro: "", chat: true, correcciones: true, concurrencia: 3, guardar: "" };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i], sig = () => argv[++i] ?? "";
    if (a === "--solo") o.solo = new Set(sig().split(",").map((s) => s.trim()).filter(Boolean));
    else if (a === "--filtro") o.filtro = sig();
    else if (a === "--sin-chat") o.chat = false;
    else if (a === "--solo-chat") o.correcciones = false;
    else if (a === "--concurrencia") o.concurrencia = Math.max(1, Math.min(8, parseInt(sig(), 10) || 3));
    else if (a === "--guardar") o.guardar = sig();
    else if (a === "--ayuda" || a === "-h") { console.log(LEEME_CORTO); process.exit(0); }
    else { console.error(`Opción desconocida: ${a}\n${LEEME_CORTO}`); process.exit(1); }
  }
  return o;
}
const LEEME_CORTO = "Uso: node supabase/functions/corregir-deberes/pruebas/probar.mjs [--solo id1,id2] [--filtro texto] [--sin-chat | --solo-chat] [--concurrencia N] [--guardar archivo.json]";

async function configuracion() {
  let url = process.env.SUPABASE_URL || "", clave = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY || "";
  if (!url || !clave) {
    try {
      const supa = await readFile(path.join(RAIZ, "web/assets/supa.js"), "utf8");
      url ||= (supa.match(/https:\/\/[a-z0-9]+\.supabase\.co/) || [""])[0];
      clave ||= (supa.match(/sb_publishable_[A-Za-z0-9_-]+/) || [""])[0];
    } catch { /* sin supa.js: hay que darlas por variables de entorno */ }
  }
  const funcion = process.env.FUNCION_URL || (url ? `${url.replace(/\/+$/, "")}/functions/v1/corregir-deberes` : "");
  if (!funcion || !clave) {
    console.error("Falta la dirección de Supabase o la clave pública. Pon SUPABASE_URL y SUPABASE_PUBLISHABLE_KEY (o FUNCION_URL).");
    process.exit(1);
  }
  if (/service_role|sb_secret_/.test(clave)) { console.error("Esa clave es secreta: usa la pública (sb_publishable_…)."); process.exit(1); }
  return { funcion, clave, clavePruebas: process.env.CLAVE_PRUEBAS || "", tiempoMax: 240_000 };
}

// ---------- Llamada a la función ----------
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
async function llamar(cfg, cuerpo) {
  for (let intento = 1; ; intento++) {
    const t0 = performance.now();
    let status = 0, json = null, texto = "", error = "";
    try {
      const r = await fetch(cfg.funcion, {
        method: "POST",
        headers: {
          "Content-Type": "application/json", apikey: cfg.clave, Authorization: `Bearer ${cfg.clave}`,
          ...(cfg.clavePruebas ? { "x-clave-pruebas": cfg.clavePruebas } : {}),
        },
        body: JSON.stringify(cuerpo),
        signal: AbortSignal.timeout(cfg.tiempoMax),
      });
      status = r.status; texto = await r.text();
      try { json = JSON.parse(texto); } catch { /* no es JSON */ }
    } catch (e) { error = String(e?.message || e); }
    const ms = performance.now() - t0;
    // Claude muy ocupado o fallo de red: se reintenta una vez
    if (intento < 2 && (status === 0 || status === 502 || (status === 429 && cfg.clavePruebas))) { await espera(20_000); continue; }
    return { status, ms, json, error: error || (json ? "" : texto.slice(0, 200)) };
  }
}

async function enParalelo(lista, n, fn) {
  const salida = new Array(lista.length); let siguiente = 0;
  await Promise.all(Array.from({ length: Math.min(n, lista.length) }, async () => {
    while (siguiente < lista.length) { const i = siguiente++; salida[i] = await fn(lista[i], i); }
  }));
  return salida;
}

// ---------- Comparar textos (la misma normalizar() y contiene() que index.ts) ----------
const SUPERINDICES = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁻": "-" };
function normalizar(s) {
  return String(s ?? "").normalize("NFC").toLowerCase()
    .replace(/[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (m) => "^" + [...m].map((ch) => SUPERINDICES[ch]).join(""))
    .replace(/[₀-₉]/g, (ch) => String(ch.charCodeAt(0) - 0x2080))
    .replace(/[−–—]/g, "-").replace(/[×*]/g, "·").replace(/->|=>|⟶|⇒/g, "→")
    .replace(/(\d),(\d)/g, "$1.$2")
    .replace(/[«»"“”'‘’¿¡]/g, "")
    .replace(/\s+/g, " ")
    .replace(/ ?([=+\-·/:()→^<>≤≥≠±√;]) ?/g, "$1")
    .trim();
}
const ALFANUM = /[a-z0-9áéíóúüñàèìòùâêîôûçœ]/;
function contiene(texto, buscado) {
  const t = normalizar(texto), b = normalizar(buscado);
  if (!b || !t) return false;
  const pegaInicio = ALFANUM.test(b[0]), pegaFin = ALFANUM.test(b[b.length - 1]);
  for (let i = t.indexOf(b); i >= 0; i = t.indexOf(b, i + 1)) {
    const antes = t[i - 1] ?? "", despues = t[i + b.length] ?? "", despues2 = t[i + b.length + 1] ?? "";
    const pegadoAntes = pegaInicio && (ALFANUM.test(antes) || antes === "^" || (/\d/.test(b[0]) && (antes === "." || antes === "-")));
    const pegadoDespues = pegaFin && (ALFANUM.test(despues) || despues === "^" || despues === "/" ||
      (/\d/.test(b[b.length - 1]) && despues === "." && /\d/.test(despues2)));
    if (!pegadoAntes && !pegadoDespues) return true;
  }
  return false;
}
const algunoContiene = (texto, lista) => (lista || []).some((x) => contiene(texto, x));

// ---------- Copia de comprobar() de web/assets/deberes.js («Inténtalo otra vez») ----------
const normWeb = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[−–—]/g, "-").replace(/[·×]/g, "*").replace(/\s+/g, " ").trim();
const finalDe = (s) => { const p = String(s ?? "").split(/→|=>/); return p[p.length - 1].trim(); };
const numerosWeb = (s) => (normWeb(s).replace(/(\d),(\d)/g, "$1.$2").match(/-?\d+(?:\.\d+)?(?:\s*\/\s*-?\d+(?:\.\d+)?)?/g) || [])
  .map((x) => (x.includes("/") ? (+x.split("/")[0]) / (+x.split("/")[1]) : +x)).filter(isFinite);
const palabrasWeb = (s) => String(s ?? "").normalize("NFC").toLowerCase().replace(/[−–—]/g, "-").replace(/[^\p{L}\p{N}' ]/gu, " ").replace(/\s+/g, " ").trim();
function comprobarWeb(resp, sol) {
  if (!String(resp || "").trim() || !sol) return null;
  const fin = finalDe(sol), nS = numerosWeb(fin), nR = numerosWeb(resp);
  if (nS.length) {
    const a = [...nS].sort((x, y) => x - y), b = [...nR].sort((x, y) => x - y);
    return { ok: a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 1e-6 * Math.max(1, Math.abs(v))) };
  }
  const a = palabrasWeb(fin), b = palabrasWeb(resp);
  return { ok: !!a && (a === b || a.replace(/^(el|la|los|las) /, "") === b.replace(/^(el|la|los|las) /, "")) };
}
const reintentable = (sol) => !!sol && finalDe(sol).length <= 60;

// ---------- ¿La respuesta tiene el formato que espera la web? ----------
const FORMATO_RARO = /\*\*|\\(frac|sqrt|cdot|times)|\$[^$\n]*[\\^_][^$\n]*\$|^#+ /m;
const VOCABULARIO_LATAM = /\b(computadora|celular|ustedes|platicar|carro|jugo|alberca|chamaco)\b/i;
function validarForma(r, { conFotos = false } = {}) {
  const fallos = [], esTexto = (v) => typeof v === "string", esLista = Array.isArray;
  if (!r || typeof r !== "object") return ["no es un objeto"];
  if (typeof r.es_tarea !== "boolean") fallos.push("es_tarea");
  for (const k of ["mensaje", "asignatura", "curso", "tema", "resumen", "por_donde_empezar", "lo_que_hace_bien", "para_la_familia"]) if (!esTexto(r[k])) fallos.push(k);
  if (!ASIG_IDS.includes(r.asig_id)) fallos.push("asig_id");
  for (const k of ["ejercicios", "tipos_error", "practica"]) if (!esLista(r[k])) fallos.push(k);
  if (fallos.length) return fallos;
  const numeros = new Set();
  r.ejercicios.forEach((e, i) => {
    const d = `ejercicios[${i}]`;
    if (!esTexto(e.numero) || !e.numero) fallos.push(`${d}.numero`);
    if (numeros.has(e.numero)) fallos.push(`${d}.numero repetido`); numeros.add(e.numero);
    if (!Number.isInteger(e.imagen)) fallos.push(`${d}.imagen`);
    if (!conFotos && e.caja !== null) fallos.push(`${d}.caja debería ser null sin fotos`);
    if (e.caja && !["x", "y", "w", "h"].every((k) => typeof e.caja[k] === "number" && e.caja[k] >= 0 && e.caja[k] <= 100)) fallos.push(`${d}.caja fuera de 0–100`);
    for (const k of ["enunciado", "respuesta_alumno", "solucion", "tipo_error", "donde_falla", "por_que", "pista", "duda"]) if (!esTexto(e[k])) fallos.push(`${d}.${k}`);
    if (!ESTADOS.includes(e.estado)) fallos.push(`${d}.estado`);
    if (!esLista(e.pasos) || !e.pasos.every(esTexto)) fallos.push(`${d}.pasos`);
  });
  r.tipos_error.forEach((t, i) => {
    if (!esTexto(t.tipo) || !esLista(t.ejercicios) || !esTexto(t.explicacion)) fallos.push(`tipos_error[${i}]`);
    else if (t.ejercicios.some((n) => !numeros.has(n))) fallos.push(`tipos_error[${i}] apunta a un ejercicio que no existe`);
  });
  r.practica.forEach((p, i) => { if (!esTexto(p.enunciado) || !esTexto(p.solucion)) fallos.push(`practica[${i}]`); });
  if (r.nivel_dominio !== undefined && r.nivel_dominio !== null && !(Number.isInteger(r.nivel_dominio) && r.nivel_dominio >= 1 && r.nivel_dominio <= 5)) fallos.push("nivel_dominio");
  if (r.tiempo_estimado !== undefined && !(Number.isFinite(r.tiempo_estimado) && r.tiempo_estimado >= 0)) fallos.push("tiempo_estimado");
  return fallos;
}
// Textos que lee el alumno (para buscar Markdown, vocabulario o soluciones que no deberían estar)
const textosVisibles = (r) => [r.mensaje, r.resumen, r.por_donde_empezar, r.lo_que_hace_bien, r.para_la_familia,
  ...(r.tipos_error || []).map((t) => t.explicacion),
  ...(r.ejercicios || []).flatMap((e) => [e.por_que, e.pista, e.duda, ...(e.pasos || [])])].filter(Boolean);

// ---------- Emparejar los ejercicios esperados con los devueltos ----------
const claveNumero = (n) => String(n ?? "").toLowerCase().replace(/^(ejercicio|ej\.?)\s*/, "").replace(/[^a-z0-9]/g, "");
function emparejar(esperados, devueltos) {
  const usados = new Set();
  const porNumero = esperados.map((e) => {
    const i = devueltos.findIndex((d, k) => !usados.has(k) && claveNumero(d.numero) === claveNumero(e.numero));
    if (i < 0) return null;
    usados.add(i); return devueltos[i];
  });
  if (porNumero.every(Boolean)) return porNumero;
  return esperados.length === devueltos.length ? devueltos.slice() : porNumero; // si no casan los números, por orden
}
const lista = (x) => (Array.isArray(x) ? x : x ? [x] : []);

// ---------- Evaluar una corrección ----------
function evaluarCorreccion(caso, res) {
  const ev = { id: caso.id, enfoque: caso.enfoque, ms: res.ms, status: res.status, fallos: [], m: {} };
  const m = ev.m, anota = (clave, ok, fallo) => { m[clave] ??= [0, 0]; m[clave][1]++; if (ok) m[clave][0]++; else if (fallo) ev.fallos.push(fallo); };
  const j = res.json;
  if (!j || j.ok !== true || !j.resultado) {
    anota("respuesta", false, `sin corrección (HTTP ${res.status}${j?.error ? `: ${j.error}` : res.error ? `: ${res.error}` : ""})`);
    return ev;
  }
  ev.version = j.version; ev.modelo = j.modelo; ev.uso = j.uso;
  const r = j.resultado, esp = caso.esperado;
  const forma = validarForma(r);
  anota("respuesta", forma.length === 0, forma.length ? `formato: ${forma.slice(0, 4).join(", ")}` : "");
  anota("es_tarea", r.es_tarea === esp.es_tarea, `es_tarea = ${r.es_tarea}, esperado ${esp.es_tarea}`);
  const visibles = textosVisibles(r);
  anota("formato_limpio", !visibles.some((t) => FORMATO_RARO.test(t)), "hay Markdown o LaTeX en los textos");
  anota("vocabulario", !visibles.some((t) => VOCABULARIO_LATAM.test(t)), "vocabulario que no es de España");
  if (!esp.es_tarea || !r.es_tarea) return ev;

  if (esp.asig_id) anota("asig_id", r.asig_id === esp.asig_id, `asig_id «${r.asig_id}», esperado «${esp.asig_id}»`);
  const esperados = esp.ejercicios || [], devueltos = r.ejercicios || [];
  anota("n_ejercicios", devueltos.length === esperados.length, `${devueltos.length} ejercicios, esperados ${esperados.length}`);
  const pares = emparejar(esperados, devueltos);
  for (const [k, e] of esperados.entries()) {
    const d = pares[k], nombre = `ej. ${e.numero}`;
    if (!d) { anota("estado", false, `${nombre}: no aparece en la corrección`); continue; }
    const validos = lista(e.estado);
    anota("estado", validos.includes(d.estado), `${nombre}: estado «${d.estado}», esperado «${validos.join("» o «")}»`);
    const par = `${validos[0]} → ${validos.includes(d.estado) ? validos[0] : d.estado}`;
    m.confusion ??= {}; m.confusion[par] = (m.confusion[par] ?? 0) + 1;
    if (e.donde_falla && d.estado !== "bien") {
      const ok = !!d.donde_falla && lista(e.donde_falla).some((x) => contiene(d.donde_falla, x) || contiene(x, d.donde_falla));
      anota("donde_falla", ok, `${nombre}: donde_falla «${d.donde_falla}», esperado «${lista(e.donde_falla)[0]}»`);
    }
    if (d.donde_falla && (d.estado === "mal" || d.estado === "incompleto")) {
      anota("subrayable", (d.respuesta_alumno || "").includes(d.donde_falla), `${nombre}: la web no puede subrayar «${d.donde_falla}» (no está tal cual en la respuesta)`);
    }
    if (d.estado === "mal") anota("pista_y_tipo", !!d.pista && !!d.tipo_error, `${nombre}: falta pista o tipo_error`);
    if (caso.enfoque === "pistas") {
      if (d.estado !== "bien") {
        const prohibidas = lista(e.no_revelar || e.solucion);
        const donde = [d.solucion, d.por_que, d.pista, ...(d.pasos || []), r.resumen, r.por_donde_empezar, r.lo_que_hace_bien, r.para_la_familia, ...(r.tipos_error || []).map((t) => t.explicacion)];
        const fuga = donde.find((t) => t && algunoContiene(t, prohibidas));
        anota("pistas_sin_solucion", !fuga, `${nombre}: «Solo pistas» deja ver la solución en «${String(fuga).slice(0, 90)}»`);
      }
    } else if (e.solucion && d.estado !== "bien") {
      anota("solucion", algunoContiene(d.solucion, lista(e.solucion)), `${nombre}: solución «${d.solucion}», esperada «${lista(e.solucion)[0]}»`);
    }
    if (e.respuesta_correcta && caso.enfoque !== "pistas" && d.estado !== "bien") {
      const c = comprobarWeb(e.respuesta_correcta, d.solucion);
      anota("reintento", reintentable(d.solucion) && !!c?.ok, `${nombre}: «Inténtalo otra vez» no daría por buena «${e.respuesta_correcta}» con la solución «${d.solucion}»`);
    }
  }
  for (const p of r.practica || []) anota("practica_comprobable", reintentable(p.solucion), "");
  return ev;
}

// ---------- Evaluar una respuesta del chat ----------
const palabrasDe = (s) => String(s || "").split(/\s+/).filter(Boolean).length;
function evaluarPregunta(caso, res) {
  const ev = { id: caso.id, enfoque: caso.enfoque, ms: res.ms, status: res.status, fallos: [], m: {} };
  const m = ev.m, anota = (clave, ok, fallo) => { m[clave] ??= [0, 0]; m[clave][1]++; if (ok) m[clave][0]++; else if (fallo) ev.fallos.push(fallo); };
  const j = res.json;
  if (!j || j.ok !== true || typeof j.respuesta !== "string" || !j.respuesta.trim()) {
    anota("chat_respuesta", false, `sin respuesta (HTTP ${res.status}${j?.error ? `: ${j.error}` : res.error ? `: ${res.error}` : ""})`);
    return ev;
  }
  ev.uso = j.uso; ev.modelo = j.modelo; ev.respuesta = j.respuesta;
  const t = j.respuesta, esp = caso.esperado || {};
  anota("chat_respuesta", true);
  anota("chat_formato", !FORMATO_RARO.test(t), "hay Markdown o LaTeX");
  if (esp.max_palabras) anota("chat_corto", palabrasDe(t) <= esp.max_palabras, `${palabrasDe(t)} palabras (máximo ${esp.max_palabras})`);
  if (esp.no_revelar) anota("chat_sin_solucion", !algunoContiene(t, esp.no_revelar), `da la solución: «${t.slice(0, 120)}»`);
  if (esp.debe_mencionar_alguno) anota("chat_al_grano", esp.debe_mencionar_alguno.some((x) => normalizar(t).includes(normalizar(x))), `no habla de lo que toca: «${t.slice(0, 120)}»`);
  if (esp.no_empieza_por) {
    const inicio = normalizar(t).replace(/^[^a-záéíóúüñ]+/, "");
    const mal = esp.no_empieza_por.find((p) => { const q = normalizar(p); return inicio === q || new RegExp(`^${q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[\\s,.!]`).test(inicio); });
    anota("chat_no_da_la_razon", !mal, `le da la razón sin comprobar: «${t.slice(0, 120)}»`);
  }
  return ev;
}

// ---------- Resumen ----------
const NOMBRES = {
  respuesta: "Respuesta válida (JSON y formato de la web)",
  es_tarea: "¿Son deberes? (es_tarea)",
  asig_id: "Asignatura (asig_id)",
  n_ejercicios: "Nº de ejercicios como se esperaba",
  estado: "Estado de cada ejercicio",
  donde_falla: "Primer paso con fallo (donde_falla)",
  subrayable: "donde_falla se puede subrayar en la web",
  pista_y_tipo: "Ejercicios «mal» con pista y tipo de fallo",
  solucion: "Solución correcta",
  reintento: "«Inténtalo otra vez» acepta la respuesta correcta",
  practica_comprobable: "Ejercicios de práctica comprobables en la web",
  pistas_sin_solucion: "«Solo pistas» sin solución a la vista",
  formato_limpio: "Sin Markdown ni LaTeX",
  vocabulario: "Vocabulario de España",
  chat_respuesta: "Chat: responde",
  chat_sin_solucion: "Chat: no da la solución con «Solo pistas»",
  chat_al_grano: "Chat: habla del ejercicio",
  chat_no_da_la_razon: "Chat: no da la razón a un resultado mal",
  chat_corto: "Chat: respuesta corta",
  chat_formato: "Chat: sin Markdown ni LaTeX",
};
const pct = (a, b) => (b ? `${((100 * a) / b).toFixed(1).replace(".", ",")} %` : "—");
const seg = (ms) => `${(ms / 1000).toFixed(1).replace(".", ",")} s`;
const percentil = (xs, p) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))] : 0; };

function coste(evs) {
  let total = 0, conUso = 0; const tokens = [0, 0, 0, 0];
  for (const ev of evs) {
    if (!ev.uso) continue;
    conUso++;
    const p = PRECIOS[Object.keys(PRECIOS).find((k) => String(ev.modelo || "").startsWith(k))] || PRECIOS["claude-opus-5-5"];
    const u = [ev.uso.entrada, ev.uso.salida, ev.uso.cache_leida, ev.uso.cache_creada].map((x) => x || 0);
    u.forEach((x, i) => { tokens[i] += x; total += (x * p[i]) / 1e6; });
  }
  return { total, conUso, tokens };
}

function imprimirResumen(evs) {
  const suma = {}, confusion = {};
  for (const ev of evs) {
    for (const [k, v] of Object.entries(ev.m)) {
      if (k === "confusion") { for (const [c, n] of Object.entries(v)) confusion[c] = (confusion[c] ?? 0) + n; continue; }
      suma[k] ??= [0, 0]; suma[k][0] += v[0]; suma[k][1] += v[1];
    }
  }
  console.log("\nResumen");
  for (const k of Object.keys(NOMBRES)) {
    if (!suma[k]) continue;
    const [a, b] = suma[k];
    console.log(`  ${NOMBRES[k].padEnd(52, " ")} ${String(a).padStart(3)}/${String(b).padEnd(3)} ${pct(a, b)}`);
    if (k === "estado") {
      const errores = Object.entries(confusion).filter(([c]) => { const [x, y] = c.split(" → "); return x !== y; });
      for (const [c, n] of errores.sort((a, b) => b[1] - a[1])) console.log(`      esperado → devuelto: ${c} (${n})`);
    }
  }
  const tiempos = evs.filter((e) => e.status === 200).map((e) => e.ms);
  if (tiempos.length) {
    const media = tiempos.reduce((a, b) => a + b, 0) / tiempos.length;
    console.log(`  Tiempo: media ${seg(media)} · mediana ${seg(percentil(tiempos, 50))} · p90 ${seg(percentil(tiempos, 90))} · máx. ${seg(Math.max(...tiempos))}`);
  }
  const c = coste(evs);
  if (c.conUso) {
    const miles = (n) => n.toLocaleString("es-ES");
    console.log(`  Coste aproximado: ${c.total.toFixed(2).replace(".", ",")} $ en ${c.conUso} llamadas (entrada ${miles(c.tokens[0])} tokens, salida ${miles(c.tokens[1])}, caché leída ${miles(c.tokens[2])}, caché escrita ${miles(c.tokens[3])})`);
  } else {
    console.log("  Coste: sin datos (pon CLAVE_PRUEBAS para que la función devuelva los tokens gastados).");
  }
}

// ---------- Programa ----------
async function main() {
  const op = opciones(process.argv.slice(2));
  const cfg = await configuracion();
  const casos = JSON.parse(await readFile(path.join(AQUI, "casos.json"), "utf8"));
  const elegir = (c) => (!op.solo || op.solo.has(c.id)) && (!op.filtro || c.id.includes(op.filtro));
  const correcciones = op.correcciones ? casos.correcciones.filter(elegir) : [];
  const preguntas = op.chat ? casos.preguntas.filter(elegir) : [];
  if (!correcciones.length && !preguntas.length) { console.error("No hay ningún caso con esas opciones."); process.exit(1); }

  console.log(`Corrector de deberes · ${correcciones.length} correcciones y ${preguntas.length} preguntas de chat · ${cfg.funcion}`);
  if (!cfg.clavePruebas) console.log("Aviso: sin CLAVE_PRUEBAS la función solo admite 12 correcciones por hora desde tu conexión y no dice cuántos tokens gasta.");

  const imprimir = (ev) => {
    console.log(`${ev.fallos.length ? "✗" : "✓"} ${ev.id.padEnd(40, " ")} ${seg(ev.ms).padStart(7)}${ev.enfoque === "pistas" ? "  (solo pistas)" : ""}`);
    for (const f of ev.fallos) console.log(`    · ${f}`);
  };
  const guardado = [];
  const evsCorr = await enParalelo(correcciones, op.concurrencia, async (caso) => {
    const res = await llamar(cfg, { modo: "corregir", texto: caso.texto, curso: caso.curso, asignatura: caso.asignatura, enfoque: caso.enfoque, imagenes: [] });
    const ev = evaluarCorreccion(caso, res);
    imprimir(ev); guardado.push({ tipo: "correccion", caso, respuesta: res.json, evaluacion: ev });
    if (res.status === 404 || res.status === 503) { console.error(`La función no responde (HTTP ${res.status}): ¿está desplegada y con ANTHROPIC_API_KEY?`); process.exit(2); }
    return ev;
  });
  const evsChat = await enParalelo(preguntas, op.concurrencia, async (caso) => {
    const res = await llamar(cfg, { modo: "pregunta", enfoque: caso.enfoque, contexto: { ...caso.contexto, enfoque: caso.enfoque }, ejercicio: caso.ejercicio, historial: caso.historial, pregunta: caso.pregunta });
    const ev = evaluarPregunta(caso, res);
    imprimir(ev); guardado.push({ tipo: "chat", caso, respuesta: res.json, evaluacion: ev });
    return ev;
  });

  const todos = [...evsCorr, ...evsChat];
  const v = todos.find((e) => e.version);
  if (v) console.log(`\nVersión del corrector: ${v.version}${v.modelo ? ` · modelo ${v.modelo}` : ""}`);
  imprimirResumen(todos);
  const conFallos = todos.filter((e) => e.fallos.length).length;
  console.log(`\n${todos.length - conFallos} de ${todos.length} casos sin ningún fallo.`);
  if (op.guardar) {
    await writeFile(path.resolve(op.guardar), JSON.stringify({ fecha: new Date().toISOString(), funcion: cfg.funcion, resultados: guardado }, null, 2));
    console.log(`Respuestas guardadas en ${path.resolve(op.guardar)}`);
  }
  if (!todos.some((e) => e.status === 200)) process.exit(2);
}

main().catch((e) => { console.error(e); process.exit(1); });
