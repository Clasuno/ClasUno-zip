/* Mapa real de la ciudad elegida (Leaflet + teselas de Esri).
   crearMapa(caja, opciones) → api { filtrar, foco, zona, zoom, contar, mapa, abrir, cerrar }
   v4 (2-dic-2026, «negro»): plano casi negro con el tema oscuro y claro con el claro (cambia solo al cambiar el tema, sin parpadeo),
   chinchetas de cristal que caen una detrás de otra, la del profe resaltado late, y fichas emergentes oscuras.
   Los estilos del plano van aquí dentro (se ponen una vez por página) para que se vea igual en la portada, el buscador y la ficha. */
(() => {
  if (document.getElementById('estilo-mapa')) return;
  const css = `
.mapa-caja .leaflet-container{background:var(--papel-2);font-family:var(--f)}
.mapa-caja path.leaflet-interactive:focus:not(:focus-visible){outline:none}
.mapa-caja .leaflet-tile{transition:opacity .5s ease!important}
/* En negro: el gris oscuro de Esri se apaga hasta casi negro y se le da un punto verde, como la web */
:root[data-theme="dark"] .mapa-caja .leaflet-tile-pane{filter:brightness(.62) contrast(1.18) saturate(.6)}
:root[data-theme="dark"] .mapa-caja .leaflet-container{background:#050706}
/* Un velo muy suave en los bordes: el plano se funde con la tarjeta */
.mapa-caja::after{content:"";position:absolute;inset:0;z-index:450;pointer-events:none;border-radius:inherit;
  box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--tinta) 6%,transparent),inset 0 0 60px -10px color-mix(in srgb,var(--papel) 70%,transparent)}
.mapa-caja.grande::after{display:none}
/* Chinchetas: cristal oscuro con el color de la asignatura */
.mapa-caja .pin{background:none;border:0;transition:opacity .35s var(--sal)}
.mapa-caja .pin-cuerpo{position:relative;display:inline-flex;align-items:center;gap:6px;transform:translate(-50%,-50%);
  background:var(--hoja);color:var(--tinta);
  border:1px solid color-mix(in srgb,var(--tinta) 14%,transparent);border-radius:99px;padding:3px 10px 3px 3px;font-weight:650;font-size:13px;letter-spacing:-.01em;white-space:nowrap;
  box-shadow:0 6px 18px -6px rgba(0,0,0,.55);transition:transform .35s var(--rebote),background .2s,color .2s,border-color .2s,box-shadow .3s;
  animation:pinCae .7s var(--sal) both;animation-delay:calc(var(--i,0) * 35ms)}
:root:not([data-theme="dark"]) .mapa-caja .pin-cuerpo{background:color-mix(in srgb,#fff 92%,transparent);box-shadow:0 1px 2px rgba(13,18,16,.1),0 6px 16px -6px rgba(13,18,16,.3)}
.mapa-caja .pin-cuerpo i{width:22px;height:22px;border-radius:50%;display:grid;place-items:center;color:#fff;font-style:normal;font-size:10px;font-weight:700;box-shadow:inset 0 0 0 1px rgba(255,255,255,.18)}
.mapa-caja .pin:hover .pin-cuerpo,.mapa-caja .pin.foco .pin-cuerpo{background:var(--butano);color:var(--butano-t);border-color:var(--butano);transform:translate(-50%,-50%) scale(1.14);
  box-shadow:0 0 0 4px color-mix(in srgb,var(--butano) 22%,transparent)}
/* El resaltado (al pasar por la tarjeta de la lista) lanza una onda */
.mapa-caja .pin.foco .pin-cuerpo::after{content:"";position:absolute;inset:-2px;border-radius:inherit;border:2px solid var(--butano);pointer-events:none;animation:pinOnda 1.4s var(--sal) infinite}
.mapa-caja .pin.apagado{opacity:0;pointer-events:none}
.mapa-caja .pin.apagado .pin-cuerpo{transform:translate(-50%,-50%) scale(.5)}
@keyframes pinCae{from{opacity:0;translate:0 -16px;scale:.6}60%{opacity:1}}
@keyframes pinOnda{from{opacity:.9;transform:scale(1)}to{opacity:0;transform:scale(1.5,1.9)}}
/* Barrios */
.mapa-caja .zona-area{fill:transparent;stroke:transparent;cursor:pointer;transition:fill .25s,stroke .25s,fill-opacity .25s}
.mapa-caja .zona-area:hover,.mapa-caja .zona-area.activa{fill:var(--butano);fill-opacity:.13;stroke:var(--butano);stroke-opacity:.75}
.mapa-caja .zona-radio{fill:var(--butano);fill-opacity:.12;stroke:var(--butano);stroke-dasharray:6 5;animation:zonaGira 18s linear infinite}
@keyframes zonaGira{to{stroke-dashoffset:-220}}
/* Ficha emergente y etiquetas: cristal oscuro */
.mapa-caja .leaflet-popup-content-wrapper{background:var(--hoja);color:var(--tinta);border:1px solid var(--linea-2);border-radius:16px;
  box-shadow:var(--sombra-alta)}
.mapa-caja .leaflet-popup-tip{background:var(--hoja);border:1px solid var(--linea-2);box-shadow:none}
.mapa-caja .leaflet-popup-content{margin:14px 16px}
.mapa-caja .mapa-pop{display:grid;gap:3px;font-family:var(--f);font-size:13px;min-width:190px;animation:popAbre .35s var(--sal)}
@keyframes popAbre{from{opacity:0;transform:translateY(6px)}}
.mapa-caja .mapa-pop b{font-size:15.5px;letter-spacing:-.015em;color:var(--tinta)}
.mapa-caja .mapa-pop span{color:var(--tinta-2)}
.mapa-caja .mapa-pop a{margin-top:8px;display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:7px 12px;border-radius:99px;background:var(--butano);color:var(--butano-t);font-weight:650;text-decoration:none;transition:background .2s}
.mapa-caja .mapa-pop a:hover{background:var(--butano-2)}
.mapa-caja .leaflet-tooltip{background:color-mix(in srgb,var(--hoja) 92%,transparent);color:var(--tinta);border:1px solid var(--linea-2);border-radius:9px;box-shadow:var(--sombra);font-weight:600;padding:4px 10px}
.mapa-caja .leaflet-tooltip-top::before{border-top-color:var(--linea-2)}
/* Controles */
.mapa-caja .leaflet-bar{border:1px solid var(--linea-2);border-radius:12px;overflow:hidden;box-shadow:var(--sombra)}
.mapa-caja .leaflet-bar a{background:var(--hoja);color:var(--tinta);border-bottom-color:var(--linea-2);transition:background .15s,color .15s}
.mapa-caja .leaflet-bar a:hover{background:var(--hoja-2);color:var(--butano)}
.mapa-caja .leaflet-control-attribution{background:color-mix(in srgb,var(--papel) 65%,transparent);color:var(--tinta-2);font-size:10px;border-top-left-radius:8px}
.mapa-caja .leaflet-control-attribution a{color:var(--tinta-2)}
.mapa-caja .mapa-ampliar{background:var(--hoja);border-color:var(--linea-2);color:var(--tinta);border-radius:99px;padding:7px 14px;transition:background .2s,transform .3s var(--sal)}
.mapa-caja .mapa-ampliar:hover{background:var(--hoja-2);transform:translateY(-1px)}
.mapa-caja .online-nube{background:var(--hoja);border:1px solid var(--linea-2);border-radius:99px;padding:7px 14px;}
.mapa-caja.grande{animation:mapaGrande .45s var(--sal)}
@keyframes mapaGrande{from{opacity:0;transform:scale(.97)}}
@media (prefers-reduced-motion:reduce){.mapa-caja .pin-cuerpo,.mapa-caja .pin.foco .pin-cuerpo::after,.mapa-caja .zona-radio,.mapa-caja .mapa-pop,.mapa-caja.grande{animation:none}}
`;
  const s = document.createElement('style'); s.id = 'estilo-mapa'; s.textContent = css;
  // Al principio del <head>: las páginas pueden cambiar cualquier cosa con su propio <style>
  document.head.prepend(s);
})();

const crearMapaYa = function (caja, op = {}) {
  const D = window.D;
  caja.classList.add('mapa-caja');
  caja.innerHTML = '<div class="mapa-lienzo"></div>';
  const lienzo = caja.firstChild;
  const oscuro = () => getComputedStyle(document.documentElement).colorScheme === 'dark';

  const mapa = L.map(lienzo, { zoomControl: !!op.botonesZoom, scrollWheelZoom: false, attributionControl: true, zoomSnap: 1, inertiaMaxSpeed: 1500 });
  // Teselas de Esri (gris claro / gris oscuro) con sus nombres de calles y barrios encima.
  // Con el tema oscuro, el estilo de arriba las oscurece un poco más para que el plano sea casi negro, como la web.
  const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/';
  const capa = () => {
    const t = oscuro() ? 'World_Dark_Gray' : 'World_Light_Gray';
    return L.layerGroup([
      L.tileLayer(`${ESRI}${t}_Base/MapServer/tile/{z}/{y}/{x}`, { maxZoom: 16, attribution: 'Mapa © Esri, HERE, Garmin, © OpenStreetMap' }),
      L.tileLayer(`${ESRI}${t}_Reference/MapServer/tile/{z}/{y}/{x}`, { maxZoom: 16 })
    ]);
  };
  let teselas = capa().addTo(mapa), oscuroAhora = oscuro();
  // Al cambiar el tema, el plano nuevo se pone encima y el viejo se quita cuando el nuevo ya ha cargado (sin parpadeo)
  new MutationObserver(() => {
    if (oscuro() === oscuroAhora) return; oscuroAhora = oscuro();
    const vieja = teselas; teselas = capa();
    let quitada = false; const quitar = () => { if (!quitada) { quitada = true; mapa.removeLayer(vieja); } };
    teselas.getLayers()[0].once('load', quitar); setTimeout(quitar, 2500);
    teselas.addTo(mapa);
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  if (op.botonesZoom) mapa.zoomControl.setPosition('topright');
  // La rueda siempre mueve la página, también encima del mapa. Para acercar: los botones, Ctrl + rueda o el mapa en grande.
  // Con el dedo, un mapa pequeño dentro de una página tampoco la frena: se mueve al abrirlo en grande.
  caja.addEventListener('wheel', e => { mapa.scrollWheelZoom[grande() || e.ctrlKey || e.metaKey ? 'enable' : 'disable'](); }, { capture: true, passive: true });
  // (El del buscador en el móvil ya ocupa la pantalla —op.ampliar dice que no— y se mueve siempre.)
  const arrastre = () => { const fijo = !grande() && !op.botonesZoom && matchMedia('(pointer:coarse)').matches && (!op.ampliar || op.ampliar()); mapa.dragging[fijo ? 'disable' : 'enable'](); };

  // Ciudad que se ve: la que se pide, o la de la familia (U.miCiudad), o Madrid. El plano encuadra sus zonas
  // (las que están a menos de 15 km del centro: los municipios lejanos, como Alcalá, no alejan el plano).
  // Con ciudad '' (toda España), el plano encuadra a todos los profes y no enseña barrios.
  let ciudadAct = op.ciudad === '' || (op.ciudad && D.ciudad(op.ciudad)) ? op.ciudad : window.U && U.miCiudad ? U.miCiudad() : 'madrid';
  const limitesDe = cid => {
    if (cid === '') { const ps = (op.profes || D.PROFES).filter(p => p.zona).map(p => D.zona(p.zona)); return (ps.length > 1 ? L.latLngBounds(ps.map(z => [z.lat, z.lng])) : L.latLngBounds([[36, -9.3], [43.8, 3.3]])).pad(.05); }
    const c = D.ciudad(cid) || D.ciudad('madrid');
    const zs = D.zonasDe(c.id).filter(z => D.kmEntre(c, z) < 15);
    return (zs.length > 1 ? L.latLngBounds(zs.map(z => [z.lat, z.lng])) : L.latLng(c.lat, c.lng).toBounds(4000)).pad(.05);
  };
  let limites = limitesDe(ciudadAct);
  // Un plano oculto (por ejemplo, el del buscador en el móvil hasta pulsar «Ver plano») no tiene tamaño:
  // Leaflet no puede calcular el zoom, así que se deja pendiente para cuando se vea.
  const oculto = () => !lienzo.offsetWidth || !lienzo.offsetHeight;
  let pendiente = null;
  if (oculto()) { mapa.setView(limites.getCenter(), 11); pendiente = [null, 0, true]; }
  else mapa.fitBounds(limites, { padding: [20, 20] });

  // --- Barrios que se pueden pulsar ---
  // Solo los de la ciudad que se ve; el círculo, como mucho de 1,3 km y sin pisar mucho a la zona de al lado
  let zonasEl = {};
  function pintarZonas() {
    Object.values(zonasEl).forEach(c => mapa.removeLayer(c)); zonasEl = {};
    if (!op.elegirZona) return;
    const zs = D.zonasDe(ciudadAct);
    zs.forEach(z => {
      const vecina = Math.min(...zs.filter(o => o !== z).map(o => D.kmEntre(z, o)), 3);
      const c = L.circle([z.lat, z.lng], { radius: Math.max(450, Math.min(1300, vecina * 1000 * .55)), className: 'zona-area', weight: 1.5 }).addTo(mapa);
      c.bindTooltip(z.nombre, { direction: 'top', className: 'mapa-etq' });
      c.on('click', e => { L.DomEvent.stopPropagation(e); op.onZona && op.onZona(z.id); });
      zonasEl[z.id] = c;
    });
  }
  pintarZonas();
  let radio = null;

  // --- Profes ---
  const profes = op.profes || D.PROFES;
  const marcas = {};
  const cuenta = {};
  let orden = 0;
  profes.filter(p => p.zona).forEach(p => {
    const z = D.zona(p.zona);
    const i = cuenta[p.zona] = (cuenta[p.zona] || 0) + 1;
    const ang = i * 2.3, d = i === 1 ? 0 : .0045 + (i % 2) * .002;
    const pos = [z.lat + Math.sin(ang) * d, z.lng + Math.cos(ang) * d * 1.3];
    const color = D.asig(p.asig[0]).c;
    const ini = p.nombre.split(' ').map(s => s[0]).join('').slice(0, 2);
    // --i: las chinchetas caen una detrás de otra al abrir el plano
    const icono = L.divIcon({ className: 'pin', iconSize: null,
      html: `<span class="pin-cuerpo" style="--i:${Math.min(orden++, 30)}"><i style="background:${color}">${ini}</i>${p.precio} €</span>` });
    const m = L.marker(pos, { icon: icono, riseOnHover: true, keyboard: true, title: `${p.nombre}, ${p.precio} € la hora` }).addTo(mapa);
    const ficha = `<div class="mapa-pop"><b>${p.nombre}</b><span>${p.asig.map(a => D.asig(a).nombre).join(' · ')}</span><span>${p.nota ? '★ ' + String(p.nota).replace('.', ',') + ' · ' : ''}${p.clases ? p.clases + ' clases · ' : 'Nuevo · '}${z.nombre}</span><a href="profe.html?id=${p.id}">Ver perfil</a></div>`;
    if (!op.onPin) m.bindPopup(ficha, { closeButton: false, offset: [0, -6] });
    // Con el mapa en grande la lista queda tapada: se enseña la ficha en el propio mapa
    else m.on('click', () => grande() ? L.popup({ closeButton: false, offset: [0, -6] }).setLatLng(pos).setContent(ficha).openOn(mapa) : op.onPin(p.id));
    m.on('mouseover', () => op.onHover && op.onHover(p.id));
    m.on('mouseout', () => op.onHover && op.onHover(null));
    marcas[p.id] = { m, p };
  });

  // Profes solo online
  const online = profes.filter(p => !p.zona);
  let nube = null;
  if (online.length && !op.sinOnline) { nube = document.createElement('div'); nube.className = 'online-nube'; caja.appendChild(nube); }

  // --- API ---
  let visibles = new Set(profes.map(p => p.id));
  function filtrar(fn) {
    visibles = new Set(profes.filter(fn).map(p => p.id));
    Object.values(marcas).forEach(({ m, p }) => { const e = m.getElement(); if (e) e.classList.toggle('apagado', !visibles.has(p.id)); });
    if (nube) {
      const n = online.filter(p => visibles.has(p.id)).length;
      nube.innerHTML = `<b>+ ${n} online</b>${ciudadAct ? ' para toda la ciudad' : ''}`;
      nube.hidden = !n;
    }
    return visibles.size;
  }
  function foco(id) {
    Object.values(marcas).forEach(({ m, p }) => { const e = m.getElement(); if (!e) return; const on = p.id === id; e.classList.toggle('foco', on); m.setZIndexOffset(on ? 1000 : 0); });
  }
  function zona(id, conRadio) {
    Object.entries(zonasEl).forEach(([k, c]) => c.getElement() && c.getElement().classList.toggle('activa', k === id));
    if (radio) { mapa.removeLayer(radio); radio = null; }
    if (conRadio && id) { const z = D.zona(id); radio = L.circle([z.lat, z.lng], { radius: 1500, className: 'zona-radio', weight: 2 }).addTo(mapa); }
  }
  // Cambiar de ciudad: sus zonas y su encuadre (mover: false para no mover el plano todavía)
  function ciudad(cid, mover) {
    if ((cid !== '' && !D.ciudad(cid)) || cid === ciudadAct) return;
    ciudadAct = cid; limites = limitesDe(cid); pintarZonas();
    if (mover) zoom(null, 0, true);
  }
  function zoom(id, factor, sinAnimar) {
    if (oculto()) { pendiente = [id, factor, true]; return; }
    solo = Date.now() + 3000;
    if (!id) return sinAnimar ? mapa.fitBounds(limites, { padding: [20, 20] }) : mapa.flyToBounds(limites, { padding: [20, 20], duration: .8 });
    const z = D.zona(id), nivel = factor && factor > 2.4 ? 14 : 13;
    if (sinAnimar) mapa.setView([z.lat, z.lng], nivel); else mapa.flyTo([z.lat, z.lng], nivel, { duration: .8 });
  }
  // Encuadra a los profes que salen ahora (los de esta ciudad) y, si hay zona elegida, también la zona
  function encuadrar(id, sinAnimar) {
    if (oculto()) { pendiente = [() => encuadrar(id, true)]; return; }
    solo = Date.now() + 3000;
    const pts = Object.values(marcas).filter(({ p }) => visibles.has(p.id) && (!ciudadAct || D.zona(p.zona).ciudad === ciudadAct)).map(({ m }) => m.getLatLng());
    if (id) { const z = D.zona(id); pts.push(L.latLng(z.lat, z.lng)); }
    if (!pts.length) return zoom(null, 0, sinAnimar);
    const o = { paddingTopLeft: [46, 46], paddingBottomRight: [46, 46], maxZoom: 14 };
    if (op.abajo) o.paddingBottomRight = [46, 46 + op.abajo()];
    if (sinAnimar) mapa.fitBounds(L.latLngBounds(pts), { ...o, animate: false }); else mapa.flyToBounds(L.latLngBounds(pts), { ...o, duration: .8 });
  }
  // Mueve el plano lo justo para que se vea a un profe (op.abajo: lo que tapan por abajo las tarjetas del móvil)
  function ver(id) { const x = marcas[id]; if (x && !oculto()) mapa.panInside(x.m.getLatLng(), { paddingTopLeft: [60, 60], paddingBottomRight: [60, 60 + (op.abajo ? op.abajo() : 0)] }); }
  // op.onMover: aviso cuando la persona mueve o acerca el plano (no cuando se mueve solo al filtrar); dentro(): los profes que se ven en él
  let solo = 0;
  if (op.onMover) { mapa.on('dragend', () => op.onMover()); mapa.on('zoomend', () => { if (Date.now() > solo) op.onMover(); }); mapa.on('moveend', () => { if (solo) solo = Date.now() + 60; }); }
  const dentro = () => { const b = mapa.getBounds(); return Object.values(marcas).filter(({ m }) => b.contains(m.getLatLng())).map(({ p }) => p.id); };
  // --- Ver en grande (pantalla completa) ---
  // Al pulsar el mapa (o el botón) se abre ocupando toda la pantalla; se cierra con ✕ o con Esc.
  const boton = document.createElement('button');
  boton.type = 'button'; boton.className = 'mapa-ampliar';
  caja.appendChild(boton);
  L.DomEvent.disableClickPropagation(boton);
  const grande = () => caja.classList.contains('grande');
  let hueco = null, zoomGrande = null;
  const pintarBoton = () => { boton.innerHTML = grande() ? '✕ Cerrar' : '⤢ Ver en grande'; boton.setAttribute('aria-label', grande() ? 'Cerrar el mapa a pantalla completa' : 'Ver el mapa a pantalla completa'); };
  function abrir() {
    if (grande()) return;
    const centro = mapa.getCenter(), nivel = mapa.getZoom();
    // Se saca la caja al final de <body> para que nada de la página la recorte; un hueco guarda su sitio
    hueco = document.createElement('div');
    hueco.style.height = caja.offsetHeight + 'px';
    caja.replaceWith(hueco); document.body.appendChild(caja);
    caja.classList.add('grande'); document.documentElement.classList.add('mapa-abierto');
    arrastre();
    if (!op.botonesZoom) zoomGrande = L.control.zoom({ position: 'topright' }).addTo(mapa);
    pintarBoton(); boton.focus();
    requestAnimationFrame(() => { mapa.invalidateSize(); mapa.setView(centro, nivel, { animate: false }); });
  }
  function cerrar() {
    if (!grande()) return;
    const centro = mapa.getCenter(), nivel = mapa.getZoom();
    mapa.closePopup();
    caja.classList.remove('grande'); document.documentElement.classList.remove('mapa-abierto');
    if (hueco) { hueco.replaceWith(caja); hueco = null; }
    arrastre();
    if (zoomGrande) { zoomGrande.remove(); zoomGrande = null; }
    pintarBoton();
    requestAnimationFrame(() => { mapa.invalidateSize(); mapa.setView(centro, nivel, { animate: false }); });
  }
  boton.onclick = () => grande() ? cerrar() : abrir();
  // op.ampliar: función que dice si al pulsar el plano se abre en grande (el buscador del móvil ya lo enseña entero); op.onFondo: aviso al pulsar el plano
  mapa.on('click', () => { if (op.onFondo) op.onFondo(); if (!grande() && (!op.ampliar || op.ampliar())) abrir(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && grande()) cerrar(); });
  pintarBoton();

  arrastre();
  setTimeout(() => mapa.invalidateSize(), 50);
  new ResizeObserver(() => {
    arrastre();
    mapa.invalidateSize();
    if (pendiente && !oculto()) { const p = pendiente; pendiente = null; typeof p[0] === 'function' ? p[0]() : zoom(...p); }
  }).observe(caja);
  filtrar(() => true);
  return { filtrar, foco, zona, zoom, encuadrar, ver, dentro, ciudad, contar: () => visibles.size, mapa, abrir, cerrar };
};

// La librería del plano (Leaflet, unos 150 KB) se carga solo cuando un plano va a verse en pantalla,
// en vez de en cada visita. Mientras llega, lo que se le pide al plano (filtrar, zona, zoom…) se apunta y se hace después.
// Va en assets/libs (Leaflet 1.9.4, el archivo original): no se pide a ningún servicio de fuera.
const LEAFLET = {
  js: 'assets/libs/leaflet.js',
  css: 'assets/libs/leaflet.css'
};
let cargaLeaflet = null;
const cargarLeaflet = () => cargaLeaflet || (cargaLeaflet = new Promise((ok, mal) => {
  if (window.L && window.L.map) return ok();
  const css = document.createElement('link');
  css.rel = 'stylesheet'; css.href = LEAFLET.css;
  document.head.appendChild(css);
  const js = document.createElement('script');
  js.src = LEAFLET.js;
  js.onload = () => ok(); js.onerror = () => { cargaLeaflet = null; js.remove(); mal(new Error('No se ha podido cargar el plano')); };
  document.head.appendChild(js);
}));

window.crearMapa = function (caja, op = {}) {
  if (window.L && window.L.map) return crearMapaYa(caja, op);
  caja.classList.add('mapa-caja', 'mapa-cargando');
  const cola = [];
  let real = null;
  const plano = { contar: () => real ? real.contar() : 0, dentro: () => real ? real.dentro() : [] };
  ['filtrar', 'foco', 'zona', 'zoom', 'encuadrar', 'ver', 'ciudad', 'abrir', 'cerrar'].forEach(n => { plano[n] = (...a) => real ? real[n](...a) : cola.push([n, a]); });
  const arrancar = () => cargarLeaflet().then(() => {
    caja.classList.remove('mapa-cargando');
    real = crearMapaYa(caja, op); plano.mapa = real.mapa;
    cola.splice(0).forEach(([n, a]) => real[n](...a));
  }).catch(() => {
    caja.classList.remove('mapa-cargando');
    caja.innerHTML = '<div class="mapa-error"><p>No se ha podido cargar el plano.</p><button class="boton sec peq" type="button">Reintentar</button></div>';
    caja.querySelector('button').onclick = () => { caja.innerHTML = ''; caja.classList.add('mapa-cargando'); arrancar(); };
  });
  // Empieza a cargar un poco antes de que el plano entre en pantalla (y no lo hace si está escondido)
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); arrancar(); } }, { rootMargin: '600px 0px' });
    io.observe(caja);
  } else arrancar();
  return plano;
};
