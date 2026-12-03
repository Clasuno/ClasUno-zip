/* Solo dentro de la app nativa (Capacitor, carpeta app/). Lo carga assets/app.js cuando detecta window.Capacitor.
   Usa los plugins nativos sin bundler, a través de Capacitor.Plugins:
   - SplashScreen: la pantalla de arranque nativa se quita con un fundido cuando la página ya está pintada.
   - StatusBar: la barra de arriba (hora, batería) cambia de color con el tema claro/oscuro.
   - Haptics: un toque suave al cambiar de sección en la barra de abajo y en los botones principales.
   - App: el botón «atrás» de Android cierra primero las hojas abiertas y, si no hay más, sale de la app; los enlaces
     https://clasuno.com/… que abren la app (invitaciones a grupos) llevan a su página.
   - Share: compartir con la hoja del sistema (window.ClasNativo.compartir), p. ej. el enlace de un grupo. */
(() => {
  const C = window.Capacitor; if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
  const P = C.Plugins || {}, plataforma = C.getPlatform(), html = document.documentElement;
  html.classList.add('app-nativa', 'app-instalada', 'app-' + plataforma);

  // ---------- Arranque ----------
  const quitarArranque = () => P.SplashScreen && P.SplashScreen.hide({ fadeOutDuration: 300 }).catch(() => {});
  if (document.readyState === 'complete') setTimeout(quitarArranque, 120); else addEventListener('load', () => setTimeout(quitarArranque, 120), { once: true });
  setTimeout(quitarArranque, 2500);

  // ---------- Barra de estado ----------
  function barraEstado() {
    if (!P.StatusBar) return;
    // Los juegos de Uno van a pantalla completa (sin barra de estado); en las demás páginas se vuelve a enseñar
    if (html.classList.contains('jg-inmersivo')) { P.StatusBar.hide().catch(() => {}); return; }
    P.StatusBar.show().catch(() => {});
    const oscuro = getComputedStyle(html).colorScheme === 'dark';
    P.StatusBar.setStyle({ style: oscuro ? 'DARK' : 'LIGHT' }).catch(() => {}); // DARK = letras claras sobre fondo oscuro
    // En Android la web no recibe el hueco de la barra (safe-area), así que la barra va aparte, del color del fondo
    if (plataforma === 'android') {
      P.StatusBar.setOverlaysWebView({ overlay: false }).catch(() => {});
      const m = getComputedStyle(document.body).backgroundColor.match(/\d+/g);
      if (m) P.StatusBar.setBackgroundColor({ color: '#' + m.slice(0, 3).map(n => (+n).toString(16).padStart(2, '0')).join('') }).catch(() => {});
    }
  }
  barraEstado();
  new MutationObserver(barraEstado).observe(html, { attributes: true, attributeFilter: ['data-theme'] });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', barraEstado);

  // ---------- Vibración suave ----------
  document.addEventListener('click', e => {
    if (!P.Haptics) return;
    if (e.target.closest('.item-app, .hoja-app [data-cerrar], .lista-app a, .lista-app button')) P.Haptics.selectionStart?.().then(() => P.Haptics.selectionChanged()).then(() => P.Haptics.selectionEnd()).catch(() => {});
    else if (e.target.closest('.boton, button[type=submit]')) P.Haptics.impact({ style: 'LIGHT' }).catch(() => {});
  }, { capture: true, passive: true });

  // ---------- Botón «atrás» de Android ----------
  if (P.App) {
    P.App.addListener('backButton', ({ canGoBack }) => {
      const hoja = document.querySelector('.hoja-app:not([hidden])');
      if (hoja) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); return; }
      if (canGoBack || history.length > 1) history.back(); else P.App.exitApp();
    });
    // Enlaces de la web que abren la app (Universal Links / App Links): https://clasuno.com/grupos.html?invitacion=…
    P.App.addListener('appUrlOpen', ({ url }) => {
      try { const u = new URL(url); const pag = u.pathname.split('/').pop() || 'index.html'; if (/^[\w-]+\.html$/.test(pag)) location.href = pag + u.search + u.hash; } catch (e) {}
    });
  }

  // ---------- Compartir ----------
  window.ClasNativo = {
    plataforma,
    compartir: ({ titulo, texto, url }) => P.Share ? P.Share.share({ title: titulo, text: texto, url, dialogTitle: titulo }).then(() => true).catch(() => false) : Promise.resolve(false)
  };
  // navigator.share de la web también va a la hoja nativa
  if (P.Share) navigator.share = d => P.Share.share({ title: d.title, text: d.text, url: d.url }).then(() => {});
})();
