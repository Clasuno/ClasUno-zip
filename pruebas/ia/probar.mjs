/* Banco de pruebas del asistente de la portada: IA.interpretar (texto libre → necesidades) e IA.recomendar.
   Carga web/assets/datos.js y web/assets/ia.js tal cual (se cuelgan de «window») en un contexto aislado de Node.

   Uso (Node 18 o más, sin dependencias):
     node pruebas/ia/probar.mjs                  → casos.json y casos-control.json (si existe) con el ia.js de la web
     node pruebas/ia/probar.mjs --todo           → enseña todos los fallos (por defecto, los 40 primeros de cada archivo)
     node pruebas/ia/probar.mjs --ia=otra/ia.js  → prueba otra versión de ia.js (para comparar con la anterior)
     node pruebas/ia/probar.mjs --casos=archivo.json

   Cómo se escribe un caso: { "texto": "...", "esperado": { …solo lo que se tiene que sacar… } }
   - Campos ESTRICTOS (asig, nivel, curso, zona, dias, franja, precioMax, modo, grupo): si no aparecen en «esperado»
     tienen que salir vacíos (null, [] o false). Así también se cuentan los falsos positivos.
   - Campos OPCIONALES (objetivo, tema): solo se comprueban si aparecen en «esperado» (también se puede poner null).
   - asig y dias se comparan sin importar el orden. tema se compara sin tildes ni mayúsculas. */
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.resolve(AQUI, '..', '..');
const opcion = k => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : null; };
const TODO = process.argv.includes('--todo');
const RUTA_IA = path.resolve(opcion('ia') || path.join(RAIZ, 'web', 'assets', 'ia.js'));
const RUTA_DATOS = path.join(RAIZ, 'web', 'assets', 'datos.js');
const ARCHIVOS = opcion('casos') ? [path.resolve(opcion('casos'))]
  : ['casos.json', 'casos-control.json'].map(f => path.join(AQUI, f)).filter(f => fs.existsSync(f));

const ESTRICTOS = ['asig', 'nivel', 'curso', 'zona', 'dias', 'franja', 'precioMax', 'modo', 'grupo'];
const OPCIONALES = ['objetivo', 'tema'];
const CAMPOS = [...ESTRICTOS, ...OPCIONALES];

// Carga los dos scripts como en el navegador: «window» es el propio objeto global
function cargar() {
  const ctx = vm.createContext({ console, setTimeout, clearTimeout });
  ctx.window = ctx;
  vm.runInContext(fs.readFileSync(RUTA_DATOS, 'utf8'), ctx, { filename: 'datos.js' });
  vm.runInContext(fs.readFileSync(RUTA_IA, 'utf8'), ctx, { filename: path.basename(RUTA_IA) });
  if (!ctx.IA || !ctx.D) throw new Error('No se han cargado window.D o window.IA');
  return ctx;
}

const sinTildes = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const vacio = v => v == null || v === '' || v === false || (Array.isArray(v) && !v.length);
function igual(campo, esperado, sale) {
  if (vacio(esperado) || vacio(sale)) return vacio(esperado) && vacio(sale);
  if (Array.isArray(esperado)) return Array.isArray(sale) && [...esperado].sort().join() === [...sale].sort().join();
  if (campo === 'tema') return sinTildes(esperado) === sinTildes(sale);
  if (typeof esperado === 'number') return Number(sale) === esperado;
  return esperado === sale;
}
const ver = v => v === undefined ? '—' : JSON.stringify(v);

function probarArchivo(IA, archivo) {
  const casos = JSON.parse(fs.readFileSync(archivo, 'utf8'));
  const est = Object.fromEntries(CAMPOS.map(c => [c, { total: 0, bien: 0, fp: 0, faltan: 0, mal: 0 }]));
  const fallos = []; let exactos = 0, errores = 0;
  const t0 = process.hrtime.bigint();
  for (const caso of casos) {
    let r;
    try { r = IA.interpretar(caso.texto); } catch (e) { errores++; fallos.push({ caso, difs: [['error', '', e.message]] }); continue; }
    const difs = [];
    for (const c of CAMPOS) {
      if (!ESTRICTOS.includes(c) && !(c in caso.esperado)) continue;
      const esp = caso.esperado[c], sale = r[c], s = est[c];
      s.total++;
      if (igual(c, esp, sale)) { s.bien++; continue; }
      if (vacio(esp)) s.fp++; else if (vacio(sale)) s.faltan++; else s.mal++;
      difs.push([c, esp, sale]);
    }
    if (difs.length) fallos.push({ caso, difs }); else exactos++;
  }
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  return { casos, est, fallos, exactos, errores, ms };
}

const pct = (a, b) => b ? (100 * a / b).toFixed(1).padStart(5) + ' %' : '   —   ';
function informe(nombre, { casos, est, fallos, exactos, errores, ms }) {
  console.log(`\n=== ${nombre}: ${casos.length} casos ===`);
  console.log(`Acierto completo (todos los campos bien): ${exactos}/${casos.length} = ${pct(exactos, casos.length).trim()}` + (errores ? `  ·  ${errores} errores` : '') + `  ·  ${(ms / casos.length).toFixed(3)} ms por texto`);
  console.log('\ncampo       acierto    casos   falsos+  no visto  distinto');
  let bien = 0, total = 0;
  for (const c of CAMPOS) {
    const s = est[c]; bien += s.bien; total += s.total;
    console.log(`${c.padEnd(10)} ${pct(s.bien, s.total)}  ${String(s.total).padStart(6)}  ${String(s.fp).padStart(7)}  ${String(s.faltan).padStart(8)}  ${String(s.mal).padStart(8)}`);
  }
  console.log(`${'(campos)'.padEnd(10)} ${pct(bien, total)}  ${String(total).padStart(6)}`);
  if (!fallos.length) return;
  const lista = TODO ? fallos : fallos.slice(0, 40);
  console.log(`\nFallos (${fallos.length}${lista.length < fallos.length ? `, se enseñan ${lista.length}; --todo para verlos todos` : ''}):`);
  for (const { caso, difs } of lista) {
    console.log(`  ✗ «${caso.texto}»`);
    for (const [c, e, s] of difs) console.log(`      ${c}: esperado ${ver(e)}, sale ${ver(s)}`);
  }
}

/* Comprobaciones del recomendador con los profes de ejemplo de datos.js (no dependen de Supabase) */
function comprobarRecomendar(ctx) {
  const { IA, D } = ctx;
  const km = (a, b) => D.distancia(a, b) * 0.075;
  const C = [
    ['Online: nadie que solo dé clase en persona', 'Clases online de matemáticas para 3º ESO', (r) => r.length && r.every(x => x.p.modo !== 'presencial')],
    ['En persona: nadie solo online ni a más de 12 km', 'Inglés presencial en Las Rozas para 2º ESO', (r, n) => r.every(x => x.p.modo !== 'online' && (!x.p.zona || km(n.zona, x.p.zona) <= 12))],
    ['En persona y lejos: no se ofrece «online» al que vive lejos', 'Física 1º bachillerato en Alcalá, que venga a casa', (r) => r.every(x => !x.por.some(t => /^Online/.test(t)))],
    ['Dos asignaturas: el primero da las dos', 'Mates y física para 2º de bachillerato', (r) => r[0] && ['mat', 'fyq'].every(a => r[0].p.asig.includes(a))],
    ['Primaria: el primero da Primaria y ninguno es solo de Bachillerato o más', 'Mates para mi hijo de 8 años en Majadahonda', (r) => r[0] && r[0].p.niveles.includes('Primaria') && r.every(x => x.p.niveles.some(v => v === 'Primaria' || v === 'ESO'))],
    ['Presupuesto: el primero entra en el presupuesto', 'Lengua 2º ESO hasta 15 euros', (r, n) => r[0] && r[0].p.precio <= n.precioMax],
    ['Adultos: el primero da clase a adultos', 'Inglés para adultos, online', (r) => r[0] && r[0].p.niveles.includes('Adultos')],
    ['FP: el primero da FP', 'Programación para el ciclo de DAM', (r) => r[0] && r[0].p.niveles.includes('FP')],
    ['Cerca: en Moncloa sale primero quien vive en Moncloa', 'Física 2º bachillerato en Moncloa, presencial', (r) => r[0] && r[0].p.zona === 'moncloa'],
    ['Sin datos: devuelve 3 profes sin fallar', 'hola', (r) => r.length === 3]
  ];
  console.log('\n=== Recomendador (IA.recomendar) ===');
  let ok = 0;
  for (const [nombre, texto, f] of C) {
    let bien = false, quien = '';
    try { const n = IA.interpretar(texto); const r = IA.recomendar(n, 3); bien = !!f(r, n); quien = r.map(x => x.p.id).join(', '); } catch (e) { quien = 'error: ' + e.message; }
    if (bien) ok++;
    console.log(`  ${bien ? '✓' : '✗'} ${nombre}  («${texto}» → ${quien})`);
  }
  console.log(`  ${ok}/${C.length} bien`);
}

const ctx = cargar();
console.log(`ia.js: ${path.relative(RAIZ, RUTA_IA) || RUTA_IA}`);
for (const a of ARCHIVOS) informe(path.basename(a), probarArchivo(ctx.IA, a));
comprobarRecomendar(ctx);
