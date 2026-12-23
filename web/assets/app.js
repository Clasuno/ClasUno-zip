/* ClasUno como app instalable (lo carga comun.js en todas las páginas)
   - Registra el service worker (sw.js): abre rápido y funciona sin conexión.
   - «Instalar la app»: en Android/Chrome/Edge, el aviso del navegador; en iPhone/iPad, cómo añadirla a la pantalla de inicio.
   - Abierta desde el icono: pantalla de arranque, sin pie de web y, con sesión, directa a Mi panel.
   - La barra de estado del móvil sigue el tema claro/oscuro elegido. */
(() => {
  const html = document.documentElement;
  // Dentro de la app nativa (Capacitor, carpeta app/) no hay nada que instalar ni service worker: lo nativo va en nativo.js
  const nativa = !!(window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform());
  if (nativa) {
    const s = document.createElement('script'); s.src = 'assets/nativo.js'; document.body.append(s);
    sessionStorage.setItem('arrancada', '1');
  }
  const enApp = () => nativa || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: minimal-ui)').matches || navigator.standalone === true;
  const ua = navigator.userAgent;
  const esIOS = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const esSafariIOS = esIOS && /safari/i.test(ua) && !/crios|fxios|edgios|opios/i.test(ua);
  const movil = () => matchMedia('(max-width:1080px)').matches;
  const pagina = location.pathname.split('/').pop() || 'index.html';
  const desdeIcono = new URLSearchParams(location.search).has('app');
  const leer = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  if (enApp()) html.classList.add('app-instalada');
  // El inicio de la app sin cuenta (con sesión, index.html ya ha ido a Mi panel desde su cabecera)
  if (html.classList.contains('portada-app')) ['objetos', 'inicio-app'].forEach(n => { const s = document.createElement('script'); s.src = `assets/${n}.js`; s.async = false; document.body.append(s); });

  // Abierta desde el icono con la sesión iniciada: directa a Mi panel
  if (desdeIcono && pagina === 'index.html' && window.U && U.sesion()) { location.replace('panel.html?app=1' + location.hash); return; }

  // ---------- Tirar hacia abajo para actualizar ----------
  // Dentro de la app no hay botón de recargar. Solo desde arriba del todo, con el dedo y sin nada abierto encima.
  if (enApp() && matchMedia('(pointer:coarse)').matches && !['clase.html', 'juegos.html', 'cartel.html'].includes(pagina)) {
    let y0 = null, x0 = 0, tira = null, dy = 0;
    const libre = t => !html.classList.contains('con-hoja') && !html.classList.contains('mapa-abierto') && !document.querySelector('dialog[open]') && !t.closest('.chat-abierto,.chat,.leaflet-container,canvas,input,textarea,select');
    const enScroll = t => { for (let n = t; n && n !== document.body; n = n.parentElement) if (n.scrollTop > 0) return true; return false; };
    document.addEventListener('touchstart', e => { y0 = null; dy = 0; if (scrollY > 0 || e.touches.length > 1 || !libre(e.target) || enScroll(e.target)) return; y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; }, { passive: true });
    document.addEventListener('touchmove', e => {
      if (y0 === null) return;
      dy = e.touches[0].clientY - y0;
      if (dy < 12 || Math.abs(e.touches[0].clientX - x0) > dy || scrollY > 0) { if (tira) tira.style.transform = ''; return; }
      if (!tira) { tira = document.createElement('div'); tira.className = 'tirar'; tira.setAttribute('aria-hidden', 'true'); tira.innerHTML = '<i></i>'; document.body.append(tira); }
      const k = Math.min(1, dy / 110);
      tira.style.transform = `translate(-50%,${Math.round(k * 84)}px)`; tira.firstChild.style.transform = `rotate(${k * 300}deg)`; tira.classList.toggle('listo', k >= 1);
    }, { passive: true });
    document.addEventListener('touchend', () => {
      if (y0 === null || !tira) return; y0 = null;
      if (tira.classList.contains('listo')) { tira.classList.add('gira'); setTimeout(() => location.reload(), 250); }
      else { tira.style.transform = ''; }
    });
  }
  // Quita «?app=1» de la barra para que al compartir no vaya el parámetro
  if (desdeIcono) { const u = new URL(location.href); u.searchParams.delete('app'); history.replaceState(history.state, '', u.pathname + u.search + u.hash); }

  // ---------- Pantalla de arranque (solo al abrir desde el icono) ----------
  if (desdeIcono && enApp() && !sessionStorage.getItem('arrancada')) {
    sessionStorage.setItem('arrancada', '1');
    const a = document.createElement('div');
    a.className = 'arranque-app'; a.setAttribute('aria-hidden', 'true');
    // Mismo fondo que la web (blanco por defecto, negro si se ha elegido el tema oscuro): sin salto de color al quitarla
    a.style.background = 'var(--papel)'; a.style.color = 'var(--tinta)';
    a.innerHTML = `<img src="assets/marca/icono-512.png" alt="" width="96" height="96"><span>ClasUno</span>`;
    document.body.append(a);
    const quitar = () => { a.classList.add('fuera'); setTimeout(() => a.remove(), 700); };
    if (document.readyState === 'complete') setTimeout(quitar, 450); else addEventListener('load', () => setTimeout(quitar, 250), { once: true });
    setTimeout(quitar, 2200); // por si algo tarda
  }

  // ---------- Barra de estado del color del tema elegido ----------
  function colorBarra() {
    const c = getComputedStyle(document.body).backgroundColor;
    document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.setAttribute('content', c));
  }
  colorBarra(); // claro por defecto; si se eligió el negro, la barra del navegador también va en negro
  new MutationObserver(() => requestAnimationFrame(colorBarra)).observe(html, { attributes: true, attributeFilter: ['data-theme'] });

  // ---------- Service worker ----------
  if (!nativa && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }

  // ---------- Sin conexión ----------
  const avisarRed = () => window.U && U.tostada(navigator.onLine ? 'Vuelves a tener conexión' : 'Sin conexión: ves lo último que se guardó');
  addEventListener('offline', avisarRed); addEventListener('online', avisarRed);

  // ---------- Instalar ----------
  let aviso = null; // el evento beforeinstallprompt de Chrome/Edge/Android
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); aviso = e; programarTarjeta(); });
  addEventListener('appinstalled', () => { aviso = null; cerrarTarjeta(); guardar('app-instalada', '1'); window.U && U.tostada('ClasUno ya está en tu pantalla de inicio'); });

  const puedeInstalar = () => !enApp() && (!!aviso || esSafariIOS);

  async function instalar() {
    cerrarTarjeta();
    if (aviso) {
      aviso.prompt();
      const { outcome } = await aviso.userChoice.catch(() => ({}));
      aviso = null;
      if (outcome !== 'accepted') guardar('app-tarjeta-no', String(Date.now()));
      return;
    }
    if (esIOS) return guiaIOS();
  }

  // Icono de «Compartir» de Safari, dibujado igual que el del sistema
  const ICO_COMPARTIR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M7 10H5.5A1.5 1.5 0 0 0 4 11.5v8A1.5 1.5 0 0 0 5.5 21h13a1.5 1.5 0 0 0 1.5-1.5v-8a1.5 1.5 0 0 0-1.5-1.5H17"/></svg>';
  const ICO_SUMAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/></svg>';

  function guiaIOS() {
    const h = document.createElement('div');
    h.className = 'hoja-app guia-ios';
    h.innerHTML = `<div class="hoja-app-fondo" data-cerrar></div>
      <div class="hoja-app-caja" role="dialog" aria-modal="true" aria-label="Añadir ClasUno a la pantalla de inicio">
        <div class="hoja-app-cab"><span class="asa" aria-hidden="true"></span><b>Añádela a tu pantalla de inicio</b><button type="button" class="cerrar-app" data-cerrar aria-label="Cerrar"><svg class="ico-app" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
        <div class="guia-icono"><img src="assets/marca/icono-192.png" alt="" width="64" height="64"><span><b>ClasUno</b><small>Se abre a pantalla completa, como cualquier app</small></span></div>
        <ol class="pasos-ios">
          <li><span class="num">1</span><span>Toca <b>Compartir</b> <i class="ico-ios">${ICO_COMPARTIR}</i> en la barra de Safari${/ipad/i.test(ua) || navigator.maxTouchPoints > 1 && !/iphone/i.test(ua) ? ' (arriba)' : ' (abajo)'}.</span></li>
          <li><span class="num">2</span><span>Baja y elige <b>Añadir a pantalla de inicio</b> <i class="ico-ios">${ICO_SUMAR}</i>.</span></li>
          <li><span class="num">3</span><span>Pulsa <b>Añadir</b>. El icono aparece junto a tus apps.</span></li>
        </ol>
        <button type="button" class="boton ancho" data-cerrar>Entendido</button>
      </div>`;
    document.body.append(h);
    html.classList.add('con-hoja');
    requestAnimationFrame(() => requestAnimationFrame(() => h.classList.add('abierta')));
    const cerrar = () => { h.classList.remove('abierta'); html.classList.remove('con-hoja'); setTimeout(() => h.remove(), 320); };
    h.addEventListener('click', e => { if (e.target.closest('[data-cerrar]')) cerrar(); });
    document.addEventListener('keydown', function k(e) { if (e.key === 'Escape') { cerrar(); document.removeEventListener('keydown', k); } });
    h.querySelector('.cerrar-app').focus();
  }

  // ---------- Tarjeta «ClasUno en tu móvil» ----------
  // Sale en el móvil desde la segunda visita, nunca dentro de la app y no vuelve hasta 14 días después de «Ahora no».
  let tarjeta = null;
  const visitas = (+leer('app-visitas') || 0) + 1; guardar('app-visitas', String(visitas));
  function programarTarjeta() {
    if (tarjeta || !puedeInstalar() || !movil() || leer('app-instalada')) return;
    if (visitas < 2 || Date.now() - (+leer('app-tarjeta-no') || 0) < 14 * 864e5) return;
    if (['entrar.html', 'alta-profe.html'].includes(pagina)) return; // no estorbar mientras se rellena un formulario
    setTimeout(mostrarTarjeta, 2500);
  }
  function mostrarTarjeta() {
    if (tarjeta || !puedeInstalar() || document.documentElement.classList.contains('con-hoja')) return;
    tarjeta = document.createElement('div');
    tarjeta.className = 'tarjeta-instalar'; tarjeta.setAttribute('role', 'dialog'); tarjeta.setAttribute('aria-label', 'Instalar la app');
    const s = window.U && U.sesion();
    const quien = s && s.nombre ? `${esc(s.nombre.split(' ')[0])}, ten` : 'Ten';
    tarjeta.innerHTML = `<img src="assets/marca/icono-192.png" alt="" width="48" height="48">
      <div><b>${quien} ClasUno en tu móvil</b><small>Mensajes, clases y deberes a un toque, también sin conexión.</small></div>
      <div class="acc"><button type="button" class="boton peq" data-instalar>Instalar</button><button type="button" class="ahora-no" data-no>Ahora no</button></div>`;
    document.body.append(tarjeta);
    requestAnimationFrame(() => requestAnimationFrame(() => tarjeta && tarjeta.classList.add('dentro')));
    tarjeta.addEventListener('click', e => {
      if (e.target.closest('[data-instalar]')) instalar();
      else if (e.target.closest('[data-no]')) { guardar('app-tarjeta-no', String(Date.now())); cerrarTarjeta(); }
    });
    // Deslizar hacia abajo la quita (cuenta como «Ahora no»)
    let y0 = null;
    tarjeta.addEventListener('touchstart', e => { y0 = e.touches[0].clientY; }, { passive: true });
    tarjeta.addEventListener('touchmove', e => { if (y0 !== null) tarjeta.style.transform = `translateY(${Math.max(0, e.touches[0].clientY - y0)}px)`; }, { passive: true });
    tarjeta.addEventListener('touchend', e => {
      if (y0 === null) return; const dy = e.changedTouches[0].clientY - y0; y0 = null; tarjeta.style.transform = '';
      if (dy > 50) { guardar('app-tarjeta-no', String(Date.now())); cerrarTarjeta(); }
    });
  }
  function cerrarTarjeta() {
    if (!tarjeta) return; const t = tarjeta; tarjeta = null;
    t.classList.remove('dentro'); setTimeout(() => t.remove(), 400);
  }
  if (esSafariIOS) programarTarjeta(); // Safari no avisa: se ofrece igual

  window.ClasApp = { enApp, puedeInstalar, instalar, mostrarTarjeta, guiaIOS };
})();
