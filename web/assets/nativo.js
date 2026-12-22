/* Solo dentro de la app nativa (Capacitor, carpeta app/). Lo carga assets/app.js cuando detecta window.Capacitor.
   Usa los plugins nativos sin bundler, a través de Capacitor.Plugins:
   - SplashScreen: la pantalla de arranque nativa se quita con un fundido cuando la página ya está pintada.
   - StatusBar: la barra de arriba (hora, batería) cambia de color con el tema claro/oscuro.
   - Haptics: un toque suave al cambiar de sección en la barra de abajo y en los botones principales.
   - App: el botón «atrás» de Android cierra primero las hojas abiertas y, si no hay más, sale de la app; los enlaces
     https://clasuno.com/… que abren la app (invitaciones a grupos) llevan a su página.
   - Share: compartir con la hoja del sistema (window.ClasNativo.compartir), p. ej. el enlace de un grupo.
   - Filesystem: guardar o mandar un archivo (window.ClasNativo.guardar), porque dentro de la app no hay descargas.
   - LocalNotifications: recordatorio en el móvil antes de cada clase (window.ClasNativo.recordatorios), si se activa en Ajustes. */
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
      // De lo que está más encima a lo de abajo: una ventana, la hoja «Más», la bienvenida, el juego y, al final, la página
      const ventana = [...document.querySelectorAll('dialog[open]')].pop();
      if (ventana) { if (ventana.dispatchEvent(new Event('cancel', { cancelable: true }))) ventana.close(); return; }
      if (document.querySelector('.hoja-app:not([hidden])')) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); return; }
      const bv = document.querySelector('.bienvenida:not(.fuera) .bv-saltar'); if (bv) return bv.click();
      const visible = s => [...document.querySelectorAll(s)].find(n => n.offsetParent !== null);
      const juego = document.body.dataset.jugando ? visible('#jgSalir') : visible('.jg-atras'); if (juego) return juego.click();
      if (canGoBack) history.back(); else P.App.exitApp();
    });
    // Enlaces de la web que abren la app (Universal Links / App Links): https://clasuno.com/grupos.html?invitacion=…
    P.App.addListener('appUrlOpen', ({ url }) => {
      try { const u = new URL(url); const pag = u.pathname.split('/').pop() || 'index.html'; if (/^[\w-]+\.html$/.test(pag)) location.href = pag + u.search + u.hash; } catch (e) {}
    });
  }

  // ---------- Compartir ----------
  const aBase64 = blob => new Promise((si, no) => { const r = new FileReader(); r.onload = () => si(String(r.result).split(',')[1] || ''); r.onerror = () => no(r.error); r.readAsDataURL(blob); });
  const cancelado = e => /cancel/i.test((e && (e.message || e.errorMessage)) || '');
  // Los archivos se escriben en la carpeta temporal de la app y de ahí van a la hoja del sistema (guardar en Archivos, mandar por WhatsApp, imprimir…)
  async function aArchivo(blob, nombre) {
    const r = await P.Filesystem.writeFile({ path: String(nombre || 'archivo').replace(/[^\w.\-áéíóúüñÁÉÍÓÚÜÑ ]+/g, '-'), data: await aBase64(blob), directory: 'CACHE' });
    return r.uri;
  }

  // ---------- Recordatorios de clase en el propio móvil ----------
  // lista: [{ id, cuando: Date, titulo, texto, ir }]. Se borran los de antes y se ponen los de ahora (como mucho 40, lo que deja el iPhone).
  const quiereRecordar = () => { try { return localStorage.getItem('app-recordar') === '1'; } catch (e) { return false; } };
  const numero = t => { let h = 7; for (const c of String(t)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h) % 2000000000 + 1; };
  let ultimaLista = '';
  async function recordatorios(lista) {
    if (!P.LocalNotifications) return;
    const l = quiereRecordar() ? lista.filter(x => x.cuando > new Date()).sort((a, b) => a.cuando - b.cuando).slice(0, 40) : [];
    const firma = JSON.stringify(l.map(x => [x.id, +x.cuando, x.titulo, x.texto])); if (firma === ultimaLista) return; ultimaLista = firma;
    try {
      const antes = await P.LocalNotifications.getPending(); if (antes.notifications.length) await P.LocalNotifications.cancel({ notifications: antes.notifications.map(n => ({ id: n.id })) });
      if (l.length) await P.LocalNotifications.schedule({ notifications: l.map(x => ({ id: numero(x.id), title: x.titulo, body: x.texto, schedule: { at: x.cuando, allowWhileIdle: true }, extra: { ir: x.ir } })) });
    } catch (e) { ultimaLista = ''; console.warn('recordatorios', e); }
  }
  async function activarRecordatorios(si) {
    if (si) { let p = await P.LocalNotifications.checkPermissions(); if (p.display !== 'granted') p = await P.LocalNotifications.requestPermissions(); if (p.display !== 'granted') return false; }
    try { localStorage.setItem('app-recordar', si ? '1' : '0'); } catch (e) {}
    ultimaLista = '-'; return true;
  }
  if (P.LocalNotifications) P.LocalNotifications.addListener('localNotificationActionPerformed', a => { const ir = a.notification && a.notification.extra && a.notification.extra.ir; if (/^[\w-]+\.html([?#].*)?$/.test(ir || '')) location.href = ir; });

  // ---------- Enlaces ----------
  // target="_blank" a una página nuestra: dentro de la app no hay pestañas, se abre aquí mismo
  document.addEventListener('click', e => {
    const a = e.target.closest('a[target="_blank"]'); if (!a || e.defaultPrevented) return;
    const u = new URL(a.href, location.href);
    if (u.origin === location.origin) { e.preventDefault(); location.href = u.href; }
  });

  window.ClasNativo = {
    plataforma,
    guardar: async (blob, nombre) => {
      if (!P.Filesystem || !P.Share) throw new Error('Actualiza la app para poder guardar archivos');
      try { await P.Share.share({ files: [await aArchivo(blob, nombre)], dialogTitle: nombre }); return true; } catch (e) { if (cancelado(e)) return false; throw new Error('No se ha podido guardar el archivo'); }
    },
    conRecordatorios: !!P.LocalNotifications, quiereRecordar, recordatorios, activarRecordatorios,
    compartir: ({ titulo, texto, url }) => P.Share ? P.Share.share({ title: titulo, text: texto, url, dialogTitle: titulo }).then(() => true).catch(() => false) : Promise.resolve(false)
  };
  window.dispatchEvent(new Event('nativo-listo'));
  // navigator.share de la web también va a la hoja nativa
  // (con archivos incluidos; y si se cancela, el mismo «AbortError» que en un navegador, para que la web no crea que ha fallado)
  if (P.Share) {
    navigator.share = async d => {
      const o = { title: d.title, text: d.text, url: d.url };
      if (d.files && d.files.length) { if (!P.Filesystem) throw new Error('Sin archivos'); o.files = await Promise.all([...d.files].map(f => aArchivo(f, f.name))); }
      try { await P.Share.share(o); } catch (e) { throw cancelado(e) ? new DOMException('Cancelado', 'AbortError') : e; }
    };
    navigator.canShare = d => !(d && d.files) || !!P.Filesystem;
  }
})();
