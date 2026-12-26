/* Conexión con Supabase (proyecto ClasUno, zlugjjcoatjdvvepilhx, organización Clasuno).
   La clave es la «publishable»: está hecha para ir en el navegador. La seguridad la ponen las reglas (RLS) de la base de datos.
   Si Supabase no responde o todavía no hay profes aprobados, la web sigue con los datos de ejemplo (D.modo = 'ejemplo'). */
// Dirección pública de la web para los enlaces que salen fuera (correos, invitaciones a grupos).
// En el navegador es la de la propia página; dentro de la app nativa (capacitor://localhost, https://localhost) es la web publicada.
window.WEB_PUBLICA = 'https://clasuno.com/';
// Guardar un archivo (QR, calendario, pizarra…). Dentro de la app no hay descargas: se abre la hoja del sistema (nativo.js).
// Devuelve si se ha guardado (en la hoja del sistema se puede cancelar). En las páginas con comun.js es U.descargar.
window.guardarArchivo = async (blob, nombre) => {
  if (window.ClasNativo && ClasNativo.guardar) return ClasNativo.guardar(blob, nombre);
  if (navigator.standalone === true && navigator.canShare) {
    const f = new File([blob], nombre, { type: blob.type });
    if (navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); return true; } catch (e) { if (e && e.name === 'AbortError') return false; } }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return true;
};
// Maqueta: los datos de ejemplo (profes, panel de Marta y Laura…) solo se usan como tales en local o con ?demo=1.
// En la web publicada, si no hay profes de verdad, los de ejemplo se marcan como «ejemplo» y no se puede reservar con ellos.
window.MAQUETA = (() => { try { const q = new URLSearchParams(location.search).get('demo'); if (q === '1') sessionStorage.setItem('demo', '1'); if (q === '0') sessionStorage.removeItem('demo'); // La app del móvil también se sirve desde «localhost» (Capacitor), pero es la de verdad: ahí no hay maqueta
  const nativa = !!(window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform());
  return (!nativa && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) || sessionStorage.getItem('demo') === '1'; } catch (e) { return false; } })();
window.urlWeb = (pagina = '') => {
  const nativa = !!(window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform());
  return (nativa ? WEB_PUBLICA : location.origin + location.pathname.replace(/[^/]*$/, '')) + pagina;
};

// ---------- Lanzamiento ----------
// Antes de APERTURA la web está en «prelanzamiento»: los profes se dan de alta y pasan la videollamada, y las familias crean su cuenta,
// se apuntan a la lista de espera y usan el corrector y el plan; reservar, escribir a profes y entrar en grupos se abre ese día.
// Las familias con cuenta pueden reservar antes que nadie desde ANTICIPADO. Para cambiar la fecha, solo hay que tocar estas dos líneas.
// El equipo prueba la web abierta con ?probar=1 (se quita con ?probar=0) o entrando con una cuenta @clasuno.com.
window.LANZA = (() => {
  const ALTA_PROFES = new Date('2026-12-02T12:00:00+01:00');  // desde aquí los profes pueden crear su perfil
  const APERTURA = new Date('2027-01-06T09:00:00+01:00');     // abre la web a todo el mundo
  const ANTICIPADO = new Date('2027-01-03T09:00:00+01:00');   // las familias con cuenta reservan antes
  const q = new URLSearchParams(location.search);
  try {
    if (q.get('probar') === '1') localStorage.setItem('clasuno-probar', '1');
    if (q.get('probar') === '0') localStorage.removeItem('clasuno-probar');
    // Código de quien invita (?ref=…): se guarda y va con el alta
    const r = q.get('ref'); if (r && /^[\w-]{3,40}$/.test(r)) localStorage.setItem('clasuno-ref', r);
  } catch (e) {}
  const ses = () => { try { return JSON.parse(localStorage.getItem('sesion') || 'null'); } catch (e) { return null; } };
  const probando = () => { try { if (localStorage.getItem('clasuno-probar') === '1') return true; } catch (e) {} const s = ses(); return !!(s && /@clasuno\.com$/i.test(s.email || '')); };
  const abierto = () => Date.now() >= APERTURA || probando();
  // Reservar, escribir a un profe y entrar en grupos: abierto, o acceso anticipado con cuenta de familia
  const puedeReservar = () => abierto() || (Date.now() >= ANTICIPADO && !!ses());
  const dias = () => Math.max(0, Math.ceil((APERTURA - Date.now()) / 864e5));
  const largo = d => d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '');
  const corto = d => d.toLocaleDateString('es-ES', { day: 'numeric', month: 'long' });
  const ref = () => { try { return localStorage.getItem('clasuno-ref'); } catch (e) { return null; } };
  // La hoja «Apúntate» vive en assets/lanzamiento.js (lo carga comun.js); si aún no ha llegado, se espera
  const ui = () => window.LANZA_UI ? Promise.resolve(window.LANZA_UI) : new Promise(ok => addEventListener('lanza-ui', () => ok(window.LANZA_UI), { once: true }));
  const apuntarme = (o = {}) => ui().then(u => u.apuntarme(o));
  const altasAbiertas = () => Date.now() >= ALTA_PROFES || probando();
  // Páginas sin la franja de arriba. La usan comun.js (le guarda el sitio) y lanzamiento.js (la rellena)
  const SIN_FRANJA = ['lanzamiento.html', 'admin.html', 'panel.html', 'alta-profe.html', 'sin-conexion.html', 'vista-app.html', 'confirmar.html'];
  const conFranja = pagina => { try { if (sessionStorage.getItem('franja-fuera')) return false; } catch (e) {} return !abierto() && !SIN_FRANJA.includes(pagina) && !document.body.hasAttribute('data-sin-franja'); };
  const horaAltas = ALTA_PROFES.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  return { APERTURA, ANTICIPADO, ALTA_PROFES, conFranja, abierto, puedeReservar, probando, dias, ref, apuntarme, altasAbiertas,
    altas: `${largo(ALTA_PROFES)} a las ${horaAltas}`, altasCorto: `${corto(ALTA_PROFES)} a las ${horaAltas}`, horaAltas,
    fecha: largo(APERTURA), fechaCorta: corto(APERTURA), anticipado: largo(ANTICIPADO), anticipadoCorto: corto(ANTICIPADO),
    cerrado: `Abrimos las reservas el ${largo(APERTURA)}. Apúntate y te avisamos antes que a nadie.` };
})();

window.SUPA = (() => {
  const URL_SB = 'https://zlugjjcoatjdvvepilhx.supabase.co';
  const KEY = 'sb_publishable_lOPLTjFBizSW4zwLd34L6w_B4GWWTAb';
  const D = window.D;
  D.modo = 'ejemplo';
  if (!window.supabase || !window.supabase.createClient) { D.ejemplo = !window.MAQUETA; D.listo = Promise.resolve(); return null; }
  // Con la red colgada (metro, wifi que no va) una petición podía quedarse esperando sin fin, y el botón en «Enviando…»: a los 20 s se corta
  // y sale el mismo aviso que sin conexión. Las funciones y los archivos, que tardan más, tienen su propio límite.
  const conLimite = (url, op = {}) => {
    const u = String((url && url.url) || url); if (/\/(functions|storage)\/v1\//.test(u)) return fetch(url, op);
    const c = new AbortController(), otra = op.signal; let tarde = false;
    if (otra) { if (otra.aborted) c.abort(); else otra.addEventListener('abort', () => c.abort(), { once: true }); }
    const t = setTimeout(() => { tarde = true; c.abort(); }, 20e3);
    return fetch(url, { ...op, signal: c.signal }).catch(e => { throw tarde ? new TypeError('Failed to fetch (sin respuesta)') : e; }).finally(() => clearTimeout(t));
  };
  const sb = window.supabase.createClient(URL_SB, KEY, { auth: { persistSession: true, autoRefreshToken: true }, global: { fetch: conLimite } });
  // Llamar a una función de Supabase con la sesión puesta; «signal» la corta de verdad (sb.functions.invoke no deja)
  async function funcion(nombre, cuerpo, signal) {
    let token = KEY; try { const { data } = await sb.auth.getSession(); if (data.session) token = data.session.access_token; } catch (e) {}
    return fetch(`${URL_SB}/functions/v1/${nombre}`, { method: 'POST', signal, headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: `Bearer ${token}` }, body: JSON.stringify(cuerpo) });
  }

  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const lista = v => Array.isArray(v) ? v : (typeof v === 'string' && v ? (v.startsWith('[') || v.startsWith('{') ? (() => { try { return JSON.parse(v.replace(/^\{(.*)\}$/, '[$1]')); } catch (e) { return v.replace(/[{}"]/g, '').split(','); } })() : v.split(',')) : []);

  // Nombres de la base de datos ↔ identificadores de la web
  // Zonas: las de Madrid se guardan con su nombre («Chamberí»); las de otras ciudades, con la ciudad («Centro, Valencia»).
  // Primero se busca el nombre exacto; si no, se prueba como antes, solo con las de Madrid («Las Rozas de Madrid» → Las Rozas).
  const NOMBRE_BD = { rozas: 'Las Rozas de Madrid', pozuelo: 'Pozuelo de Alarcón', boadilla: 'Boadilla del Monte' };
  const zonaDeNombre = n => {
    const x = norm(n); if (!x) return null;
    const exacta = D.ZONAS.find(z => norm(z.bd) === x || norm(NOMBRE_BD[z.id]) === x); if (exacta) return exacta.id;
    const z = D.ZONAS.find(z => { if (z.ciudad !== 'madrid') return false; const y = norm(z.nombre); return x === y || x.startsWith(y) || y.startsWith(x); });
    return z ? z.id : null;
  };
  const nombreZonaBD = id => NOMBRE_BD[id] || (D.zona(id) || {}).bd || null;
  // En la cuenta se guarda el identificador de la zona (zona) y, para los avisos por correo, su nombre (zona_bd)
  const conZonaBD = d => d && 'zona' in d ? { ...d, zona_bd: d.zona && D.zona(d.zona) ? nombreZonaBD(d.zona) : null } : d;
  const asigDeNombre = n => (D.ASIG.find(a => norm(a.nombre) === norm(n)) || {}).id;
  const MODO = { presencial: 'presencial', online: 'online', ambas: 'ambas', both: 'ambas', in_person: 'presencial', 'en persona': 'presencial' };

  const textoResponde = m => m == null ? null : m < 60 ? 'menos de una hora' : m < 150 ? 'una o dos horas' : m < 720 ? `unas ${Math.round(m / 60)} horas`
    : m < 1440 ? 'el mismo día' : m < 2880 ? 'un día' : `${Math.round(m / 1440)} días`;
  // Lo que escribe cada profe (nombre, frase, «Sobre ti»…) se pinta en muchas páginas dentro de HTML: se quitan < > " para que nadie pueda
  // colar código, cambiándolos por sus parecidos tipográficos (así no hace falta escapar en cada sitio ni sale «&amp;» por duplicado).
  const limpio = s => String(s == null ? '' : s).replace(/</g, '‹').replace(/>/g, '›').replace(/"/g, '”').replace(/`/g, '´');
  // La foto solo puede venir de nuestro almacén de Supabase
  const fotoSegura = u => typeof u === 'string' && u.startsWith(URL_SB + '/storage/') && !/["'()\\\s]/.test(u) ? u : null;
  function aProfe(t) {
    const asig = lista(t.subjects).map(asigDeNombre).filter(Boolean);
    const precio = Number(t.price) || 0;
    return {
      id: t.id, real: true, nombre: limpio(t.nombre || 'Profe'), avatar: fotoSegura(t.avatar),
      estudios: limpio([t.degree, t.center].filter(Boolean).join(' · ') || 'Estudios comprobados'),
      asig, niveles: lista(t.levels).map(limpio), modo: MODO[norm(t.modality)] || 'ambas', zona: t.zone ? zonaDeNombre(t.zone) : null,
      precio, precioGrupo: Math.round(precio * 0.6), nota: Number(t.nota) || 0, nResenas: Number(t.n_resenas) || 0,
      reparto: Array.isArray(t.reparto) ? t.reparto.map(Number) : null, clases: Number(t.classes) || 0,
      verificado: !!t.verified, certificado: !!t.certificado, grupos: !!t.grupos, completo: !!t.completo,
      // Cómo es su primera clase con una familia nueva (supabase/14-primera-clase.sql; sin él, «prueba»)
      primera: t.primera || 'prueba', primeraPct: Number(t.primera_pct) || 0,
      // Tiempo real de respuesta (mediana de los últimos 90 días); null si aún no hay datos
      respondeMin: t.responde_min == null ? null : Number(t.responde_min), responde: textoResponde(t.responde_min),
      // Mejora media de sus alumnos en los exámenes (notas que apuntan las familias)
      mejora: t.mejora && t.mejora.alumnos ? { media: Number(t.mejora.media), alumnos: Number(t.mejora.alumnos) } : null,
      idiomas: lista(t.languages).length ? lista(t.languages).map(limpio) : ['Español'],
      corta: limpio(t.headline), bio: limpio(t.description),
      // Años dando clase, tal como los puso el profe en su perfil (null si no los puso)
      experiencia: t.experience == null || t.experience === '' ? null : Math.max(0, Math.round(Number(t.experience)) || 0),
      resenas: (Array.isArray(t.resenas) ? t.resenas : []).map(r => ({ autor: limpio(r.autor || 'Familia'), estrellas: Number(r.estrellas) || 0, texto: limpio(r.texto), creada: r.creada })),
      libre: lista(t.availability).filter(x => /^[LMXJVS]\d{2}$/.test(x))
    };
  }

  // Grupo de la base de datos → formato de la web. Los grupos que crea una familia pueden no tener profe todavía.
  function aGrupo(x) {
    if (!x || !x.id) return null;
    const g = { id: x.id, profe: x.profe || null, asig: asigDeNombre(x.asignatura) || 'mat', curso: x.curso, zona: zonaDeNombre(x.zona),
      dia: x.dia, hora: x.hora, cuando: x.cuando || '', plazas: x.plazas, real: true,
      // «ocupadas» son las plazas de los demás: si ya estás dentro, tu plaza se pinta aparte («tú»)
      ocupadas: Math.max(0, (Number(x.ocupadas) || 0) - (x.dentro ? 1 : 0)),
      privado: !!x.privado, mio: !!x.mio, dentro: !!x.dentro, codigo: x.codigo || null };
    // Tu propio grupo no desaparece aunque su profe esté en pausa: sale como «Tu profe»
    if (g.profe && !D.profe(g.profe) && (g.dentro || g.mio)) D.sinFicha(g.profe);
    return g.zona && (!g.profe || D.profe(g.profe)) ? g : null;
  }

  // ---------- Profes aprobados ----------
  const conTiempo = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('Supabase no responde')), ms))]);
  // Profes, grupos y ranking se piden a la vez y se guarda una copia en el dispositivo (v28): si la red tarda más de un segundo (o no hay),
  // se enseña la copia y la red la deja al día para la próxima vez. El panel la usa al instante y se repinta solo (D.fresco).
  const COPIA_PROFES = 'profes-copia', deQuienEs = () => { try { return (JSON.parse(localStorage.getItem('sesion') || 'null') || {}).id || ''; } catch (e) { return ''; } };
  const leerCopia = () => { try { const c = JSON.parse(localStorage.getItem(COPIA_PROFES) || 'null'); return c && c.v === 1 && c.de === deQuienEs() && c.profes && c.profes.length ? c : null; } catch (e) { return null; } };
  function ponerPublicos({ profes, grupos, ranking }) {
    // Las cuentas de prueba del equipo («… Prueba …») solo las ve el equipo (?probar=1 o cuenta @clasuno.com)
    const reales = (profes || []).map(aProfe).filter(p => p.asig.length && (LANZA.probando() || !/\bprueba\b/i.test(p.nombre)));
    if (!reales.length) return;
    D.PROFES.splice(0, D.PROFES.length, ...reales); D.modo = 'real';
    // Si los grupos fallan, ninguno: los de ejemplo no pueden salir mezclados con profes de verdad
    D.GRUPOS.splice(0, D.GRUPOS.length, ...(grupos || []).map(aGrupo).filter(Boolean));
    // Ranking del barrio (si ya está supabase/13-ranking-pizarras.sql)
    (ranking || []).forEach(x => { const p = D.profe(x.id); if (p && p.zona) p.ranking = { puesto: x.puesto, nota: Number(x.nota), n: x.n }; });
  }
  const EN_PANEL = /panel\.html$/.test(location.pathname);

  // Lo recién pedido a la red. Si falla del todo, se rechaza
  D.fresco = (async () => {
    const pedir = n => conTiempo(sb.rpc(n), 5000).catch(e => ({ error: e }));
    const [p, g, rk] = await Promise.all([pedir('profes_publicos'), pedir('grupos_abiertos'), pedir('ranking_barrios')]);
    if (p.error) throw p.error;
    const antes = leerCopia(), datos = { profes: p.data || [], grupos: g.error ? (antes ? antes.grupos : []) : g.data || [], ranking: rk.error ? [] : rk.data || [] };
    try { if (datos.profes.length) localStorage.setItem(COPIA_PROFES, JSON.stringify({ v: 1, t: Date.now(), de: deQuienEs(), ...datos })); else localStorage.removeItem(COPIA_PROFES); } catch (e) {}
    return datos;
  })();
  D.fresco.catch(() => {});
  D.listo = (async () => {
    try {
      const copia = leerCopia(), edad = copia ? Date.now() - copia.t : Infinity;
      const espera = EN_PANEL ? 0 : 1200; // en las demás páginas se prefiere lo recién pedido, si llega enseguida
      const datos = await (edad < 864e5 ? Promise.race([D.fresco, new Promise(si => setTimeout(() => si(null), espera))]) : D.fresco).catch(e => { if (edad < 7 * 864e5) return null; throw e; });
      if (datos) ponerPublicos(datos);
      else {
        ponerPublicos(copia);
        if (EN_PANEL) D.fresco = D.fresco.then(d => { ponerPublicos(d); return d; });
        D.fresco.catch(() => {});
      }
    } catch (e) { D.supaError = e.message || String(e); console.info('Supabase: se usan datos de ejemplo —', D.supaError); }
    document.documentElement.dataset.datos = D.modo;
    // En la web publicada sin profes de verdad (antes de abrir o si Supabase no responde), los de ejemplo se avisan como tales
    D.ejemplo = D.modo === 'ejemplo' && !window.MAQUETA;
  })();

  // ---------- Sesión ----------
  let usuario = null, avatarPedido = null;
  // Tu foto de perfil, para la cabecera
  async function cargarAvatar() {
    if (!usuario) return;
    const id = usuario.id;
    const { data } = await sb.from('profiles').select('avatar_url').eq('id', id).maybeSingle();
    ponerAvatar(id, (data && data.avatar_url) || null);
  }
  function ponerAvatar(id, url) {
    try { const s = JSON.parse(localStorage.getItem('sesion') || 'null'); if (s && s.id === id && s.avatar !== url) { s.avatar = url; localStorage.setItem('sesion', JSON.stringify(s)); } } catch (e) {}
    if (window.U && U.pintarCuenta) U.pintarCuenta();
  }
  // Lo tuyo guardado en este dispositivo para abrir al instante: se borra al salir de la cuenta
  const olvidarCopias = () => { try { ['panel-copia', 'profes-copia'].forEach(k => localStorage.removeItem(k)); sessionStorage.removeItem('avisos'); } catch (e) {} };
  // Al salir de la cuenta a propósito, además, lo que pertenece a esa familia: favoritos, últimos vistos, búsquedas y la reserva a medias (con su dirección)
  // Al salir no queda nada de la cuenta en el móvil: ni borradores de informes, ni nombres de los hijos, ni fotos a medias, ni avisos de clases
  // (las correcciones de deberes, solo si se dice: U.antesDeSalir en comun.js)
  const DE_LA_CUENTA = /^(clasuno-corrige-a$|informe:|plan:|chatVisto:|chatSin:|chatFijos:|chatArch:|porEnviar:|grupoVisto:|borradorProfe$|altaProfeBorrador$|altaFamiliaBorrador$|grupoPendiente$|avisame$)/;
  const limpiarCuenta = () => { olvidarCopias(); if (window.ClasNativo) ClasNativo.recordatorios([]); try { indexedDB.deleteDatabase('clasuno-deberes'); } catch (e) {} try { Object.keys(localStorage).filter(k => DE_LA_CUENTA.test(k)).forEach(k => localStorage.removeItem(k)); } catch (e) {} try { ['sesion', 'favs', 'profes-vistos', 'busquedas', 'huecoPrevio', 'reservaPendiente', 'volverTras'].forEach(k => localStorage.removeItem(k)); sessionStorage.removeItem('favs-de'); sessionStorage.removeItem('busqueda'); } catch (e) {} };
  function sincronizar(session) {
    usuario = session ? session.user : null;
    if (usuario) sinRed = false;
    try {
      if (usuario) {
        const m = usuario.user_metadata || {};
        // La foto está en el perfil (no en la sesión): se conserva la que ya sabíamos y se pide aparte
        const antes = JSON.parse(localStorage.getItem('sesion') || 'null');
        const avatar = antes && antes.id === usuario.id ? antes.avatar || null : null;
        localStorage.setItem('sesion', JSON.stringify({ id: usuario.id, real: true, email: usuario.email,
          nombre: m.first_name || (usuario.email || '').split('@')[0], apellidos: m.last_name || '',
          rol: m.role === 'teacher' ? 'profe' : (m.tipo || 'familia'), hijos: m.hijos || [], kids: !!m.kids, zona: m.zona || '', ciudad: m.ciudad || '', avatar }));
        if (avatarPedido !== usuario.id) { avatarPedido = usuario.id; cargarAvatar(); }
      } else {
        const s = JSON.parse(localStorage.getItem('sesion') || 'null');
        if (s && s.real) { localStorage.removeItem('sesion'); olvidarCopias(); }
      }
    } catch (e) {}
    if (window.U && U.pintarCuenta) { U.pintarCuenta(); return; }
    const b = document.querySelector('.cab .nav .boton-entrar');
    if (b) { b.textContent = usuario ? 'Mi panel' : 'Entrar'; b.href = usuario ? (rolActual() === 'profe' ? 'panel.html?rol=profe' : 'panel.html') : 'entrar.html'; }
  }
  const rolActual = () => usuario && (usuario.user_metadata || {}).role === 'teacher' ? 'profe' : 'familia';
  // Sin cobertura y con la sesión por renovar, Supabase responde «sin sesión» con un error de red: no es que hayas salido,
  // así que no se borra nada y las páginas lo saben (SUPA.sinRed) para decir «sin conexión» en vez de mandarte a entrar.
  let sinRed = false, borradorListo = Promise.resolve(); // confirmar.html espera a que la ficha a medias esté guardada
  const haySesionGuardada = () => { try { const s = JSON.parse(localStorage.getItem('sesion') || 'null'); return !!(s && s.real); } catch (e) { return false; } };
  const sesionLista = Promise.race([sb.auth.getSession(), new Promise(si => setTimeout(() => si({ data: { session: null }, error: { name: 'AuthRetryableFetchError' } }), navigator.onLine === false ? 1500 : 8000))])
    .then(({ data, error }) => {
      if (!data.session && haySesionGuardada() && (navigator.onLine === false || (error && error.name === 'AuthRetryableFetchError'))) { sinRed = true; return null; }
      sincronizar(data.session); return data.session;
    }).catch(() => null);
  sb.auth.onAuthStateChange((ev, session) => {
    if (!session && ev !== 'SIGNED_OUT' && haySesionGuardada() && (sinRed || navigator.onLine === false)) return;
    sincronizar(session);
    if (ev === 'SIGNED_IN') borradorListo = terminarBorradorProfe();
    // Enlace de «He olvidado la contraseña»: se entra con sesión y se pide la nueva en Ajustes
    if (ev === 'PASSWORD_RECOVERY') { try { sessionStorage.setItem('cambiarClave', '1'); } catch (e) {} if (!/panel\.html/.test(location.pathname)) location.href = 'panel.html#ajustes'; }
  });

  const errorBonito = e => {
    const m = (e && (e.message || e.error_description)) || String(e);
    if (/failed to fetch|networkerror|network request failed|load failed|fetch failed/i.test(m)) return 'Sin conexión. Revisa internet y vuelve a intentarlo.';
    if (/already registered|already exists/i.test(m)) return 'Ya existe una cuenta con ese correo. Prueba a entrar.';
    if (/invalid login|invalid credentials/i.test(m)) return 'Correo o contraseña incorrectos.';
    if (/jwt expired|jwt.*invalid|PGRST30[13]/i.test(m)) return 'Tu sesión ha caducado. Recarga la página y vuelve a entrar.';
    if (/permission denied|row-level security/i.test(m)) return 'Tu cuenta no puede hacer esto. Si crees que es un error, escríbenos a gestion@clasuno.com.';
    if (/duplicate key/i.test(m)) return 'Eso ya estaba guardado.';
    if (/not confirmed/i.test(m)) return 'Confirma tu correo antes de entrar: revisa tu bandeja de entrada (y la carpeta de spam).';
    if (/expired|otp_expired|invalid.*(token|otp|code)|token.*(invalid|not found)/i.test(m)) return 'El enlace o el código ha caducado o ya se ha usado. Pide uno nuevo.';
    if (/over_email_send_rate_limit|email rate limit|security purposes.*after/i.test(m)) return 'Acabamos de mandarte un correo: espera un minuto antes de pedir otro.';
    if (/rate limit|too many/i.test(m)) return 'Demasiados intentos. Espera unos minutos.';
    if (/different from the old/i.test(m)) return 'La contraseña nueva tiene que ser distinta de la que tienes.';
    if (/reauthenticat/i.test(m)) return 'Por seguridad, sal y vuelve a entrar en tu cuenta antes de cambiar la contraseña.';
    if (/email.*(invalid|valid)|invalid.*email/i.test(m)) return 'Ese correo no es válido.';
    if (/password/i.test(m)) return 'La contraseña es demasiado débil. Usa al menos 8 caracteres.';
    if (/function .* does not exist|relation .* does not exist|PGRST202|42P01/i.test(m)) return 'Falta ejecutar el SQL «1-conectar-web.sql» en Supabase.';
    return m;
  };

  async function registrar({ email, clave, nombre, apellidos, rol, extra = {} }) {
    const { data, error } = await sb.auth.signUp({ email, password: clave, options: {
      data: { role: rol === 'profe' ? 'teacher' : 'student', first_name: nombre, last_name: apellidos, ...(LANZA.ref() ? { ref: LANZA.ref() } : {}), ...conZonaBD(extra) },
      emailRedirectTo: urlWeb(rol === 'profe' ? 'panel.html?rol=profe' : 'panel.html')
    } });
    if (error) throw new Error(errorBonito(error));
    // Con «Confirm email» activado, Supabase no avisa de que el correo ya tenía cuenta: lo dice dejando «identities» vacío
    if (!data.session && data.user && Array.isArray(data.user.identities) && !data.user.identities.length) throw new Error('Ya existe una cuenta con ese correo. Prueba a entrar.');
    return data; // data.session es null si hay que confirmar el correo
  }
  async function entrar(email, clave) {
    const { data, error } = await sb.auth.signInWithPassword({ email, password: clave });
    if (error) throw new Error(errorBonito(error));
    return data;
  }
  // Quita este dispositivo de los avisos (assets/avisos.js); con «todos», los de toda la cuenta. También se da de baja en el propio móvil:
  // así, aunque no haya conexión, no siguen llegando los de una cuenta que ya no está abierta aquí.
  async function soltarAvisos(todos) {
    let token = null; try { token = localStorage.getItem('avisos-token'); localStorage.removeItem('avisos-token'); localStorage.removeItem('avisos-dia'); } catch (e) {}
    if (!token && !todos) return;
    const plazo = p => Promise.race([Promise.resolve(p).catch(() => {}), new Promise(ok => setTimeout(ok, 4000))]);
    await plazo(sb.rpc('quitar_dispositivo', { p_token: todos ? null : token }).then(() => {}, () => {}));
    if (!token) return;
    const push = window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform() && Capacitor.Plugins.PushNotifications;
    if (push) await plazo(push.unregister());
    else if (navigator.serviceWorker) await plazo(navigator.serviceWorker.getRegistration().then(r => r && r.pushManager && r.pushManager.getSubscription()).then(s => s && s.unsubscribe()));
  }
  // Solo en este dispositivo (en todos: salirDeTodo). Sin conexión también sale: se borra la sesión guardada aquí.
  async function salir() {
    await soltarAvisos();
    let e1 = null; try { e1 = (await sb.auth.signOut({ scope: 'local' })).error; } catch (e) { e1 = e; }
    try { if (e1) localStorage.removeItem(sb.auth.storageKey || 'sb-zlugjjcoatjdvvepilhx-auth-token'); } catch (e) {}
    limpiarCuenta();
  }
  // Borrar la cuenta propia (supabase/27). Devuelve 'borrada' o, si aún no está ese SQL, 'pedida' (la petición le llega al equipo)
  async function borrarCuenta() {
    const id = usuario.id, correo = usuario.email;
    const { error } = await sb.rpc('borrar_mi_cuenta', { confirmar: 'COMPROBAR' });
    if (error && error.code === 'PGRST202') { await soporte(correo, `Solicitud de borrado de cuenta (${rolActual()}) · id ${id}`); return 'pedida'; }
    if (error && !/Escribe BORRAR/.test(error.message)) throw new Error(errorBonito(error)); // clases por delante, cuenta del equipo, sin conexión…
    await borrarFotos(); await borrarAdjuntos();
    const r = await sb.rpc('borrar_mi_cuenta', { confirmar: 'BORRAR' });
    if (r.error) throw new Error(errorBonito(r.error));
    await salir();
    try { Object.keys(localStorage).filter(k => k !== 'tema').forEach(k => localStorage.removeItem(k)); } catch (e) {}
    return 'borrada';
  }
  async function recuperar(email) {
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: urlWeb('entrar.html') });
    if (error) throw new Error(errorBonito(error));
  }

  // ---------- Perfil del profe ----------
  // Las fotos de perfil que ha ido subiendo (solo al borrar la cuenta)
  async function borrarFotos() {
    try {
      const { data } = await sb.storage.from('avatars').list(usuario.id, { limit: 100 });
      const viejas = (data || []).map(f => `${usuario.id}/${f.name}`);
      if (viejas.length) await sb.storage.from('avatars').remove(viejas);
    } catch (e) {}
  }
  async function subirFoto(dataUrl) {
    const blob = await (await fetch(dataUrl)).blob();
    const ext = blob.type === 'image/png' ? 'png' : blob.type === 'image/webp' ? 'webp' : 'jpg';
    const ruta = `${usuario.id}/foto-${Date.now()}.${ext}`;
    const { error } = await sb.storage.from('avatars').upload(ruta, blob, { contentType: blob.type, upsert: true });
    if (error) throw new Error('No se ha podido subir la foto: ' + error.message);
    const url = sb.storage.from('avatars').getPublicUrl(ruta).data.publicUrl;
    const r = await sb.from('profiles').update({ avatar_url: url }).eq('id', usuario.id);
    if (r.error) throw new Error(errorBonito(r.error));
    ponerAvatar(usuario.id, url); // la cabecera enseña ya la foto nueva
    return url;
  }
  async function guardarPerfilProfe(b) {
    if (!usuario) throw new Error('Hace falta iniciar sesión');
    if (b.foto) await subirFoto(b.foto);
    const datos = {
      degree: b.titulacion, center: b.centro || null, headline: b.corta, description: b.bio,
      modality: b.modo, zone: b.modo === 'online' ? null : nombreZonaBD(b.zona), price_per_hour: b.precio,
      availability: b.libre, languages: b.idiomas && b.idiomas.length ? b.idiomas : ['Español'], acepta_grupos: !!b.grupos,
      experience_years: b.experiencia === '' || b.experiencia == null ? null : Math.max(0, Math.min(60, Math.round(+b.experiencia) || 0)),
      ...(b.primera ? { primera_clase: b.primera, primera_descuento: b.primera === 'descuento' ? +b.primeraPct || 0 : 0 } : {})
    };
    const { error } = await sb.rpc('guardar_perfil_profe', { datos, asignaturas: b.asig.map(id => D.asig(id).nombre), niveles: b.niveles });
    if (error) throw new Error(errorBonito(error));
  }
  // Mi perfil de profe (también pendiente o en pausa), en el formato de la web + estado
  async function miPerfilProfe() {
    const { data, error } = await sb.rpc('mi_perfil_profe');
    if (error) throw new Error(errorBonito(error));
    if (!data) return null;
    return Object.assign(aProfe(data), { estado: data.status, nombrePila: data.first_name || '', apellidos: data.last_name || '',
      experiencia: data.experience == null ? '' : data.experience, titulacion: data.degree || '', centro: data.center || '' });
  }
  async function cambiarNombre(nombre, apellidos) {
    const { error } = await sb.from('profiles').update({ first_name: nombre, last_name: apellidos }).eq('id', usuario.id);
    if (error) throw new Error(errorBonito(error));
  }
  // Pausar («paused») o volver a publicar («approved»): la base de datos solo deja hacerlo a un perfil ya aprobado
  async function estadoPerfilProfe(nuevo) {
    const { error } = await sb.from('teacher_profiles').update({ status: nuevo }).eq('user_id', usuario.id);
    if (error) throw new Error(errorBonito(error));
  }
  async function terminarBorradorProfe() {
    let b; try { b = JSON.parse(localStorage.getItem('borradorProfe') || 'null'); } catch (e) {}
    if (!b || !usuario || rolActual() !== 'profe') return;
    // El borrador es de quien lo escribió: en un ordenador compartido no puede acabar en la ficha de otro profe
    if (b.email && b.email.trim().toLowerCase() !== (usuario.email || '').toLowerCase()) return;
    try { await guardarPerfilProfe(b); localStorage.removeItem('borradorProfe'); window.U && U.tostada('Perfil guardado. Te escribimos para la videollamada.'); }
    catch (e) { console.warn(e); }
  }

  // ---------- Favoritos ----------
  async function sincronizarFavs() {
    if (!usuario || D.modo !== 'real') return;
    const { data } = await sb.from('favorites').select('teacher_id').eq('student_id', usuario.id);
    if (!data) return;
    // Los de la cuenta más los que se marcaron en este móvil antes de entrar (que ahora se guardan también en la cuenta)
    let aqui = []; try { aqui = JSON.parse(localStorage.getItem('favs') || '[]'); } catch (e) {}
    const cuenta = data.map(x => x.teacher_id), nuevos = aqui.filter(id => !cuenta.includes(id) && D.profe(id) && D.profe(id).real);
    if (sessionStorage.getItem('favs-de') === usuario.id) nuevos.length = 0; // ya se juntaron: lo que falta es que se quitó en otro dispositivo
    if (nuevos.length) await sb.from('favorites').insert(nuevos.map(teacher_id => ({ student_id: usuario.id, teacher_id })));
    try { localStorage.setItem('favs', JSON.stringify([...cuenta, ...nuevos])); sessionStorage.setItem('favs-de', usuario.id); } catch (e) {}
    document.dispatchEvent(new CustomEvent('favs'));
  }
  Promise.all([sesionLista, D.listo]).then(() => rolActual() !== 'profe' && sincronizarFavs()).catch(() => {});
  async function fav(teacherId, on) {
    if (!usuario || !D.profe(teacherId) || !D.profe(teacherId).real) return;
    const { error } = on ? await sb.from('favorites').insert({ student_id: usuario.id, teacher_id: teacherId })
      : await sb.from('favorites').delete().eq('student_id', usuario.id).eq('teacher_id', teacherId);
    if (error && error.code !== '23505') throw new Error(errorBonito(error)); // 23505: ya estaba guardado
  }

  // ---------- Clases, informes y grupos ----------
  async function pedirClase({ teacherId, tipo, empieza, minutos, alumno, modalidad, lugar, asignatura, cuponId }) {
    const fila = { teacher_id: teacherId, familia_id: usuario.id, tipo, empieza, minutos, alumno };
    if (asignatura) fila.asignatura = String(asignatura).slice(0, 60); // de qué asignatura es esta clase (supabase/24-asignatura-de-cada-clase.sql)
    if (modalidad) fila.modalidad = modalidad;
    if (lugar) fila.lugar = String(lugar).slice(0, 200); // dónde sería la clase (supabase/21-donde-es-la-clase.sql)
    if (cuponId) fila.cupon_id = cuponId; // la base de datos comprueba el cupón y apunta el descuento (supabase/12-invitaciones-cupones.sql)
    let { data, error } = await sb.from('clases').insert(fila).select().single();
    // Sin el SQL 21 o el 24 todavía no existen las columnas «lugar» o «asignatura»: se pide igual sin ellas
    // (el sitio y la asignatura van de todas formas en el mensaje del chat)
    for (let i = 0; i < 2 && error; i++) {
      const falta = ['lugar', 'asignatura'].find(k => fila[k] && new RegExp(k, 'i').test(error.message || ''));
      if (!falta) break;
      delete fila[falta]; ({ data, error } = await sb.from('clases').insert(fila).select().single());
    }
    if (error) throw new Error(errorBonito(error));
    return data;
  }
  // Un fallo de red no es «no tienes nada»: se avisa a quien lo pide
  const filas = async q => { const { data, error } = await q; if (error) throw new Error(errorBonito(error)); return data || []; };
  const misClases = () => filas(sb.from('clases').select('*').order('empieza'));
  // Nombre y foto de los profes con los que tienes clases o grupo aunque estén en pausa (supabase/26-arreglos-revision.sql; sin él, «Tu profe»)
  async function misProfes() { try { const { data, error } = await sb.rpc('mis_profes'); return error ? [] : (data || []).map(p => ({ id: p.id, nombre: limpio(p.nombre || ''), avatar: fotoSegura(p.avatar) })); } catch (e) { return []; } }
  // Invitar a otras familias y cupones (supabase/12-invitaciones-cupones.sql). Sin ese SQL, listas vacías.
  const codigoInvitar = () => usuario ? String(usuario.id).slice(0, 8) : '';
  const enlaceInvitar = () => WEB_PUBLICA + '?ref=' + codigoInvitar();
  async function misCupones() { try { const { data, error } = await sb.from('cupones').select('*').order('creado', { ascending: false }); return error ? [] : data || []; } catch (e) { return []; } }
  async function misInvitaciones() { try { const { data, error } = await sb.rpc('mis_invitaciones'); return error ? [] : data || []; } catch (e) { return []; } }

  // ---------- Pizarras guardadas de las clases online (supabase/13-ranking-pizarras.sql) ----------
  async function guardarPizarra(claseId, contenido, imagenes, miniatura) {
    const { data, error } = await sb.rpc('guardar_pizarra', { p_clase: claseId, p_contenido: contenido, p_imagenes: imagenes, p_miniatura: miniatura });
    if (error) throw error; return data;
  }
  async function pizarraDe(claseId) { const { data, error } = await sb.from('pizarras').select('contenido, actualizada').eq('clase_id', claseId).maybeSingle(); if (error) throw error; return data; }
  // La última pizarra de otra clase del mismo profe con la misma familia y el mismo alumno, para retomarla
  async function ultimaPizarra(c) {
    const { data, error } = await sb.from('pizarras').select('clase_id, alumno, contenido, n_paginas, actualizada').eq('teacher_id', c.teacher_id).eq('familia_id', c.familia_id).neq('clase_id', c.id).order('actualizada', { ascending: false }).limit(6);
    if (error) return null;
    return (data || []).find(p => (p.alumno || '') === (c.alumno || '')) || null;
  }
  async function misPizarras() { try { const { data, error } = await sb.from('pizarras').select('clase_id, teacher_id, familia_id, alumno, miniatura, n_paginas, actualizada').order('actualizada', { ascending: false }).limit(60); return error ? [] : data || []; } catch (e) { return []; } }
  async function imagenesPizarra(claseId) { const { data, error } = await sb.from('pizarras').select('imagenes').eq('clase_id', claseId).maybeSingle(); if (error) throw error; return (data && data.imagenes) || []; }
  // Solo si la clase sigue como se ve en pantalla: si la otra parte ya la canceló o la contestó, se dice en vez de pisarlo
  const DESDE = { aceptada: ['pedida'], rechazada: ['pedida'], cancelada: ['pedida', 'aceptada'] };
  const cambiarClase = async (id, estado) => {
    const { data, error } = await sb.from('clases').update({ estado }).eq('id', id).in('estado', DESDE[estado] || ['pedida', 'aceptada']).select('id');
    if (error) throw new Error(errorBonito(error));
    if (!data || !data.length) throw new Error('Esa clase ha cambiado mientras tanto. Recarga para ver cómo está ahora.');
  };
  // Cambio propuesto por el profe a una solicitud (supabase/22-cambio-de-clase-propuesto.sql): el profe lo manda y la familia lo acepta o no
  const sinSql22 = e => /proponer_cambio_clase|responder_propuesta_clase|propuesta_/i.test(e.message || '') ? 'Falta preparar la base de datos para los cambios de hora (supabase/22-cambio-de-clase-propuesto.sql)' : errorBonito(e);
  async function proponerCambio(id, { empieza, modalidad, lugar, nota }) { const { error } = await sb.rpc('proponer_cambio_clase', { p_clase: id, p_empieza: empieza, p_modalidad: modalidad || null, p_lugar: lugar || null, p_nota: nota || null }); if (error) throw new Error(sinSql22(error)); }
  async function responderPropuesta(id, acepta) { const { error } = await sb.rpc('responder_propuesta_clase', { p_clase: id, p_acepta: !!acepta }); if (error) throw new Error(sinSql22(error)); }
  const misInformes = () => filas(sb.from('informes').select('*').order('creado', { ascending: false }));
  async function enviarInforme(inf) { const { error } = await sb.from('informes').insert({ ...inf, teacher_id: usuario.id }); if (error) throw new Error(errorBonito(error)); }
  async function unirseGrupo(id, alumno) { const { error } = await sb.from('grupo_miembros').insert({ grupo_id: id, familia_id: usuario.id, alumno }); if (error) throw new Error(errorBonito(error)); }
  // Si sale quien creó el grupo, pasa a otra familia (o se borra si no queda nadie): lo hace la base de datos
  async function salirGrupo(id) { const { error } = await sb.rpc('salir_de_grupo', { gid: id }); if (error) throw new Error(errorBonito(error)); }
  async function proponerGrupo(p) { const { error } = await sb.from('grupo_propuestas').insert(p); if (error) throw new Error(errorBonito(error)); }
  // Crear un grupo como familia (público: sale en el tablón; privado: solo con el enlace de invitación)
  async function crearGrupo(p) {
    const { data, error } = await sb.rpc('crear_grupo', { p_asignatura: p.asignatura, p_curso: p.curso, p_zona: p.zona, p_dia: p.dia,
      p_hora: p.hora, p_plazas: p.plazas, p_privado: !!p.privado, p_alumno: p.alumno || null });
    if (error) throw new Error(errorBonito(error));
    return aGrupo(data);
  }
  // Cuándo le viene bien al grupo («LXJ|tn», supabase/25-grupos-cuando-os-viene-bien.sql). Sin ese SQL, da error y la web lo manda al chat del grupo.
  async function ponerCuandoGrupo(id, cuando) { const { error } = await sb.rpc('poner_cuando_grupo', { gid: id, p_cuando: cuando || '' }); if (error) throw new Error(errorBonito(error)); }
  async function grupoPorCodigo(c) { const { data, error } = await sb.rpc('grupo_por_codigo', { c }); if (error) throw new Error(errorBonito(error)); return aGrupo(data); }
  async function unirseConCodigo(c, alumno) { const { error } = await sb.rpc('unirse_con_codigo', { c, p_alumno: alumno || null }); if (error) throw new Error(errorBonito(error)); }

  // ---------- Reseñas (supabase/7-resenas.sql) ----------
  // Las tuyas, para saber a qué profes ya has valorado: { idProfe: { estrellas, texto } }
  async function misResenas() {
    const { data, error } = await sb.from('resenas').select('teacher_id, estrellas, texto').eq('familia_id', usuario.id);
    if (error) return {};
    return Object.fromEntries(data.map(r => [r.teacher_id, { estrellas: r.estrellas, texto: r.texto || '' }]));
  }
  // Crea o cambia tu reseña de un profe (una por familia y profe)
  async function resenar(teacherId, estrellas, texto) {
    const { error } = await sb.from('resenas').upsert({ teacher_id: teacherId, familia_id: usuario.id, estrellas, texto: texto || null }, { onConflict: 'teacher_id,familia_id' });
    if (error) {
      if (/42P01|PGRST205|does not exist|could not find the table/i.test((error.message || '') + ' ' + (error.code || ''))) throw new Error('Falta ejecutar «7-resenas.sql» en Supabase.');
      throw new Error(errorBonito(error));
    }
  }

  // ---------- Clases hechas, exámenes, notas, estadísticas y «avísame» (supabase/8-clases-hechas-notas.sql) ----------
  const FALTA_8 = 'Falta ejecutar «8-clases-hechas-notas.sql» en Supabase.';
  const error8 = e => new Error(/42P01|42703|PGRST20[25]|does not exist|could not find/i.test(((e && e.message) || '') + ' ' + ((e && e.code) || '')) ? FALTA_8 : errorBonito(e));
  const lista8 = async q => { const { data, error } = await q; return error ? [] : data || []; };
  // Da por hechas las clases que acabaron hace más de 6 horas (por si el cierre automático de Supabase no está activo)
  async function cerrarClases() { try { await sb.rpc('cerrar_clases_pasadas'); } catch (e) {} }
  async function marcarLlegada(id) {
    const { data, error } = await sb.from('clases').update({ llegada: new Date().toISOString() }).eq('id', id).select().single();
    if (error) throw error8(error); return data;
  }
  async function marcarHecha(id) {
    const { data, error } = await sb.from('clases').update({ estado: 'hecha' }).eq('id', id).select().single();
    if (error) throw error8(error); return data;
  }
  const misExamenes = () => lista8(sb.from('examenes').select('*').order('fecha'));
  async function guardarExamen(x) {
    const fila = { alumno: x.alumno || null, asignatura: x.asignatura, fecha: x.fecha, tema: x.tema || null };
    const q = x.id ? sb.from('examenes').update(fila).eq('id', x.id) : sb.from('examenes').insert(fila);
    const { data, error } = await q.select().single(); if (error) throw error8(error); return data;
  }
  async function borrarExamen(id) { const { error } = await sb.from('examenes').delete().eq('id', id); if (error) throw error8(error); }
  // Marcadores propios del calendario: entregas, deberes, otros (supabase/23-marcadores-calendario.sql)
  const FALTA_23 = 'Falta preparar la base de datos para los marcadores del calendario (supabase/23-marcadores-calendario.sql)';
  const error23 = e => new Error(/42P01|42703|PGRST20[25]|does not exist|could not find/i.test(((e && e.message) || '') + ' ' + ((e && e.code) || '')) ? FALTA_23 : errorBonito(e));
  const misMarcadores = () => lista8(sb.from('marcadores').select('*').order('fecha'));
  async function guardarMarcador(x) {
    const fila = { tipo: x.tipo, titulo: x.titulo, fecha: x.fecha, hora: x.hora || null, alumno: x.alumno || null, asignatura: x.asignatura || null };
    const { data, error } = await sb.from('marcadores').insert(fila).select().single(); if (error) throw error23(error); return data;
  }
  async function marcadorHecho(id, hecho) { const { error } = await sb.from('marcadores').update({ hecho: !!hecho }).eq('id', id); if (error) throw error23(error); }
  async function borrarMarcador(id) { const { error } = await sb.from('marcadores').delete().eq('id', id); if (error) throw error23(error); }
  const misNotas = () => lista8(sb.from('notas').select('*').order('fecha'));
  async function guardarNota(n) {
    const fila = { alumno: n.alumno || null, asignatura: n.asignatura, nota: n.nota, fecha: n.fecha, antes: !!n.antes, examen_id: n.examen_id || null, teacher_id: n.teacher_id || null };
    const { data, error } = await sb.from('notas').insert(fila).select().single(); if (error) throw error8(error); return data;
  }
  async function borrarNota(id) { const { error } = await sb.from('notas').delete().eq('id', id); if (error) throw error8(error); }
  // Una visita a la ficha de un profe (una vez por sesión del navegador)
  async function contarVisita(t) {
    try { const k = 'visto:' + t; if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); } catch (e) {}
    try { await sb.rpc('contar_visita', { t }); } catch (e) {}
  }
  async function misEstadisticas() { const { data, error } = await sb.rpc('mis_estadisticas'); if (error) throw error8(error); return data; }
  async function ponerCompleto(b) { const { data, error } = await sb.rpc('poner_completo', { b }); if (error) throw error8(error); return data || 0; }
  const misAvisos = () => lista8(sb.from('avisame').select('*'));
  async function pedirAviso(t) {
    const { error } = await sb.from('avisame').upsert({ teacher_id: t, familia_id: usuario.id, avisado: null, visto: false, creado: new Date().toISOString() }, { onConflict: 'teacher_id,familia_id' });
    if (error) throw error8(error);
  }
  async function quitarAviso(t) { const { error } = await sb.from('avisame').delete().eq('teacher_id', t).eq('familia_id', usuario.id); if (error) throw error8(error); }
  async function avisoVisto(t) { await sb.from('avisame').update({ visto: true }).eq('teacher_id', t).eq('familia_id', usuario.id); }

  // ---------- Panel de un grupo (grupo.html) ----------
  // Devuelve null si el grupo no existe o no estás dentro
  async function grupoDetalle(id) {
    const { data, error } = await sb.rpc('grupo_detalle', { gid: id });
    if (error) throw new Error(errorBonito(error));
    if (!data) return null;
    const g = aGrupo(data) || { id: data.id, real: true, asig: asigDeNombre(data.asignatura) || 'mat', curso: data.curso, zona: zonaDeNombre(data.zona) || null,
      dia: data.dia, hora: data.hora, cuando: data.cuando || '', plazas: data.plazas, ocupadas: Math.max(0, (Number(data.ocupadas) || 0) - (data.dentro ? 1 : 0)), privado: !!data.privado,
      mio: !!data.mio, dentro: !!data.dentro, profe: null };
    return Object.assign(g, { codigo: data.codigo, creado: data.creado, gestiona: !!data.gestiona, yo: data.yo, profeInfo: data.profe_info || null,
      miembros: data.miembros || [], sesiones: data.sesiones || [] });
  }
  // Los 300 últimos, no los 300 primeros
  const mensajesGrupo = async id => (await filas(sb.from('grupo_mensajes').select('id, autor_id, texto, creado').eq('grupo_id', id).order('creado', { ascending: false }).limit(300))).reverse();
  async function enviarGrupo(id, texto) {
    const { data, error } = await sb.from('grupo_mensajes').insert({ grupo_id: id, autor_id: usuario.id, texto }).select('id, autor_id, texto, creado').single();
    if (error) throw new Error(errorBonito(error));
    return data;
  }
  function escucharGrupo(id, alLlegar) {
    const canal = sb.channel('grupo-' + id).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'grupo_mensajes', filter: `grupo_id=eq.${id}` }, p => alLlegar(p.new)).subscribe();
    return () => sb.removeChannel(canal);
  }
  async function ajustarGrupo(id, a) {
    const { error } = await sb.rpc('ajustar_grupo', { gid: id, p_privado: a.privado ?? null, p_plazas: a.plazas ?? null, p_dia: a.dia ?? null, p_hora: a.hora ?? null });
    if (error) throw new Error(errorBonito(error));
  }
  async function nuevoEnlaceGrupo(id) { const { data, error } = await sb.rpc('nuevo_enlace_grupo', { gid: id }); if (error) throw new Error(errorBonito(error)); return data; }
  async function borrarGrupo(id) { const { error } = await sb.from('grupos').delete().eq('id', id); if (error) throw new Error(errorBonito(error)); }
  async function marcarSesion(id, s) {
    const { data, error } = await sb.from('grupo_sesiones').insert({ grupo_id: id, fecha: s.fecha, hora: s.hora || null, estado: s.estado, nota: s.nota || null }).select().single();
    if (error) throw new Error(errorBonito(error));
    return data;
  }
  async function quitarSesion(sesionId) { const { error } = await sb.from('grupo_sesiones').delete().eq('id', sesionId); if (error) throw new Error(errorBonito(error)); }

  // ---------- El profe y sus familias ----------
  // Perfil de una familia que le ha pedido clase (null si no tiene relación con ella)
  async function perfilAlumno(fam) { const { data, error } = await sb.rpc('perfil_alumno', { fam }); if (error) throw new Error(errorBonito(error));
    // Lo que escribe la familia también se limpia antes de pintarlo
    if (data) { if (data.nombre) data.nombre = limpio(data.nombre); if (data.inicial) data.inicial = limpio(data.inicial); if (data.zona) data.zona = limpio(data.zona); data.avatar = fotoSegura(data.avatar); if (Array.isArray(data.hijos)) data.hijos = data.hijos.map(h => h && { ...h, nombre: limpio(h.nombre), curso: limpio(h.curso) }); }
    return data; }
  async function abrirChatFamilia(fam) { const { data, error } = await sb.rpc('abrir_chat_familia', { fam }); if (error) throw new Error(errorBonito(error)); return data; }

  // ---------- Chat ----------
  async function conversaciones() {
    return filas(sb.from('conversations').select('id, student_id, teacher_id, created_at').order('created_at', { ascending: false }));
  }
  async function abrirConversacion(teacherId) {
    let { data } = await sb.from('conversations').select('id').eq('student_id', usuario.id).eq('teacher_id', teacherId).maybeSingle();
    if (data) return data.id;
    const r = await sb.from('conversations').insert({ student_id: usuario.id, teacher_id: teacherId }).select('id').single();
    if (r.error) throw new Error(errorBonito(r.error));
    return r.data.id;
  }
  // ¿Está puesto supabase/30-mensajes.sql? Hasta entonces, solo texto: ni archivos, ni tics, ni «está escribiendo» (no se enseña lo que no funciona)
  let plusP = null;
  const chatPlus = () => plusP || (plusP = sb.from('messages').select('adjunto, entregado_en, clave').limit(1).then(({ error }) => { if (!error) return true; if (error.code !== '42703') plusP = null; return false; }));
  const uuid = () => crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));
  const TANDA_MSJ = 200;
  // Los últimos mensajes de una conversación; con «antes» (fecha), los anteriores a ese
  async function mensajes(convId, antes) {
    let q = sb.from('messages').select('id, sender_id, body, created_at' + (await chatPlus() ? ', read_at, entregado_en, clave, adjunto' : '')).eq('conversation_id', convId);
    if (antes) q = q.lt('created_at', antes);
    return (await filas(q.order('created_at', { ascending: false }).limit(TANDA_MSJ))).reverse();
  }
  // Devuelve { id, created_at }. «clave» identifica el mensaje: si se reintenta y ya había llegado, no entra dos veces
  async function enviar(convId, body, { clave, adjunto } = {}) {
    const fila = { conversation_id: convId, sender_id: usuario.id, body }, plus = await chatPlus();
    if (plus && clave) fila.clave = clave;
    if (plus && adjunto) fila.adjunto = adjunto;
    const { data, error } = await sb.from('messages').insert(fila).select('id, created_at').single();
    if (!error) return data;
    if (error.code === '23505' && clave) { const r = await sb.from('messages').select('id, created_at').eq('sender_id', usuario.id).eq('clave', clave).maybeSingle(); if (r.data) return r.data; }
    throw new Error(errorBonito(error));
  }
  // Sin el SQL 30 no hay «clave»: antes de reintentar se mira si el mensaje llegó aunque se cortara la respuesta
  async function yaEnviado(convId, body, desde, conocidos) {
    const { data } = await sb.from('messages').select('id, created_at').eq('conversation_id', convId).eq('sender_id', usuario.id).eq('body', body).gte('created_at', new Date(new Date(desde) - 60e3).toISOString()).order('created_at', { ascending: false }).limit(10);
    return (data || []).find(m => !conocidos.has(m.id)) || null;
  }
  const chatLeido = async convId => { if (await chatPlus()) await sb.rpc('chat_leido', { conv: convId }); };
  const chatEntregado = async () => { if (await chatPlus()) await sb.rpc('chat_entregado'); };
  // Fotos y documentos: almacén privado «chat», en conversación/quien-lo-manda/archivo. Con XMLHttpRequest, que es lo que dice cuánto lleva subido
  async function subirAdjunto(convId, blob, ext, alAvanzar) {
    const { data } = await sb.auth.getSession(); if (!data.session) throw new Error('Entra en tu cuenta para mandar archivos');
    const ruta = `${convId}/${usuario.id}/${uuid()}.${ext}`;
    await new Promise((si, no) => {
      const x = new XMLHttpRequest(); x.open('POST', `${URL_SB}/storage/v1/object/chat/${ruta}`); x.timeout = 120e3;
      x.setRequestHeader('apikey', KEY); x.setRequestHeader('Authorization', 'Bearer ' + data.session.access_token); x.setRequestHeader('Content-Type', blob.type);
      x.upload.onprogress = e => { if (e.lengthComputable && alAvanzar) alAvanzar(e.loaded / e.total); };
      x.onload = () => x.status < 300 ? si() : no(new Error(x.status === 413 ? 'El archivo pesa demasiado (máximo 10 MB)' : 'No se ha podido subir el archivo'));
      x.onerror = x.ontimeout = () => no(new Error('Sin conexión: no se ha podido subir el archivo'));
      x.send(blob);
    });
    return ruta;
  }
  // Enlace que caduca en una hora (el almacén es privado); se guarda mientras vale para no pedirlo en cada repintado
  const firmas = new Map();
  function urlAdjunto(ruta) {
    const f = firmas.get(ruta); if (f && f.hasta > Date.now()) return f.p;
    const p = sb.storage.from('chat').createSignedUrl(ruta, 3600).then(({ data, error }) => { if (error) { firmas.delete(ruta); throw new Error('No se ha podido abrir el archivo'); } return data.signedUrl; });
    firmas.set(ruta, { p, hasta: Date.now() + 50 * 60e3 }); return p;
  }
  async function bajarAdjunto(ruta) { const { data, error } = await sb.storage.from('chat').download(ruta); if (error) throw new Error('No se ha podido descargar el archivo'); return data; }
  // Al borrar la cuenta: los archivos que ha mandado, de cada conversación
  async function borrarAdjuntos() {
    try {
      if (!await chatPlus()) return;
      for (const c of await conversaciones()) {
        const { data } = await sb.storage.from('chat').list(`${c.id}/${usuario.id}`, { limit: 1000 });
        if (data && data.length) await sb.storage.from('chat').remove(data.map(f => `${c.id}/${usuario.id}/${f.name}`));
      }
    } catch (e) {}
  }
  // Todos los mensajes que te llegan, de cualquier conversación (las reglas RLS solo dejan pasar los tuyos). alCambiar: entregado o leído.
  // alConectar(true|false): si se corta el canal y vuelve, el panel se pone al día con lo que llegó mientras tanto
  function escucharMensajes(alLlegar, alCambiar, alConectar) {
    const canal = sb.channel('mis-mensajes').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, p => alLlegar(p.new));
    if (alCambiar) canal.on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'messages' }, p => alCambiar(p.new));
    canal.subscribe(e => { if (alConectar) alConectar(e === 'SUBSCRIBED'); });
    return () => sb.removeChannel(canal);
  }
  // «Está escribiendo» y «En línea» en la conversación abierta: canal privado (SQL 30), no se guarda nada
  function canalChat(convId, { alEscribir, alEstar }) {
    let canal = null, fuera = false, listo = false, ultimo = 0;
    const cerrar = () => { fuera = true; listo = false; if (canal) { const c = canal; canal = null; sb.removeChannel(c); } };
    chatPlus().then(si => {
      if (!si || fuera) return;
      canal = sb.channel('conv:' + convId, { config: { private: true, broadcast: { self: false }, presence: { key: usuario.id } } })
        .on('broadcast', { event: 'escribe' }, p => { if (p.payload && p.payload.de !== usuario.id) alEscribir(!!p.payload.si); })
        .on('presence', { event: 'sync' }, () => { if (canal) alEstar(Object.keys(canal.presenceState()).some(k => k !== usuario.id)); })
        .subscribe(e => { listo = e === 'SUBSCRIBED'; if (listo && canal) canal.track({}); else if (e === 'CHANNEL_ERROR') { alEstar(false); if (!fuera) cerrar(); } });
    });
    return { cerrar, escribe: si => { if (!listo || (si && Date.now() - ultimo < 2500)) return; ultimo = si ? Date.now() : 0; canal.send({ type: 'broadcast', event: 'escribe', payload: { de: usuario.id, si } }); } };
  }

  // ---------- Ajustes de la cuenta ----------
  // Guarda datos de la cuenta (nombre, hijos, barrio, avisos…) en la cuenta de Supabase; el nombre también en el perfil público
  async function guardarAjustes(datos) {
    const { error } = await sb.auth.updateUser({ data: conZonaBD(datos) });
    if (error) throw new Error(errorBonito(error));
    if ('first_name' in datos || 'last_name' in datos) await cambiarNombre(datos.first_name || '', datos.last_name || '');
  }
  const datosCuenta = () => (usuario && usuario.user_metadata) || {};
  const correo = () => (usuario && usuario.email) || '';
  async function cambiarCorreo(nuevo) {
    const { error } = await sb.auth.updateUser({ email: nuevo }, { emailRedirectTo: urlWeb('panel.html#ajustes') });
    if (error) throw new Error(errorBonito(error));
  }
  async function cambiarClave(nueva) { const { error } = await sb.auth.updateUser({ password: nueva }); if (error) throw new Error(errorBonito(error)); }
  async function salirDeTodo() { await soltarAvisos(true); await sb.auth.signOut({ scope: 'global' }); limpiarCuenta(); }
  // Todo lo que la web guarda de ti, para descargarlo (las reglas RLS solo devuelven lo tuyo)
  async function misDatos() {
    const u = (await sb.auth.getUser()).data.user;
    const tabla = async (t, filtro) => { let q = sb.from(t).select('*'); if (filtro) q = q.eq(filtro, u.id); const r = await q; return r.error ? [] : r.data; };
    return {
      exportado: new Date().toISOString(),
      cuenta: { id: u.id, correo: u.email, creada: u.created_at, datos: u.user_metadata },
      perfil: (await sb.from('profiles').select('*').eq('id', u.id).maybeSingle()).data,
      perfil_profe: rolActual() === 'profe' ? (await sb.rpc('mi_perfil_profe')).data : null,
      clases: await tabla('clases'), informes: await tabla('informes'), favoritos: await tabla('favorites'),
      conversaciones: await tabla('conversations'), mensajes: await tabla('messages'),
      grupos: await tabla('grupo_miembros', 'familia_id'), mensajes_de_grupo: await tabla('grupo_mensajes', 'autor_id')
    };
  }

  // ---------- Soporte ----------
  async function soporte(email, message) { const { error } = await sb.from('support_tickets').insert({ email, message, user_id: usuario ? usuario.id : null }); if (error) throw new Error(errorBonito(error)); }

  // ---------- Enlaces y códigos de los correos de cuenta (confirmar.html) ----------
  async function confirmarEnlace(token_hash, type) { const { data, error } = await sb.auth.verifyOtp({ token_hash, type }); if (error) throw new Error(errorBonito(error)); return data; }
  async function confirmarCodigo(email, token, type = 'signup') { const { data, error } = await sb.auth.verifyOtp({ email, token, type }); if (error) throw new Error(errorBonito(error)); return data; }
  async function reenviarConfirmacion(email) {
    const { error } = await sb.auth.resend({ type: 'signup', email, options: { emailRedirectTo: urlWeb('panel.html') } });
    if (error) throw new Error(errorBonito(error));
  }
  // ---------- Correos (función «correos»: supabase/functions/correos) ----------
  const correos = async body => { const { data, error } = await sb.functions.invoke('correos', { body }); if (error) { let m = error.message; try { const j = await error.context.json(); if (j && j.error) m = j.error; } catch (e) {} throw new Error(m); } return data; };
  const preferenciaNovedades = alta => correos({ tipo: 'novedades', alta }).catch(e => console.warn('novedades', e.message));
  const correosPrueba = correo => correos({ tipo: 'prueba', ...(correo ? { correo } : {}) });
  const correosEstado = () => correos({ tipo: 'estado' });
  const sincronizarListaBrevo = () => correos({ tipo: 'sincronizar_lista' });

  // ---------- Lanzamiento: lista de espera y cifras (supabase/9-lanzamiento.sql) ----------
  async function apuntarme(o) {
    const args = { p_email: o.email, p_nombre: o.nombre || null, p_tipo: o.tipo || 'familia', p_zona: o.zona || null, p_curso: o.curso || null,
      p_asignaturas: o.asignaturas || [], p_profe: o.profe || null, p_origen: o.origen || null, p_ref: LANZA.ref() };
    const { error } = await sb.rpc('apuntarme_lista', args);
    if (!error) return true;
    // Sin el SQL 9 todavía: que no se pierda nadie, va al buzón de soporte
    if (/PGRST202|does not exist|function/i.test(error.message || '')) {
      await soporte(o.email, `[Lista de espera] ${o.tipo || 'familia'} · ${o.nombre || ''} · zona: ${o.zona || '-'} · curso: ${o.curso || '-'} · ${(o.asignaturas || []).join(', ')}${o.profe ? ' · profe: ' + o.profe : ''} · desde ${o.origen || ''}${LANZA.ref() ? ' · ref: ' + LANZA.ref() : ''}`);
      return true;
    }
    throw new Error(errorBonito(error));
  }
  async function cifras() { try { const { data, error } = await conTiempo(sb.rpc('cifras_lanzamiento'), 4000); return error ? null : data; } catch (e) { return null; } }
  // ---------- Medición propia (supabase/17-medir.sql) ----------
  // Solo qué pasó y en qué página, con un dato corto; sin cookies ni nada de quién. No mide al equipo (?probar=1 o cuenta @clasuno.com),
  // a quien tiene activado «No rastrear», ni en localhost (salvo con ?medir=1; la app nativa sí, aunque por dentro también sea localhost).
  // Va con keepalive para que llegue aunque se cambie de página al momento. Si aún falta el SQL 17, se deja de intentar durante un día.
  function medir(evento, dato) {
    // Página preparada por adelantado (comun.js): no cuenta como visita hasta que se abre de verdad
    if (document.prerendering) { document.addEventListener('prerenderingchange', () => medir(evento, dato), { once: true }); return; }
    try {
      if (new URLSearchParams(location.search).get('medir') === '1') sessionStorage.setItem('medir', '1');
      const app = !!(window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform());
      if (!app && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) && sessionStorage.getItem('medir') !== '1') return;
      if (LANZA.probando() || navigator.globalPrivacyControl === true || navigator.doNotTrack === '1') return;
      if (Date.now() - (+localStorage.getItem('clasuno-medir-no') || 0) < 864e5) return;
      const pagina = (location.pathname.split('/').pop() || 'index').replace(/\.html$/, '') || 'index';
      fetch(URL_SB + '/rest/v1/rpc/medir', { method: 'POST', keepalive: true, headers: { apikey: KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ e: evento, p: pagina, d: dato == null || dato === '' ? null : String(dato).slice(0, 80), a: app }) })
        .then(r => { if (r.status === 404) localStorage.setItem('clasuno-medir-no', Date.now()); }, () => {});
    } catch (e) {}
  }
  const adminMedicion = async dias => { const { data, error } = await sb.rpc('admin_medicion', { dias }); if (error) throw new Error(/PGRST202|does not exist/i.test(error.message) ? 'Falta ejecutar «17-medir.sql» en Supabase.' : errorBonito(error)); return data; };

  // Equipo (admin.html)
  async function esAdmin() { await sesionLista; if (!usuario) return false; const { data } = await sb.from('profiles').select('is_admin').eq('id', usuario.id).maybeSingle(); return !!(data && data.is_admin); }
  const rpcAdmin = async (f, a) => { const { data, error } = await sb.rpc(f, a); if (error) throw new Error(/PGRST202|does not exist/i.test(error.message) ? 'Falta ejecutar «9-lanzamiento.sql» en Supabase.' : errorBonito(error)); return data; };
  const adminProfes = () => rpcAdmin('admin_profes');
  const adminLista = () => rpcAdmin('admin_lista_espera');
  const adminEstado = (teacher, nuevo) => rpcAdmin('set_teacher_status', { teacher, nuevo });
  const adminNombre = teacher => rpcAdmin('admin_nombre', { teacher }); // vuelve a poner el «verificado» (supabase/28)
  const adminCertificado = (teacher, visto) => rpcAdmin('admin_certificado', { teacher, visto });
  const adminAvisados = ids => rpcAdmin('admin_avisados', { ids });

  // Antes de abrir, las familias no reservan, ni escriben a profes, ni entran en grupos (ver LANZA arriba)
  const guardia = f => async (...a) => { if (rolActual() !== 'profe' && !LANZA.puedeReservar()) throw new Error(LANZA.cerrado); return f(...a); };
  pedirClase = guardia(pedirClase); unirseGrupo = guardia(unirseGrupo); crearGrupo = guardia(crearGrupo);
  unirseConCodigo = guardia(unirseConCodigo); proponerGrupo = guardia(proponerGrupo); abrirConversacion = guardia(abrirConversacion);

  return { sb, funcion, soltarAvisos, sesionLista, sinRed: () => sinRed, esperarBorrador: () => borradorListo, misProfes, usuario: () => usuario, rol: rolActual, registrar, entrar, salir, borrarCuenta, recuperar, guardarPerfilProfe, miPerfilProfe, cambiarNombre, estadoPerfilProfe, sincronizarFavs, fav,
    pedirClase, misClases, proponerCambio, responderPropuesta, codigoInvitar, enlaceInvitar, misCupones, misInvitaciones, guardarPizarra, pizarraDe, ultimaPizarra, misPizarras, imagenesPizarra, cambiarClase, misInformes, enviarInforme, unirseGrupo, salirGrupo, proponerGrupo, crearGrupo, grupoPorCodigo, unirseConCodigo,
    misMarcadores, guardarMarcador, marcadorHecho, borrarMarcador,
    grupoDetalle, mensajesGrupo, enviarGrupo, escucharGrupo, ajustarGrupo, ponerCuandoGrupo, nuevoEnlaceGrupo, borrarGrupo, marcarSesion, quitarSesion,
    perfilAlumno, abrirChatFamilia, misResenas, resenar, guardarAjustes,
    cerrarClases, marcarLlegada, marcarHecha, misExamenes, guardarExamen, borrarExamen, misNotas, guardarNota, borrarNota,
    contarVisita, misEstadisticas, ponerCompleto, misAvisos, pedirAviso, quitarAviso, avisoVisto, FALTA_8, datosCuenta, correo, cambiarCorreo, cambiarClave, salirDeTodo, misDatos,
    conversaciones, abrirConversacion, mensajes, TANDA_MSJ, uuid, chatPlus, enviar, yaEnviado, chatLeido, chatEntregado, subirAdjunto, urlAdjunto, bajarAdjunto, canalChat, escucharMensajes, soporte, nombreZonaBD, errorBonito,
    confirmarEnlace, confirmarCodigo, reenviarConfirmacion, preferenciaNovedades, correosPrueba, correosEstado, sincronizarListaBrevo,
    apuntarme, cifras, medir, adminMedicion, esAdmin, adminProfes, adminLista, adminEstado, adminNombre, adminCertificado, adminAvisados };
})();
