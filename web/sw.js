/* ClasUno como app: guarda lo necesario para abrir rápido y funcionar sin conexión.
   - Páginas: primero la red (así cada cambio subido se ve al momento); sin red, la copia guardada o «sin-conexion.html».
   - CSS y JS propios: también primero la red; sin red (o si tarda más de 4 s), la copia guardada. Fotos e iconos: la copia al instante.
   - Páginas: si la red tarda más de 5 s y hay copia guardada, se enseña la copia (la red la actualiza por detrás).
   - Letra, librerías de fuera y fotos: la copia guardada al instante y se actualiza por detrás.
   - Supabase (datos, cuentas, chat) y cualquier envío (POST…) no se tocan nunca: siempre van a la red.
   Al cambiar algo importante de este archivo, sube VERSION para que los móviles tiren la caché vieja. */
const VERSION = 'clasuno-app-164';
const BASE = VERSION + '-base', PAGINAS = VERSION + '-paginas', RECURSOS = VERSION + '-recursos', FOTOS = VERSION + '-fotos';

const PRECARGA = [
  './', 'index.html', 'buscar.html', 'panel.html', 'deberes.html', 'grupos.html', 'entrar.html', 'profe.html', 'grupo.html',
  'ayuda.html', 'como-se-paga.html', 'dar-clases.html', 'kids.html', 'juegos.html', 'lanzamiento.html', 'legal.html', 'alta-profe.html', 'sin-conexion.html', 'clase.html', 'cartel.html',
  'assets/estilo.css', 'assets/movil.css', 'assets/movil.js', 'assets/chat.js', 'assets/barrio-claro.svg', 'assets/barrio-oscuro.svg', 'assets/comun.js', 'assets/movimiento.js', 'assets/objetos.js', 'assets/datos.js', 'assets/supa.js', 'assets/buscador.css', 'assets/buscador.js', 'assets/mapa.js', 'assets/ia.js', 'assets/plan.js',
  'assets/deberes.js', 'assets/corrector.js', 'assets/foto-editor.js', 'assets/app.js', 'assets/avisos.js', 'assets/bienvenida.js', 'assets/uno.js', 'assets/juegos.js', 'assets/juegos-datos.js', 'assets/juegos-combate.js', 'assets/juegos.css', 'assets/fotos/clase-en-casa.webp', 'assets/lanzamiento.js', 'assets/difundir.js', 'assets/cuaderno.js', 'assets/repaso.js', 'assets/clase.js', 'assets/clase.css', 'assets/ejemplos/deberes-ejemplos.js', 'assets/ejemplos/deberes-ejemplo.jpg',
  'assets/marca/icono.svg', 'assets/marca/icono-32.png', 'assets/marca/icono-192.png', 'assets/marca/icono-512.png', 'assets/marca/icono-apple.png', 'assets/marca/aviso.png', 'assets/marca/icono-maskable-192.png', 'assets/marca/icono-maskable-512.png', 'confirmar.html',
  'assets/letra/letra.css', 'assets/letra/figtree.woff2', 'assets/letra/figtree-ext.woff2', 'assets/letra/gabarito.woff2', 'assets/letra/gabarito-ext.woff2', 'assets/letra/caveat.woff2',
  'assets/libs/supabase.js', 'assets/libs/qrcode.js', 'assets/libs/leaflet.js', 'assets/libs/leaflet.css',
  'manifest.webmanifest'
];
const FUERA_FOTOS = ['images.unsplash.com', 'server.arcgisonline.com'];

self.addEventListener('install', e => {
  // Las páginas, el CSS y el JS, todos o ninguno: si falta uno (mala cobertura), sigue la versión anterior con su copia entera y se prueba otra vez.
  // Las imágenes y la letra pueden faltar.
  const pedir = u => new Request(u, { cache: 'reload' }), piezas = PRECARGA.filter(u => u === './' || /\.(html|css|js)$/.test(u));
  e.waitUntil(caches.open(BASE).then(async c => {
    await c.addAll(piezas.map(pedir));
    await Promise.all(PRECARGA.filter(u => !piezas.includes(u)).map(u => c.add(pedir(u)).catch(() => {})));
    await self.skipWaiting();
  }));
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const claves = await caches.keys();
    await Promise.all(claves.filter(k => k.startsWith('clasuno-app-') && !k.startsWith(VERSION)).map(k => caches.delete(k)));
    if (self.registration.navigationPreload) await self.registration.navigationPreload.enable().catch(() => {});
    await self.clients.claim();
  })());
});

// ---------- Avisos (push): los manda la función «push» de Supabase ----------
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch (x) {}
  e.waitUntil((async () => {
    // Con ClasUno delante, sin sonido (algunos navegadores obligan a enseñar siempre el aviso)
    const delante = (await self.clients.matchAll({ type: 'window' })).some(c => c.visibilityState === 'visible');
    await self.registration.showNotification(d.titulo || 'ClasUno', { body: d.texto || '', tag: d.tag || undefined, renotify: !!d.tag && !delante, silent: delante, lang: 'es',
      icon: 'assets/marca/icono-192.png', badge: 'assets/marca/aviso.png', data: { ir: /^[\w-]+\.html([?#].*)?$/.test(d.ir || '') ? d.ir : 'panel.html' } });
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.ir) || 'panel.html', self.registration.scope).href;
  e.waitUntil((async () => {
    const c = (await self.clients.matchAll({ type: 'window' }))[0];
    if (c) { try { await c.focus(); await c.navigate(url); return; } catch (x) {} }
    await self.clients.openWindow(url);
  })());
});

self.addEventListener('message', e => { if (e.data === 'actualizar') self.skipWaiting(); });

// Recorta una caché para que no crezca sin fin (fotos y teselas del mapa)
async function recortar(nombre, max) {
  const c = await caches.open(nombre), k = await c.keys();
  for (let i = 0; i < k.length - max; i++) await c.delete(k[i]);
}

// Con mala cobertura no se espera sin fin: si la red tarda más de «ms» y hay copia guardada, se usa la copia.
// La red sigue por detrás y deja la copia al día para la próxima vez.
function conPlazo(red, copia, ms) {
  return new Promise((ok, no) => {
    let hecho = false;
    const t = setTimeout(async () => { const g = await copia().catch(() => null); if (!hecho && g) { hecho = true; ok(g); } }, ms);
    red.then(r => { clearTimeout(t); if (!hecho) { hecho = true; ok(r); } }, err => { clearTimeout(t); if (!hecho) { hecho = true; no(err); } });
  });
}

// Páginas que han salido de la copia (red muy lenta o sin red): su CSS y su JS salen también de la copia, sin esperar y sin mezclar versiones
const deCopia = new Set();
async function pagina(e) {
  const req = e.request, url = quitarApp(req.url);
  const red = (async () => {
    const pre = await e.preloadResponse;
    const r = pre || await fetch(req);
    // Los enlaces de los correos (con su código de un solo uso) no se guardan en el móvil
    if (r && r.ok && !/[?&](token_hash|token|code|type)=/.test(req.url)) { const copia = r.clone(); e.waitUntil(caches.open(PAGINAS).then(c => c.put(url, copia)).then(() => recortar(PAGINAS, 60))); }
    return r;
  })();
  e.waitUntil(red.catch(() => {}));
  const guardada = async () => { const g = (await enCaches(url, PAGINAS)) || (await enCaches(url, PAGINAS, true)); if (g && e.resultingClientId) { deCopia.add(e.resultingClientId); if (deCopia.size > 20) deCopia.delete(deCopia.values().next().value); } return g; };
  try {
    return await conPlazo(red, guardada, 5000);
  } catch (err) {
    return (await guardada()) || (await caches.match('sin-conexion.html')) || new Response('Sin conexión', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
}
// La copia más nueva primero: la de la última visita y, si no la hay, la que se guardó al instalar
async function enCaches(req, primero, ignoreSearch = false) {
  return (await (await caches.open(primero)).match(req, { ignoreSearch })) || caches.match(req, { ignoreSearch });
}
// «?app=1» solo marca que se abrió desde el icono: se guarda la página sin él
function quitarApp(u) { const x = new URL(u); x.searchParams.delete('app'); x.hash = ''; return x.href; }

// Lo nuestro (CSS, JS): primero la red para que nunca se mezcle una página nueva con un JS viejo (con plazo si la red va muy lenta)
async function propio(e) {
  const req = e.request;
  // Fotos, iconos, letra y librerías propias: la copia guardada al instante (no cambian el funcionamiento) y se actualiza por detrás
  if (/\.(png|jpe?g|webp|gif|svg|ico|woff2)$|\/assets\/libs\//i.test(new URL(req.url).pathname)) return recurso(req, RECURSOS);
  const red = fetch(req).then(r => { if (r && r.ok) { const copia = r.clone(); e.waitUntil(caches.open(RECURSOS).then(c => c.put(req, copia))); } return r; });
  e.waitUntil(red.catch(() => {}));
  const guardada = () => enCaches(req, RECURSOS, true);
  if (deCopia.has(e.clientId)) { const g = await guardada(); if (g) return g; }
  try { return await conPlazo(red, guardada, 4000); }
  catch (err) { return (await guardada()) || Response.error(); }
}

async function recurso(req, nombre, max) {
  const c = await caches.open(nombre);
  // La copia de siempre o, si aún no la hay, la que se guardó al instalar (precarga): así iconos y letra salen también sin conexión
  const guardada = (await c.match(req)) || (new URL(req.url).origin === location.origin ? await caches.match(req, { ignoreSearch: true }) : undefined);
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
    return e.respondWith(propio(e));
  }
  if (FUERA_FOTOS.includes(url.hostname)) return e.respondWith(recurso(req, FOTOS, 150));
});
