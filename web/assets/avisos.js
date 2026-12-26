/* Avisos en este dispositivo (push): mensajes, solicitudes y cambios de clase, aunque ClasUno esté cerrado.
   - En la app (iPhone y Android), con el plugin PushNotifications; en el navegador o la web instalada, con Web Push (sw.js los enseña).
   - Solo se ofrecen si el servidor dice que están configurados (función «push» de Supabase). Si no, el interruptor no sale.
   - AVISOS_PUSH.estado() → { puede, activo, motivo } · activar() · desactivar() · alDia() (al abrir el panel, renueva la dirección) · ofrecer()
   - Al cerrar sesión, supa.js quita este dispositivo: nadie recibe los avisos de otra cuenta. */
window.AVISOS_PUSH = (() => {
  const C = window.Capacitor, nativa = !!(C && C.isNativePlatform && C.isNativePlatform());
  const plataforma = nativa ? C.getPlatform() : 'web', P = nativa ? C.Plugins.PushNotifications : null;
  const LS = 'avisos-token';
  const leer = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const poner = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} };
  const conCuenta = () => !!(window.SUPA && SUPA.usuario());

  // Qué tiene configurado el servidor (se pregunta una vez por visita)
  let pedido = null;
  const servidor = () => pedido || (pedido = (async () => {
    try {
      const r = await SUPA.funcion('push', { tipo: 'estado' }, AbortSignal.timeout ? AbortSignal.timeout(8000) : undefined);
      if (r.ok) return await r.json();
      if (r.status !== 404) pedido = null; return null;
    } catch (e) { pedido = null; return null; }
  })());
  // Android sin google-services.json dentro no puede registrarse (se cerraría la app): lo dice app-nativa.json, que escribe app/scripts/copiar-web.mjs
  const compilada = async () => { if (plataforma !== 'android') return true; try { return !!(await (await fetch('app-nativa.json')).json()).avisosAndroid; } catch (e) { return false; } };
  const enIPhoneSinInstalar = () => !nativa && /iphone|ipad|ipod/i.test(navigator.userAgent) && !matchMedia('(display-mode: standalone)').matches && !navigator.standalone;

  async function estado() {
    const no = motivo => ({ puede: false, activo: false, motivo });
    if (!conCuenta()) return no('cuenta');
    const s = await servidor(); if (!s || !s.ok) return no('servidor');
    if (nativa) { if (!P || !s[plataforma] || !(await compilada())) return no('servidor'); }
    else {
      if (!s.web) return no('servidor');
      if (enIPhoneSinInstalar()) return no('instalar');
      if (!('serviceWorker' in navigator) || !('PushManager' in window) || !window.Notification) return no('navegador');
    }
    const permiso = nativa ? (await P.checkPermissions()).receive : Notification.permission;
    return { puede: true, activo: !!leer(LS) && permiso === 'granted', motivo: permiso === 'denied' ? 'permiso' : '' };
  }

  const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const deB64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  async function direccion() {
    if (nativa) {
      if (plataforma === 'android') await P.createChannel({ id: 'avisos', name: 'Clases y mensajes', description: 'Mensajes, solicitudes y cambios de tus clases', importance: 4, visibility: 0 }).catch(() => {});
      return new Promise((ok, no) => {
        const oyentes = [], fin = f => x => { clearTimeout(t); oyentes.forEach(o => Promise.resolve(o).then(h => h.remove()).catch(() => {})); f(x); };
        const t = setTimeout(() => fin(no)(new Error('El móvil no ha respondido. Prueba otra vez con conexión.')), 15e3);
        oyentes.push(P.addListener('registration', r => fin(ok)({ token: r.value })), P.addListener('registrationError', e => { console.warn('push', e && e.error); fin(no)(new Error('No se han podido activar los avisos en este móvil')); }));
        P.register().catch(fin(no));
      });
    }
    const s = await servidor(), reg = await Promise.race([navigator.serviceWorker.ready, new Promise((_, no) => setTimeout(() => no(new Error('Recarga la página y prueba otra vez')), 10e3))]);
    let sub = await reg.pushManager.getSubscription();
    if (sub && sub.options && sub.options.applicationServerKey && b64u(sub.options.applicationServerKey) !== s.web) { await sub.unsubscribe(); sub = null; }
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: deB64u(s.web) });
    return { token: sub.endpoint, claves: { p256dh: b64u(sub.getKey('p256dh')), auth: b64u(sub.getKey('auth')) } };
  }
  async function apuntar() {
    const d = await direccion(), antes = leer(LS);
    const { error } = await SUPA.sb.rpc('guardar_dispositivo', { p_plataforma: plataforma, p_token: d.token, p_claves: d.claves || null });
    if (error) throw new Error(error.code === 'PGRST202' ? 'Los avisos todavía no están listos' : /fetch/i.test(error.message) ? 'Sin conexión. Prueba otra vez.' : 'No se han podido activar los avisos');
    if (antes && antes !== d.token) SUPA.sb.rpc('quitar_dispositivo', { p_token: antes }).then(() => {}, () => {});
    poner(LS, d.token); poner('avisos-dia', new Date().toDateString());
  }
  async function activar() {
    const e = await estado(); if (!e.puede) throw new Error('Los avisos no están disponibles aquí');
    const p = nativa ? (await P.requestPermissions()).receive : await Notification.requestPermission();
    if (p !== 'granted') throw new Error(nativa ? 'Activa las notificaciones de ClasUno en los ajustes del móvil' : 'Tu navegador tiene bloqueados los avisos de ClasUno. Actívalos en sus ajustes.');
    await apuntar(); return true;
  }
  const desactivar = () => SUPA.soltarAvisos();
  // La dirección del móvil puede cambiar: se renueva una vez al día, sin molestar
  async function alDia() {
    if (!leer(LS) || !conCuenta() || leer('avisos-dia') === new Date().toDateString()) return;
    try { if ((await estado()).activo) await apuntar(); } catch (e) { console.warn('avisos', e.message); }
  }
  // Se propone una vez, cuando ya hay algo que esperar (una solicitud o una conversación). El permiso del sistema solo sale si se toca «Activar».
  async function ofrecer() {
    if (leer(LS) || leer('avisos-ofrecido') || !conCuenta()) return;
    const e = await estado().catch(() => null); if (!e || !e.puede || e.motivo) return;
    poner('avisos-ofrecido', '1');
    U.tostada('¿Te avisamos aquí cuando te contesten?', { texto: 'Activar', al: () => activar().then(() => U.tostada('Avisos activados. Se quitan en Ajustes.')).catch(x => U.tostada(x.message)) });
  }
  return { estado, activar, desactivar, alDia, ofrecer };
})();
