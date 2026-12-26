// Copia la web (../web) a www/, que es lo que va dentro de la app.
// Deja fuera lo que solo sirve en el navegador: el service worker, la página «sin conexión»,
// la vista de presentación del iPhone, los ajustes de Netlify y los archivos de prueba que empiezan por «_».
import { cpSync, rmSync, existsSync, writeFileSync } from 'node:fs';
import { dirname, join, basename, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));
const origen = join(aqui, '..', '..', 'web');
const destino = join(aqui, '..', 'www');
const FUERA = new Set(['sw.js', 'sin-conexion.html', 'vista-app.html', 'admin.html', '_headers', '_redirects']);

if (!existsSync(origen)) { console.error('No encuentro la web en', origen); process.exit(1); }
rmSync(destino, { recursive: true, force: true });
let n = 0;
cpSync(origen, destino, {
  recursive: true,
  filter: f => {
    const b = basename(f);
    if (relative(origen, f) === '') return true;
    if (b.startsWith('_') || b.startsWith('.') || FUERA.has(b)) return false;
    n++; return true;
  }
});
writeFileSync(join(destino, 'version-app.txt'), new Date().toISOString() + '\n');
// Si está el google-services.json de Firebase, la app de Android puede recibir avisos (lo mira web/assets/avisos.js)
const avisosAndroid = existsSync(join(aqui, '..', 'android', 'app', 'google-services.json'));
writeFileSync(join(destino, 'app-nativa.json'), JSON.stringify({ avisosAndroid }) + '\n');
console.log(`Web copiada a www/ (${n} archivos y carpetas).`);
