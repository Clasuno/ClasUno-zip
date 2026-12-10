/* ClasUno como app: guarda lo necesario para abrir rápido y funcionar sin conexión.
   - Páginas: primero la red (así cada cambio subido se ve al momento); sin red, la copia guardada o «sin-conexion.html».
   - CSS, JS e iconos propios: también primero la red; sin red, la copia guardada.
   - Letra, librerías de fuera y fotos: la copia guardada al instante y se actualiza por detrás.
   - Supabase (datos, cuentas, chat) y cualquier envío (POST…) no se tocan nunca: siempre van a la red.
   Al cambiar algo importante de este archivo, sube VERSION para que los móviles tiren la caché vieja. */
const VERSION = 'clasuno-app-63';
const BASE = VERSION + '-base', PAGINAS = VERSION + '-paginas', RECURSOS = VERSION + '-recursos', FOTOS = VERSION + '-fotos';

const PRECARGA = [
  './', 'index.html', 'buscar.html', 'panel.html', 'deberes.html', 'grupos.html', 'entrar.html', 'profe.html', 'grupo.html',
  'ayuda.html', 'como-se-paga.html', 'dar-clases.html', 'kids.html', 'juegos.html', 'lanzamiento.html', 'legal.html', 'alta-profe.html', 'sin-conexion.html', 'clase.html', 'cartel.html',
  'assets/estilo.css', 'assets/comun.js', 'assets/movimiento.js', 'assets/datos.js', 'assets/supa.js', 'assets/mapa.js', 'assets/ia.js', 'assets/plan.js',
  'assets/deberes.js', 'assets/corrector.js', 'assets/app.js', 'assets/uno.js', 'assets/juegos.js', 'assets/juegos-datos.js', 'assets/juegos-combate.js', 'assets/juegos.css', 'assets/lanzamiento.js', 'assets/difundir.js', 'assets/cuaderno.js', 'assets/clase.js', 'assets/clase.css', 'assets/pelicula.js', 'assets/ejemplos/deberes-ejemplos.js', 'assets/ejemplos/deberes-ejemplo.jpg',
  'assets/marca/icono.svg', 'assets/marca/icono-32.png', 'assets/marca/icono-192.png', 'assets/marca/icono-512.png', 'assets/marca/icono-apple.png', 'assets/marca/icono-maskable-192.png', 'assets/marca/icono-maskable-512.png', 'confirmar.html',
  'manifest.webmanifest'
];
// Librerías y letra de fuera que sí se pueden guardar
const FUERA_OK = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.jsdelivr.net', 'cdnjs.cloudflare.com', 'unpkg.com'];
const FUERA_FOTOS = ['images.unsplash.com', 'server.arcgisonline.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(BASE).then(c => Promise.all(PRECARGA.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const claves = await caches.keys();
    await Promise.all(claves.filter(k => k.startsWith('clasuno-app-') && !k.startsWith(VERSION)).map(k => caches.delete(k)));
    if (self.registration.navigationPreload) await self.registration.navigationPreload.enable().catch(() => {});
    await self.clients.claim();
  })());
});

self.addEventListener('message', e => { if (e.data === 'actualizar') self.skipWaiting(); });

// Recorta una caché para que no crezca sin fin (fotos y teselas del mapa)
async function recortar(nombre, max) {
  const c = await caches.open(nombre), k = await c.keys();
  for (let i = 0; i < k.length - max; i++) await c.delete(k[i]);
}

async function pagina(e) {
  const req = e.request;
  try {
    const pre = await e.preloadResponse;
    const r = pre || await fetch(req);
    // Los enlaces de los correos (con su código de un solo uso) no se guardan en el móvil
    if (r && r.ok && !/[?&](token_hash|token|code|type)=/.test(req.url)) { const copia = r.clone(); caches.open(PAGINAS).then(c => c.put(quitarApp(req.url), copia)); }
    return r;
  } catch (err) {
    const url = quitarApp(req.url);
    return (await caches.match(url, { ignoreSearch: false })) || (await caches.match(url, { ignoreSearch: true }))
      || (await caches.match('sin-conexion.html')) || new Response('Sin conexión', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
}
// «?app=1» solo marca que se abrió desde el icono: se guarda la página sin él
function quitarApp(u) { const x = new URL(u); x.searchParams.delete('app'); x.hash = ''; return x.href; }

// Lo nuestro (CSS, JS, iconos): primero la red para que nunca se mezcle una página nueva con un JS viejo
async function propio(req) {
  try {
    const r = await fetch(req);
    if (r && r.ok) { const copia = r.clone(); caches.open(RECURSOS).then(c => c.put(req, copia)); }
    return r;
  } catch (err) {
    return (await caches.match(req, { ignoreSearch: true })) || Response.error();
  }
}

async function recurso(req, nombre, max) {
  const c = await caches.open(nombre);
  const guardada = await c.match(req);
  const red = fetch(req).then(r => {
    if (r && (r.ok || r.type === 'opaque')) { c.put(req, r.clone()); if (max) recortar(nombre, max); }
    return r;
  }).catch(() => null);
  return guardada || (await red) || Response.error();
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname.endsWith('supabase.co') || url.hostname.endsWith('supabase.in')) return;
  if (req.mode === 'navigate') return e.respondWith(pagina(e));
  if (url.origin === location.origin) {
    if (url.pathname.endsWith('/sw.js')) return;
    return e.respondWith(propio(req));
  }
  if (FUERA_OK.includes(url.hostname)) return e.respondWith(recurso(req, RECURSOS));
  if (FUERA_FOTOS.includes(url.hostname)) return e.respondWith(recurso(req, FOTOS, 150));
});
