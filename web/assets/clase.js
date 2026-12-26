/* ==========================================================
   ClasUno · sala de clase online (clase.html)
   Videollamada entre el profe y el alumno, con pizarra compartida, chat, mano levantada, reacciones,
   compartir pantalla y cuenta atrás. Sin instalar nada.

   · Cómo se conectan: los dos navegadores se encuentran por un canal de Supabase Realtime («clase-<id>») y desde ahí
     hablan directamente (WebRTC). El vídeo y el sonido van de un dispositivo al otro: no pasan por nuestros servidores
     y no se graban. La pizarra y el chat van por un canal de datos de esa misma conexión; si la conexión directa no se
     consigue, siguen funcionando por el canal de Supabase.
   · Para redes muy cerradas (algunos colegios y empresas) hace falta un servidor TURN: se añade en ICE (abajo).
   · Entrar: clase.html?id=<id de la clase>. Solo el profe y la familia de esa clase (lo garantiza Supabase con RLS),
     y solo si la clase es online.
   · Probar: clase.html?demo=1 crea una sala de prueba con un enlace para invitar a otra persona (no hace falta cuenta).
     En localhost, «&camfalsa=1» usa una cámara de mentira para probar sin cámara.
   ========================================================== */
(() => {
  const $ = s => document.querySelector(s);
  const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const Q = new URLSearchParams(location.search);
  const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  const DEMO = Q.has('demo');
  const rnd = (n = 8) => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('');
  const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }, { urls: 'stun:stun.cloudflare.com:3478' }];
  const iniciales = n => (String(n || '?').trim().split(/\s+/).slice(0, 2).map(p => p[0]).join('') || '?').toUpperCase();
  const mmss = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };

  // ---------- Iconos (trazo, 24×24) ----------
  const P = {
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
    micOff: '<path d="M15 9.5V6a3 3 0 0 0-5.7-1.3M9 9v2a3 3 0 0 0 4.6 2.5M5.5 11a6.5 6.5 0 0 0 10.4 5.2M18.5 11a6.4 6.4 0 0 1-.6 2.7M12 17.5V21M4 4l16 16"/>',
    cam: '<rect x="3" y="6.5" width="12.5" height="11" rx="2.5"/><path d="M15.5 10.5l5-3v9l-5-3z"/>',
    camOff: '<path d="M9 6.5h4a2.5 2.5 0 0 1 2.5 2.5v3.5M15.5 15v.5A2.5 2.5 0 0 1 13 18H5.5A2.5 2.5 0 0 1 3 15.5V9a2.5 2.5 0 0 1 2-2.4M15.5 10.5l5-3v9l-2-1.2M3 3l18 18"/>',
    pantalla: '<rect x="3" y="4" width="18" height="12.5" rx="2"/><path d="M8.5 20.5h7M12 16.5v4M9 10.5l3-3 3 3M12 7.5v6"/>',
    pizarra: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M7 13l3-3.5 2.5 2.5L17 8M8 21l2-4M16 21l-2-4"/>',
    mano: '<path d="M8 12.5V6a1.5 1.5 0 0 1 3 0v5M11 11V4.5a1.5 1.5 0 0 1 3 0V11M14 11V5.5a1.5 1.5 0 0 1 3 0V13c0 4.4-2.6 8-6.5 8-2.6 0-4.1-1.3-5.4-3.5L3.4 14.6a1.5 1.5 0 0 1 2.4-1.8L8 15"/>',
    reac: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0M9 9.5h.01M15 9.5h.01"/>',
    chat: '<path d="M4 6a2.5 2.5 0 0 1 2.5-2.5h11A2.5 2.5 0 0 1 20 6v8a2.5 2.5 0 0 1-2.5 2.5H10l-5 4v-4h0A1 1 0 0 1 4 15.5z"/>',
    mas: '<circle cx="5.5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18.5" cy="12" r="1.3"/>',
    salir: '<path d="M3.5 13.5c4.7-4.7 12.3-4.7 17 0l-2 2.5-3.5-1.5v-2.6a11 11 0 0 0-6 0v2.6L5.5 16z"/>',
    lapiz: '<path d="M4 20l1-4.5L15.5 5a2.1 2.1 0 0 1 3 3L8 18.5z"/><path d="M13.5 7l3 3"/>',
    marcador: '<path d="M9 15l-4 4h5l1.5-1.5M9 15l7.5-9.5a2 2 0 0 1 3 2.6L12 16.5z"/><path d="M4 21h16" opacity=".5"/>',
    goma: '<path d="M8.5 20h11M4.6 14.6l9.2-9.2a2 2 0 0 1 2.8 0l3 3a2 2 0 0 1 0 2.8L12 18.8H8.8z"/><path d="M9 10l6 6"/>',
    texto: '<path d="M5 6.5V5h14v1.5M12 5v14M9 19h6"/>',
    linea: '<path d="M5 19L19 5"/>',
    flecha: '<path d="M5 19L19 5M10 5h9v9"/>',
    rect: '<rect x="4" y="6" width="16" height="12" rx="1.5"/>',
    elipse: '<ellipse cx="12" cy="12" rx="8.5" ry="6.5"/>',
    laser: '<circle cx="12" cy="12" r="3.2"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>',
    imagen: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.7"/><path d="M20.5 15.5l-5-5L6 19"/>',
    ejes: '<path d="M12 3v18M3 12h18M12 3l-2 2.5M12 3l2 2.5M21 12l-2.5-2M21 12l-2.5 2M16 10.5v3M8 10.5v3"/>',
    recta: '<path d="M3 12h18M6 10v4M9.5 10v4M12 9v6M14.5 10v4M18 10v4M3 12l1.5-1.2M21 12l-1.5 1.2"/>',
    simbolos: '<path d="M17 5H7l5 7-5 7h10"/>',
    deshacer: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    rehacer: '<path d="M15 14l5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
    fondo: '<rect x="3.5" y="3.5" width="17" height="17" rx="2"/><path d="M3.5 9.2h17M3.5 14.8h17M9.2 3.5v17M14.8 3.5v17"/>',
    papelera: '<path d="M4 7h16M10 11v6M14 11v6M5.5 7l1 12.5A1.5 1.5 0 0 0 8 21h8a1.5 1.5 0 0 0 1.5-1.5L18.5 7M9 7V4.5h6V7"/>',
    descargar: '<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14"/>',
    candado: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3"/>',
    abierto: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 6.8-1.2"/>',
    ant: '<path d="M14.5 6l-6 6 6 6"/>', sig: '<path d="M9.5 6l6 6-6 6"/>', nueva: '<path d="M12 5v14M5 12h14"/>',
    cerrar: '<path d="M6 6l12 12M18 6L6 18"/>',
    enlace: '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l2.8-2.8a4.5 4.5 0 0 0-6.4-6.4L11.5 6M14 10a4.5 4.5 0 0 0-6.4 0l-2.8 2.8a4.5 4.5 0 0 0 6.4 6.4l1.3-1.3"/>',
    completa: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'
  };
  const ico = (k, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${P[k]}</svg>`;
  document.body.style.setProperty('--ico-mic-off', `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.2' stroke-linecap='round'>${P.micOff}</svg>`)}")`);

  // ---------- Pantallas ----------
  // Cada pantalla empieza arriba: la sala ocupa justo el alto de la pantalla y no se puede desplazar, así que si se entraba con la página bajada (en el móvil, para llegar al botón) se quedaban ocultas la cabecera y las herramientas
  const ver = id => { ['cargando', 'aviso', 'espera', 'sala', 'fin'].forEach(x => { $('#' + x).hidden = x !== id; }); scrollTo(0, 0); };
  function aviso(tit, txt, botones) {
    $('#avisoTit').textContent = tit; $('#avisoTxt').innerHTML = txt;
    $('#avisoBotones').innerHTML = botones || '<a class="boton" href="panel.html">Ir a mi panel</a>';
    ver('aviso');
  }
  function avisito(txt, ms = 3600) {
    const d = document.createElement('div'); d.className = 'sl-aviso'; d.textContent = txt; $('#avisos').appendChild(d);
    setTimeout(() => { d.classList.add('sale'); setTimeout(() => d.remove(), 320); }, ms);
  }
  // Pitidos cortos (entrar, salir, fin de la cuenta atrás)
  let actx = null;
  const audioCtx = () => { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) {} return actx; };
  function pitido(notas) {
    const a = audioCtx(); if (!a) return;
    let t = a.currentTime;
    notas.forEach(([f, d]) => { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = f; o.type = 'sine'; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(a.destination); o.start(t); o.stop(t + d + .05); t += d * .75; });
  }
  const dingEntra = () => pitido([[660, .18], [880, .3]]), dingSale = () => pitido([[740, .18], [520, .3]]);

  // ---------- Quién soy y qué clase es ----------
  const YO = { id: rnd(), usuario: null, nombre: '', rol: 'alumno' };
  let CLASE = { titulo: 'Clase online', sub: '', otro: '', empieza: null, minutos: null }, SALA = null;

  async function preparar() {
    if (!window.RTCPeerConnection || !navigator.mediaDevices) return aviso('Este navegador no sirve para la clase', 'Abre la clase con Chrome, Safari, Edge o Firefox actualizados.');
    if (!window.SUPA || !SUPA.sb) return aviso('Sin conexión', 'No hemos podido conectar con ClasUno. Revisa la conexión a internet y vuelve a cargar la página.', '<button class="boton" onclick="location.reload()">Volver a cargar</button>');
    if (DEMO) {
      SALA = Q.get('sala');
      if (!SALA) { SALA = rnd(10); history.replaceState(null, '', `clase.html?demo=1&sala=${SALA}&rol=profe`); YO.rol = 'profe'; }
      else YO.rol = Q.get('rol') === 'profe' ? 'profe' : 'alumno';
      SALA = 'demo-' + SALA.replace(/[^a-z0-9]/gi, '').slice(0, 20);
      try { YO.usuario = sessionStorage.getItem('clase-yo') || rnd(); sessionStorage.setItem('clase-yo', YO.usuario); } catch (e) { YO.usuario = rnd(); }
      let nom = ''; try { nom = localStorage.getItem('clase-nombre') || ''; } catch (e) {}
      YO.nombre = nom || (YO.rol === 'profe' ? 'Profe' : 'Alumno');
      CLASE = { titulo: 'Sala de prueba', sub: YO.rol === 'profe' ? 'Invita a alguien con el enlace para probarla juntos' : 'Te han invitado a probar la sala de ClasUno', otro: '', empieza: null, minutos: null };
      $('#campoNombre').hidden = false; $('#nombre').value = YO.nombre;
      $('#esperaKicker').textContent = 'Sala de prueba';
      $('#finPanel').href = 'index.html#clases-online'; $('#finPanel').textContent = 'Volver a ClasUno';
      return true;
    }
    const id = Q.get('id');
    if (!id) return aviso('Falta la clase', 'Entra a la clase desde tu panel, con el botón «Entrar a la clase».');
    const ses = await SUPA.sesionLista;
    const sinRed = () => aviso('Sin conexión', 'No hemos podido abrir la clase. Revisa internet y vuelve a intentarlo: tu sitio en la sala sigue ahí.', '<button class="boton" onclick="location.reload()">Volver a intentarlo</button>');
    if (!ses && SUPA.sinRed()) return sinRed();
    if (!ses) return aviso('Entra en tu cuenta', 'Para unirte a la clase, primero entra en tu cuenta de ClasUno con este mismo dispositivo.', `<a class="boton" href="entrar.html?volver=${encodeURIComponent('clase.html?id=' + encodeURIComponent(id))}">Entrar</a><a class="boton sec" href="index.html">Ir al inicio</a>`);
    const { data: c, error } = await SUPA.sb.from('clases').select('*').eq('id', id).maybeSingle();
    if (error && error.code !== '22P02') return sinRed(); // 22P02: el enlace está mal escrito
    if (error || !c) return aviso('No encontramos esta clase', 'Puede que el enlace no sea correcto o que la clase sea de otra cuenta. Entra desde tu panel.');
    if (c.modalidad && c.modalidad !== 'online') return aviso('Esta clase es en persona', 'La sala solo se usa en las clases online. Si queréis hacerla online, habladlo por el chat del panel.');
    if (['cancelada', 'rechazada'].includes(c.estado)) return aviso('Esta clase está cancelada', 'Si queréis recuperarla, pedid otra desde el panel.');
    const u = SUPA.usuario(); let s = {}; try { s = JSON.parse(localStorage.getItem('sesion') || '{}') || {}; } catch (e) {}
    YO.usuario = u.id; YO.rol = u.id === c.teacher_id ? 'profe' : 'alumno';
    YO.nombre = [s.nombre, (s.apellidos || '').split(' ')[0]].filter(Boolean).join(' ') || (u.email || '').split('@')[0];
    try { await D.listo; } catch (e) {}
    const profe = (window.D && D.profe && D.profe(c.teacher_id)) || null;
    const nomProfe = profe ? profe.nombre : 'tu profe', alumno = c.alumno || 'tu alumno';
    const asig = c.asignatura ? c.asignatura : profe && profe.asig && profe.asig[0] && D.asig ? (D.asig(profe.asig[0]) || {}).nombre : '';
    const d = new Date(c.empieza);
    CLASE = { titulo: YO.rol === 'profe' ? `Clase con ${alumno}` : `${asig ? asig + ' con ' : 'Clase con '}${nomProfe}`,
      sub: `${d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })} · ${d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })} · ${c.minutos} min`,
      otro: YO.rol === 'profe' ? alumno : nomProfe, empieza: d, minutos: c.minutos, fila: c };
    SALA = 'clase-' + c.id;
    $('#finPanel').href = YO.rol === 'profe' ? 'panel.html?rol=profe#inicio' : 'panel.html';
    return true;
  }

  // ---------- Cámara y micro ----------
  let camTrack = null, micTrack = null, pantallaTrack = null, camOn = true, micOn = true;
  const FALSA = LOCAL && Q.has('camfalsa');
  function camaraFalsa() {
    const c = document.createElement('canvas'); c.width = 640; c.height = 360; const x = c.getContext('2d'); const t0 = performance.now();
    const pinta = () => { const t = (performance.now() - t0) / 1000; const g = x.createLinearGradient(0, 0, 640, 360); g.addColorStop(0, `hsl(${(t * 30) % 360},60%,30%)`); g.addColorStop(1, '#0B0D0C');
      x.fillStyle = g; x.fillRect(0, 0, 640, 360); x.fillStyle = '#3DD598'; x.beginPath(); x.arc(320 + Math.sin(t) * 160, 180 + Math.cos(t * 1.3) * 80, 40, 0, 7); x.fill();
      x.fillStyle = '#fff'; x.font = '600 30px Figtree, sans-serif'; x.fillText(YO.nombre || 'Prueba', 24, 330); requestAnimationFrame(pinta); };
    pinta(); return c.captureStream(15).getVideoTracks()[0];
  }
  function microFalso() { const a = audioCtx(); if (!a) return null; const d = a.createMediaStreamDestination(); const o = a.createOscillator(), g = a.createGain(); g.gain.value = 0.0005; o.connect(g).connect(d); o.start(); return d.stream.getAudioTracks()[0]; }
  let lente = 'user'; // «user»: la de delante; «environment»: la de detrás (para enseñar el cuaderno)
  // Por qué no hay cámara o micro, dicho para que se pueda arreglar
  function textoMedios(e, que) {
    const n = e && e.name;
    if (n === 'NotAllowedError') return document.documentElement.classList.contains('app-nativa') ? `Falta el permiso para ${que}. Actívalo en los Ajustes del móvil → ClasUno.` : `Falta el permiso para ${que}. Actívalo en el navegador, junto a la dirección de la página.`;
    if (n === 'NotReadableError' || n === 'AbortError') return `Otra aplicación está usando ${que}. Ciérrala y vuelve a probar.`;
    return `No encontramos ${que}. Comprueba que está conectado.`;
  }
  // Si el aparato se desconecta a mitad de clase (unos auriculares, una cámara), se pide el que haya; y si no hay, se dice
  function vigilar(t, tipo) {
    if (!t) return;
    t.onended = async () => {
      if (t !== (tipo === 'mic' ? micTrack : camTrack)) return;
      if (tipo === 'mic') micTrack = null; else camTrack = null;
      if ($('#sala').hidden && $('#espera').hidden) return;
      const e = await pedirMedios({ video: tipo === 'cam', audio: tipo === 'mic' });
      ponerPistas(); pintarMedios(); enviar({ op: 'medios', ...estadoMedios() });
      if (e) avisito(tipo === 'mic' ? 'Se ha desconectado el micrófono: no te oyen.' : 'Se ha desconectado la cámara: no te ven.');
    };
  }
  async function pedirMedios({ video = true, audio = true } = {}) {
    if (FALSA) { if (video && !camTrack) camTrack = camaraFalsa(); if (audio && !micTrack) micTrack = microFalso(); return; }
    const camId = $('#selCam').value, micId = $('#selMic').value;
    const v = video ? { width: { ideal: 1280 }, height: { ideal: 720 }, ...(camId ? { deviceId: { exact: camId } } : { facingMode: lente }) } : false;
    // La cámara de antes se suelta primero: muchos móviles no pueden tener abiertas dos a la vez
    if (video && camTrack) { camTrack.stop(); camTrack = null; }
    if (audio && micTrack) { micTrack.stop(); micTrack = null; }
    const a = audio ? { echoCancellation: true, noiseSuppression: true, autoGainControl: true, ...(micId ? { deviceId: { exact: micId } } : {}) } : false;
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: v, audio: a });
      if (video) { if (camTrack) camTrack.stop(); camTrack = s.getVideoTracks()[0] || null; vigilar(camTrack, 'cam'); }
      if (audio) { if (micTrack) micTrack.stop(); micTrack = s.getAudioTracks()[0] || null; if (micTrack) micTrack.enabled = micOn; vigilar(micTrack, 'mic'); }
      return null;
    } catch (e) {
      // El aparato elegido ya no está (se ha desenchufado): el que haya
      if ((e.name === 'OverconstrainedError' || e.name === 'NotFoundError') && ((video && camId) || (audio && micId))) { if (video) $('#selCam').value = ''; if (audio) $('#selMic').value = ''; return pedirMedios({ video, audio }); }
      if (video && audio) {
        // Sin cámara o sin micro: se prueba con lo que haya
        const r1 = await pedirMedios({ video: false, audio: true }), r2 = await pedirMedios({ video: true, audio: false });
        return r1 && r2 ? e : null;
      }
      return e;
    }
  }
  async function listarDispositivos() {
    try {
      const ds = await navigator.mediaDevices.enumerateDevices();
      const pon = (sel, kind, actual) => {
        const l = ds.filter(d => d.kind === kind); sel.innerHTML = l.length ? l.map((d, i) => `<option value="${esc(d.deviceId)}">${esc(d.label || (kind === 'videoinput' ? 'Cámara ' : 'Micrófono ') + (i + 1))}</option>`).join('') : '<option value="">No hay</option>';
        if (actual) sel.value = actual;
      };
      pon($('#selCam'), 'videoinput', camTrack && camTrack.getSettings().deviceId);
      pon($('#selMic'), 'audioinput', micTrack && micTrack.getSettings().deviceId);
    } catch (e) {}
  }
  const streamDe = t => { const s = new MediaStream(); if (t) s.addTrack(t); return s; };
  function pintarPrevia() {
    $('#vPrevia').srcObject = streamDe(camOn ? camTrack : null);
    $('#tilePrevia').classList.toggle('sin-video', !(camOn && camTrack));
    $('#avPrevia').dataset.ini = iniciales(YO.nombre);
    botonMedio($('#preMic'), 'mic', micOn && !!micTrack, true); botonMedio($('#preCam'), 'cam', camOn && !!camTrack, true);
  }
  function botonMedio(b, k, on, redondo) {
    b.setAttribute('aria-pressed', on);
    const txt = k === 'mic' ? (on ? 'Silenciar' : 'Activar micro') : (on ? 'Apagar cámara' : 'Encender cámara');
    const i = ico(on ? k : k + 'Off');
    b.innerHTML = redondo ? i : `<span class="ico-c">${i}</span><span>${k === 'mic' ? (on ? 'Micro' : 'Sin micro') : (on ? 'Cámara' : 'Sin cámara')}</span>`;
    b.setAttribute('aria-label', txt); b.title = txt + (redondo ? '' : k === 'mic' ? ' (M)' : ' (V)');
  }
  async function alternarMic() {
    if (!micTrack || micTrack.readyState === 'ended') { const e = await pedirMedios({ video: false, audio: true }); if (e || !micTrack) return avisito(textoMedios(e, 'el micrófono')); micOn = true; ponerPistas(); }
    else { micOn = !micOn; micTrack.enabled = micOn; }
    pintarMedios(); enviar({ op: 'medios', ...estadoMedios() });
  }
  async function alternarCam() {
    if (camOn && camTrack && camTrack.readyState !== 'ended') { camOn = false; if (camTrack && !FALSA) { camTrack.stop(); camTrack = null; } }
    else { if (!camTrack || camTrack.readyState === 'ended') { const e = await pedirMedios({ video: true, audio: false }); if (e || !camTrack) return avisito(textoMedios(e, 'la cámara')); } camOn = true; }
    ponerPistas(); pintarMedios(); enviar({ op: 'medios', ...estadoMedios() });
  }
  // La cámara de detrás, para enseñar el cuaderno; otra vez, la de delante
  async function girarCamara() {
    const antes = lente; lente = lente === 'user' ? 'environment' : 'user'; $('#selCam').value = '';
    let e = await pedirMedios({ video: true, audio: false });
    if (e || !camTrack) { lente = antes; await pedirMedios({ video: true, audio: false }); avisito('Este dispositivo no tiene otra cámara.'); }
    camOn = !!camTrack; ponerPistas(); pintarMedios(); enviar({ op: 'medios', ...estadoMedios() });
  }
  const estadoMedios = () => ({ cam: camOn && !!camTrack, mic: micOn && !!micTrack, pantalla: !!pantallaTrack });
  function pintarMedios() {
    if (!$('#sala').hidden) {
      botonMedio($('#cMic'), 'mic', micOn && !!micTrack); botonMedio($('#cCam'), 'cam', camOn && !!camTrack);
      const vid = pantallaTrack || (camOn ? camTrack : null);
      $('#vYo').srcObject = streamDe(vid);
      $('#tileYo').classList.toggle('sin-video', !vid); $('#tileYo').classList.toggle('espejo', !pantallaTrack && lente === 'user'); $('#tileYo').classList.toggle('pantalla', !!pantallaTrack);
      $('#tileYo').classList.toggle('mudo', !(micOn && micTrack));
      $('#avYo').dataset.ini = iniciales(YO.nombre);
    } else pintarPrevia();
  }

  // Pantalla compartida: se cambia la imagen que se envía por la de la pantalla (sin volver a negociar)
  async function alternarPantalla() {
    if (pantallaTrack) return pararPantalla();
    try {
      const s = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { ideal: 15 } }, audio: false });
      pantallaTrack = s.getVideoTracks()[0]; if ('contentHint' in pantallaTrack) pantallaTrack.contentHint = 'detail';
      pantallaTrack.onended = pararPantalla;
      ponerPistas(); pintarMedios(); enviar({ op: 'medios', ...estadoMedios() });
      $('#cPantalla').setAttribute('aria-pressed', 'true'); avisito('Estás compartiendo tu pantalla');
    } catch (e) { if (e.name !== 'NotAllowedError') avisito('No se ha podido compartir la pantalla.'); }
  }
  function pararPantalla() {
    if (!pantallaTrack) return; pantallaTrack.onended = null; pantallaTrack.stop(); pantallaTrack = null;
    ponerPistas(); pintarMedios(); enviar({ op: 'medios', ...estadoMedios() }); $('#cPantalla').setAttribute('aria-pressed', 'false');
  }

  // Nivel de sonido: barritas en la vista previa y borde verde en quien habla
  const medidores = new Map();
  function medir(clave, track, alNivel) {
    const viejo = medidores.get(clave); if (viejo && viejo.track === track) return; if (viejo) { try { viejo.src.disconnect(); } catch (e) {} medidores.delete(clave); }
    const a = audioCtx(); if (!a || !track) return;
    try { const src = a.createMediaStreamSource(new MediaStream([track])), an = a.createAnalyser(); an.fftSize = 512; src.connect(an); medidores.set(clave, { track, src, an, buf: new Uint8Array(an.fftSize), alNivel }); } catch (e) {}
  }
  setInterval(() => medidores.forEach(m => { m.an.getByteTimeDomainData(m.buf); let s = 0; for (const v of m.buf) s += (v - 128) ** 2; m.alNivel(Math.min(1, Math.sqrt(s / m.buf.length) / 30)); }), 110);

  // ---------- Conexión con la otra persona ----------
  let canal = null, otro = null, pc = null, dc = null, inicia = false, haciendoOferta = false, ignorarOferta = false, cola = Promise.resolve();
  let txA = null, txV = null, remoto = new MediaStream(), otroMedios = { cam: false, mic: false, pantalla: false }, conectadoUnaVez = false;
  const salida = new MediaStream();
  let desde = 0, intentos = 0; const pendChat = []; // desde: cuándo se entró; pendChat: lo escrito mientras no había nadie
  const hola = t => ({ t, desde, usuario: YO.usuario, nombre: YO.nombre, rol: YO.rol });
  function senal(m) { if (canal) canal.send({ type: 'broadcast', event: 'senal', payload: { ...m, de: YO.id } }); }

  function conectarCanal() {
    desde = desde || Date.now();
    canal = SUPA.sb.channel(SALA, { config: { broadcast: { self: false, ack: false } } });
    canal.on('broadcast', { event: 'senal' }, ({ payload }) => { cola = cola.then(() => recibir(payload)).catch(e => console.warn('[clase]', e)); });
    canal.on('broadcast', { event: 'dato' }, ({ payload }) => { if (payload && otro && payload.de === otro.id && (!payload.para || payload.para === YO.id)) recibirDato(payload.t); });
    canal.subscribe(st => {
      const enClase = pc && pc.connectionState === 'connected'; // el vídeo va directo entre los dos: puede seguir aunque se caiga esto
      if (st === 'SUBSCRIBED') { senal(hola('hola')); if (!otro) estado('esperando'); else if (enClase) estado('conectado'); }
      else if ((st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') && !enClase) estado('problema', 'Sin conexión con ClasUno');
    });
    // Por si el primer saludo se pierde, se repite mientras no haya nadie conectado
    setInterval(() => { if (!pc || pc.connectionState !== 'connected') senal(hola('hola')); }, 6000);
  }

  async function recibir(m) {
    if (!m || (m.para && m.para !== YO.id)) return;
    if (m.t === 'hola' || m.t === 'hola2') {
      // La misma cuenta en otro aparato (o en otra pestaña): se queda el último en entrar y el de antes se cierra
      if (m.usuario && m.usuario === YO.usuario) {
        if (m.de !== YO.id && (m.desde || 0) > desde) { salir(false); aviso('Sigues la clase en otro dispositivo', 'Has entrado en esta misma clase desde otro sitio, así que aquí se ha cerrado.', '<button class="boton" onclick="location.reload()">Volver a entrar aquí</button><a class="boton sec" href="panel.html">Ir a mi panel</a>'); }
        else if (m.t === 'hola' && m.de !== YO.id) senal({ ...hola('hola2'), para: m.de });
        return;
      }
      if (otro && otro.id !== m.de) {
        const mismaPersona = m.usuario && m.usuario === otro.usuario;
        if (!mismaPersona && pc && pc.connectionState === 'connected') { if (m.t === 'hola') senal({ t: 'llena', para: m.de }); return; }
        cerrarPc();
      }
      const nuevo = !otro || otro.id !== m.de;
      otro = { id: m.de, usuario: m.usuario, nombre: (m.nombre || 'Invitado').slice(0, 40), rol: m.rol };
      pintarOtro();
      if (m.t === 'hola') senal({ ...hola('hola2'), para: m.de });
      // Una conexión caída no vuelve sola: se hace de nuevo (si nunca ha llegado a conectar, dos intentos: será la red)
      const caida = pc && ['failed', 'closed'].includes(pc.connectionState);
      if (nuevo) intentos = 0;
      if (nuevo || !pc || (caida && (videoUnaVez || intentos < 2))) { if (caida) intentos++; crearPc(); if (!nuevo) sincronizar(); }
      if (nuevo) { const primera = !conectadoUnaVez; conectadoUnaVez = true; dingEntra(); avisito(`${otro.nombre} ${primera ? 'ha entrado' : 'ha vuelto'} a la clase`); sincronizar(); soltarChat(); }
      return;
    }
    if (!otro || m.de !== otro.id) { if (m.t === 'llena') salaLlena(); return; }
    if (m.t === 'sdp') { if (!pc) crearPc(); return descripcion(m.d); }
    if (m.t === 'ice') { if (pc) try { await pc.addIceCandidate(m.c); } catch (e) { if (!ignorarOferta) console.warn('[clase] ice', e); } return; }
    if (m.t === 'adios') { const n = otro.nombre; cerrarPc(); otro = null; pintarOtro(); estado('esperando'); avisito(`${n} ha salido de la clase`); dingSale(); }
  }

  let videoFallo = false, videoUnaVez = false, plazoVideo = 0, avisoSinVideo = false;
  function sinVideo() {
    videoFallo = true; estado('problema', 'Sin vídeo · pizarra y chat funcionan'); pintarOtro();
    if (!avisoSinVideo && !videoUnaVez) { avisoSinVideo = true; avisito('No conseguimos conectar el vídeo con esta red (pasa en algunas redes de colegios y empresas). La pizarra y el chat siguen funcionando.', 8000); }
  }
  // Lo que se cuentan los dos al encontrarse (y otra vez al abrirse la conexión directa)
  function sincronizar() {
    enviar({ op: 'medios', ...estadoMedios() }); if (mano) enviar({ op: 'mano', on: true });
    enviar({ op: 'pz-resumen', n: PZ.cuantos(), t: PZ.cambio() });
    if (YO.rol === 'profe') enviar({ op: 'pz-permiso', libre: PZ.libre() });
    if (crono.fin) enviar({ op: 'crono', seg: (crono.fin - Date.now()) / 1000 });
  }
  function crearPc() {
    cerrarPc();
    inicia = YO.id < otro.id;
    pc = new RTCPeerConnection({ iceServers: ICE });
    const yoPc = pc;
    pc.onicecandidate = e => { if (e.candidate && yoPc === pc) senal({ t: 'ice', para: otro.id, c: e.candidate.toJSON() }); };
    pc.ontrack = e => {
      if (!remoto.getTracks().includes(e.track)) { remoto.getTracks().filter(t => t.kind === e.track.kind).forEach(t => remoto.removeTrack(t)); remoto.addTrack(e.track); }
      const v = $('#vRemoto'); if (v.srcObject !== remoto) v.srcObject = remoto; v.play().catch(() => {});
      if (e.track.kind === 'audio') medir('remoto', e.track, n => $('#tileRemoto').classList.toggle('habla', n > .18 && otroMedios.mic));
    };
    pc.onnegotiationneeded = async () => {
      if (yoPc !== pc) return;
      try { haciendoOferta = true; await pc.setLocalDescription(); senal({ t: 'sdp', para: otro.id, d: pc.localDescription.toJSON() }); }
      catch (e) { console.warn('[clase] oferta', e); } finally { haciendoOferta = false; }
    };
    pc.onconnectionstatechange = () => {
      if (yoPc !== pc) return;
      const s = pc.connectionState;
      if (s === 'connected') { clearTimeout(plazoVideo); videoFallo = false; videoUnaVez = true; estado('conectado'); pintarOtro(); soltarChat(); }
      else if (s === 'disconnected') estado('reconectando');
      else if (s === 'failed') { if (inicia) try { pc.restartIce(); } catch (e) {} sinVideo(); }
    };
    if (inicia) {
      txA = pc.addTransceiver('audio', { direction: 'sendrecv', streams: [salida] });
      txV = pc.addTransceiver('video', { direction: 'sendrecv', streams: [salida] });
      ponerPistas(); abrirDc();
    }
    estado('conectando');
    // Si en 20 s no hay conexión directa (redes que la bloquean), se sigue sin vídeo: pizarra y chat van por Supabase
    clearTimeout(plazoVideo); plazoVideo = setTimeout(() => { if (yoPc === pc && pc.connectionState !== 'connected') sinVideo(); }, 20000);
  }
  async function descripcion(d) {
    const choque = d.type === 'offer' && (haciendoOferta || pc.signalingState !== 'stable');
    ignorarOferta = inicia && choque; // el que inicia es el «descortés»: ignora la oferta que choca con la suya
    if (ignorarOferta) return;
    await pc.setRemoteDescription(d);
    if (d.type !== 'offer') return;
    if (!txA || !txV) {
      // El que no inicia usa los transceptores que trae la oferta y los pone a enviar también
      pc.getTransceivers().forEach(t => { const k = t.receiver.track.kind; if (k === 'audio' && !txA) txA = t; if (k === 'video' && !txV) txV = t; });
      [txA, txV].forEach(t => { if (!t) return; t.direction = 'sendrecv'; if (t.sender.setStreams) try { t.sender.setStreams(salida); } catch (e) {} });
      ponerPistas();
      if (!dc) abrirDc();
    }
    await pc.setLocalDescription();
    senal({ t: 'sdp', para: otro.id, d: pc.localDescription.toJSON() });
  }
  function ponerPistas() {
    if (txA) txA.sender.replaceTrack(micTrack || null).catch(() => {});
    if (txV) txV.sender.replaceTrack(pantallaTrack || (camOn ? camTrack : null)).catch(() => {});
    if (micTrack) medir('yo', micTrack, n => { $('#tileYo').classList.toggle('habla', n > .18 && micOn); });
  }
  function cerrarPc() {
    clearTimeout(plazoVideo); videoFallo = false;
    if (dc) { dc.onopen = dc.onclose = dc.onmessage = null; try { dc.close(); } catch (e) {} }
    if (pc) { pc.onicecandidate = pc.ontrack = pc.onnegotiationneeded = pc.onconnectionstatechange = null; try { pc.close(); } catch (e) {} }
    pc = dc = txA = txV = null; haciendoOferta = ignorarOferta = false;
    remoto.getTracks().forEach(t => remoto.removeTrack(t)); $('#vRemoto').srcObject = null;
    otroMedios = { cam: false, mic: false, pantalla: false }; trozos.clear();
    pintarOtro();
  }
  function salaLlena() {
    if (pc && pc.connectionState === 'connected') return;
    salir(false);
    aviso('La clase ya tiene dos personas', 'En esta sala ya están el profe y el alumno. Si eres tú desde otro dispositivo, cierra la clase en el otro y vuelve a intentarlo.',
      '<button class="boton" onclick="location.reload()">Volver a intentarlo</button>');
  }

  function estado(e, txt) {
    const el = $('#estado'); el.dataset.e = e;
    const nom = otro ? otro.nombre.split(' ')[0] : (CLASE.otro ? CLASE.otro.split(' ')[0] : 'la otra persona');
    el.querySelector('span').textContent = txt || ({ esperando: `Esperando a ${nom}…`, conectando: `Conectando con ${nom}…`, conectado: `En clase con ${nom}`, reconectando: 'Reconectando…', problema: 'Problema de conexión' }[e] || '');
    el.title = el.querySelector('span').textContent;
  }
  function pintarOtro() {
    const t = $('#tileRemoto'), n = otro ? otro.nombre : (CLASE.otro || 'Esperando…');
    $('#nomRemoto').textContent = otro ? n : (CLASE.otro ? CLASE.otro : 'Esperando…');
    $('#avRemoto').dataset.ini = iniciales(n);
    t.classList.toggle('esperando', !otro || (!dcAbierto() && !videoFallo));
    $('#tileEspera').textContent = otro ? `Conectando con ${otro.nombre.split(' ')[0]}…` : `Esperando a que entre ${CLASE.otro ? CLASE.otro.split(' ')[0] : 'la otra persona'}…`;
    t.classList.toggle('sin-video', videoFallo || (!otroMedios.cam && !otroMedios.pantalla));
    t.classList.toggle('mudo', !!otro && dcAbierto() && !otroMedios.mic);
    t.classList.toggle('pantalla', !!otroMedios.pantalla);
    if (!otro) t.classList.remove('con-mano', 'habla');
  }

  // ---------- Canal de datos: pizarra, chat, mano, reacciones ----------
  const dcAbierto = () => !!(dc && dc.readyState === 'open' && pc && !['failed', 'closed'].includes(pc.connectionState));
  function abrirDc() {
    dc = pc.createDataChannel('clase', { negotiated: true, id: 0, ordered: true });
    const yoDc = dc;
    dc.onopen = () => { if (yoDc !== dc) return; videoFallo = false; estado('conectado'); pintarOtro(); sincronizar(); soltarChat(); };
    dc.onclose = () => { if (yoDc === dc) pintarOtro(); };
    dc.onmessage = e => recibirDato(e.data);
  }
  // Envío: por la conexión directa si está abierta; si no, por Supabase (más lento: se reparte en trozos y se espacia)
  // El chat no se manda por una conexión que se está cortando: espera y sale al volver
  const cortada = () => dcAbierto() && pc.connectionState === 'disconnected';
  function soltarChat() { if (otro && !cortada()) pendChat.splice(0).forEach(texto => enviar({ op: 'chat', texto })); }
  const lentos = []; let lentoTimer = null;
  function enviar(obj) {
    if (!otro) return;
    const txt = JSON.stringify(obj), directo = dcAbierto(), max = directo ? 60000 : 24000;
    const piezas = txt.length <= max ? [txt] : (() => { const id = rnd(6), n = Math.ceil(txt.length / max); return Array.from({ length: n }, (_, i) => JSON.stringify({ op: 'trozo', id, i, n, d: txt.slice(i * max, (i + 1) * max) })); })();
    if (directo) { piezas.forEach(p => { try { dc.send(p); } catch (e) {} }); return; }
    if (!canal) return;
    lentos.push(...piezas.map(p => ({ t: p, para: otro.id })));
    if (!lentoTimer) lentoTimer = setInterval(() => { const p = lentos.shift(); if (!p) { clearInterval(lentoTimer); lentoTimer = null; return; } canal.send({ type: 'broadcast', event: 'dato', payload: { de: YO.id, para: p.para, t: p.t } }); }, 110);
  }
  const trozos = new Map();
  function recibirDato(txt) {
    let m; try { m = JSON.parse(txt); } catch (e) { return; }
    if (m.op === 'trozo') {
      const t = trozos.get(m.id) || { n: m.n, p: [] }; t.p[m.i] = m.d; trozos.set(m.id, t);
      if (t.p.filter(x => x != null).length === t.n) { trozos.delete(m.id); recibirDato(t.p.join('')); }
      return;
    }
    manejar(m);
  }
  function manejar(m) {
    switch (m.op) {
      case 'medios': otroMedios = { cam: !!m.cam, mic: !!m.mic, pantalla: !!m.pantalla }; pintarOtro();
        if (m.pantalla && !otroPantallaAntes) { avisito(`${otro.nombre.split(' ')[0]} está compartiendo su pantalla`); ponerModo('video'); }
        otroPantallaAntes = !!m.pantalla; break;
      case 'chat': chatPoner(m.texto, false, otro ? otro.nombre : ''); break;
      case 'mano': $('#tileRemoto').classList.toggle('con-mano', !!m.on); if (m.on) { avisito(`✋ ${otro.nombre.split(' ')[0]} ha levantado la mano`); pitido([[880, .15], [990, .2]]); } break;
      case 'reac': volar(m.e, otro ? otro.nombre.split(' ')[0] : ''); break;
      case 'crono': empezarCrono(m.seg, false, m.quien); break;
      case 'crono-parar': pararCrono(false); break;
      default: if (m.op && m.op.startsWith('pz-')) PZ.recibir(m);
    }
  }
  let otroPantallaAntes = false;

  // ---------- Chat ----------
  let sinLeer = 0;
  function chatPoner(texto, mio, quien) {
    const l = $('#chatLista'), d = document.createElement('div'); d.className = 'chat-m' + (mio ? ' mio' : '');
    const conEnlaces = esc(texto).replace(/https?:\/\/[^\s<]+/g, u => `<a href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`);
    d.innerHTML = `<small>${mio ? 'Tú' : esc(quien)} · ${new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}</small>${conEnlaces}`;
    l.appendChild(d); l.scrollTop = l.scrollHeight;
    if (!mio && $('#lado').hidden) { sinLeer++; pintarChatBtn(); avisito(`💬 ${quien.split(' ')[0]}: ${texto.slice(0, 80)}`); }
  }
  function pintarChatBtn() {
    const b = $('#cChat'), abierto = !$('#lado').hidden; b.setAttribute('aria-pressed', abierto);
    b.innerHTML = `<span class="ico-c">${ico('chat')}</span><span>Chat</span>${sinLeer && !abierto ? `<span class="insignia">${sinLeer}</span>` : ''}`;
  }
  function alternarChat(abrir) {
    const l = $('#lado'); l.hidden = abrir === undefined ? !l.hidden : !abrir;
    if (!l.hidden) { sinLeer = 0; setTimeout(() => $('#chatTxt').focus(), 50); }
    pintarChatBtn(); PZ.ajustar();
  }

  // ---------- Mano, reacciones, cuenta atrás ----------
  let mano = false;
  function alternarMano() { mano = !mano; $('#tileYo').classList.toggle('con-mano', mano); $('#cMano').setAttribute('aria-pressed', mano); enviar({ op: 'mano', on: mano }); if (mano) avisito('Has levantado la mano'); }
  const EMOJIS = ['👍', '👏', '❤️', '😂', '🎉', '🤔', '❓', '✅'];
  function volar(e, quien) {
    const s = document.createElement('span'); s.style.setProperty('--dx', (Math.random() * 60 - 30).toFixed(0) + 'px'); s.style.left = (30 + Math.random() * 40) + '%';
    s.innerHTML = `${esc(e)}<small>${esc(quien)}</small>`; $('#reaccionesVuelo').appendChild(s); setTimeout(() => s.remove(), 2700);
  }
  const crono = { fin: 0, timer: null };
  function empezarCrono(seg, mio, quien) {
    clearInterval(crono.timer); crono.fin = Date.now() + seg * 1000; $('#crono').hidden = false; $('#crono').classList.remove('acaba');
    if (mio) { enviar({ op: 'crono', seg, quien: YO.nombre }); avisito(`Cuenta atrás de ${Math.round(seg / 60)} min`); }
    else if (quien) avisito(`${quien.split(' ')[0]} ha puesto una cuenta atrás de ${Math.round(seg / 60)} min`);
    const tic = () => {
      const q = (crono.fin - Date.now()) / 1000; $('#cronoTxt').textContent = mmss(q); $('#crono').classList.toggle('acaba', q <= 10);
      if (q <= 0) { clearInterval(crono.timer); crono.fin = 0; pitido([[880, .2], [880, .2], [1175, .45]]); avisito('⏱ ¡Tiempo!'); setTimeout(() => { if (!crono.fin) $('#crono').hidden = true; }, 2500); }
    };
    tic(); crono.timer = setInterval(tic, 250);
  }
  function pararCrono(mio) { clearInterval(crono.timer); crono.fin = 0; $('#crono').hidden = true; if (mio) enviar({ op: 'crono-parar' }); }

  // ---------- Reloj de la clase ----------
  let entrada = 0;
  setInterval(() => {
    if ($('#sala').hidden) return;
    const r = $('#reloj');
    if (CLASE.empieza && CLASE.minutos) {
      const fin = CLASE.empieza.getTime() + CLASE.minutos * 60e3, ahora = Date.now();
      r.textContent = ahora < CLASE.empieza.getTime() ? `Empieza en ${mmss((CLASE.empieza.getTime() - ahora) / 1000)}` : ahora < fin ? `Quedan ${Math.ceil((fin - ahora) / 60e3)} min` : `Hora cumplida · ${mmss((ahora - entrada) / 1000)}`;
    } else r.textContent = mmss((Date.now() - entrada) / 1000);
  }, 1000);

  // ---------- Modo de la escena: pizarra grande o vídeo grande ----------
  function ponerModo(m) {
    const e = $('#escena'); e.classList.toggle('modo-pizarra', m === 'pizarra'); e.classList.toggle('modo-video', m === 'video');
    const b = $('#cPizarra'); b.setAttribute('aria-pressed', m === 'pizarra');
    b.innerHTML = `<span class="ico-c">${ico('pizarra')}</span><span>Pizarra</span>`; b.title = m === 'pizarra' ? 'Ver el vídeo en grande' : 'Abrir la pizarra';
    PZ.ajustar();
  }

  // ---------- Entrar y salir ----------
  async function entrar() {
    if (DEMO) { YO.nombre = ($('#nombre').value || '').trim().slice(0, 40) || (YO.rol === 'profe' ? 'Profe' : 'Alumno'); try { localStorage.setItem('clase-nombre', YO.nombre); } catch (e) {} }
    audioCtx();
    entrada = Date.now(); ver('sala');
    $('#salaTit').textContent = CLASE.titulo; $('#salaSub').textContent = CLASE.sub;
    document.title = CLASE.titulo + ' · ClasUno';
    if (DEMO) { const b = $('#btnInvitar'); b.hidden = false; b.innerHTML = `${ico('enlace')}<span>Invitar</span>`; $('#mInvitar').hidden = false; $('#mInvitar').innerHTML = `${ico('enlace')} Copiar el enlace para invitar`; }
    if (sinCompartir) $('#cPantalla').hidden = true;
    pintarMedios(); pintarOtro(); pintarChatBtn(); ponerModo('pizarra'); estado('esperando');
    PZ.iniciar();
    if (CLASE.fila) { cargarGuardada(); setInterval(() => guardarPizarra(false), 15000); }
    conectarCanal(); pantallaDespierta();
    try { history.pushState({ sala: 1 }, ''); } catch (e) {}
  }
  // «Atrás» en la sala: primero cierra lo que esté abierto encima; para salir de la clase hay que pulsarlo dos veces seguidas
  let atrasT = 0;
  addEventListener('popstate', () => {
    if ($('#sala').hidden) return;
    const pops = [...document.querySelectorAll('.pop')].filter(p => !p.hidden);
    if (pops.length) pops.forEach(p => { p.hidden = true; });
    else if (!$('#lado').hidden) alternarChat(false);
    else if (Date.now() - atrasT < 3000) return salir(true);
    else { atrasT = Date.now(); avisito('Pulsa atrás otra vez para salir de la clase'); }
    try { history.pushState({ sala: 1 }, ''); } catch (e) {}
  });
  // Que el móvil no apague la pantalla en mitad de la clase (se suelta solo al salir o al cambiar de app)
  let vela = null;
  async function pantallaDespierta() { try { if (navigator.wakeLock && !$('#sala').hidden && document.visibilityState === 'visible') vela = await navigator.wakeLock.request('screen'); } catch (e) {} }
  function salir(mostrar = true) {
    guardarPizarra(true);
    senal({ t: 'adios' });
    cerrarPc(); otro = null; if (vela) { vela.release().catch(() => {}); vela = null; }
    if (canal) { try { SUPA.sb.removeChannel(canal); } catch (e) {} canal = null; }
    [camTrack, micTrack, pantallaTrack].forEach(t => t && t.stop()); camTrack = micTrack = pantallaTrack = null;
    pararCrono(false);
    if (mostrar) { ver('fin'); dingSale(); if (webAbierta()) $('#finPanel').textContent = 'Cerrar y volver a ClasUno'; }
  }
  // La sala se abre en su propia pestaña (enlaces data-sala, assets/comun.js). Si la pestaña de la web sigue abierta,
  // «Ir a mi panel» y «Volver a ClasUno» cierran la sala y vuelven a ella; si no, se va aquí mismo.
  const webAbierta = () => { try { return window.name === 'clasuno-sala' && !!window.opener && !window.opener.closed; } catch (e) { return false; } };
  document.addEventListener('click', e => {
    const a = e.target.closest('#finPanel, #avisoBotones a, .cl-logo');
    if (!a || !webAbierta()) return;
    e.preventDefault();
    try { window.opener.focus(); } catch (x) {}
    window.close();
  });
  const invitarEnlace = () => `${urlWeb('clase.html')}?demo=1&sala=${SALA.replace(/^demo-/, '')}`;
  async function copiarInvitacion() {
    const url = invitarEnlace();
    try { if (navigator.share && /Android|iPhone|iPad/i.test(navigator.userAgent)) await navigator.share({ title: 'Clase de prueba en ClasUno', url }); else { await navigator.clipboard.writeText(url); avisito('Enlace copiado. Envíaselo a quien quieras invitar.'); } }
    catch (e) { if (e && e.name === 'AbortError') return; prompt('Copia este enlace para invitar:', url); }
  }
  addEventListener('pagehide', () => { guardarPizarra(true); if (canal) senal({ t: 'adios' }); });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') return guardarPizarra(true);
    pantallaDespierta(); if (canal && (!pc || pc.connectionState !== 'connected')) senal(hola('hola')); // al volver a la app, a reconectar sin esperar
  });

  // ---------- Controles ----------
  const sinCompartir = !(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) || /Android|iPhone|iPad/i.test(navigator.userAgent);
  function montarControles() {
    $('#cPantalla').innerHTML = `<span class="ico-c">${ico('pantalla')}</span><span>Pantalla</span>`; $('#cPantalla').title = 'Compartir pantalla';
    $('#cMano').innerHTML = `<span class="ico-c">${ico('mano')}</span><span>Mano</span>`; $('#cMano').title = 'Levantar la mano';
    $('#cReac').innerHTML = `<span class="ico-c">${ico('reac')}</span><span>Reacción</span>`;
    $('#cMas').innerHTML = `<span class="ico-c">${ico('mas')}</span><span>Más</span>`;
    $('#cSalir').innerHTML = `<span class="ico-c">${ico('salir')}</span><span>Salir</span>`; $('#cSalir').title = 'Salir de la clase';
    $('#cerrarChat').innerHTML = ico('cerrar');
    $('#popReac').innerHTML = EMOJIS.map(e => `<button type="button" data-e="${e}" aria-label="Reaccionar con ${e}">${e}</button>`).join('');
    $('#cronoOps').innerHTML = [3, 5, 10, 15].map(n => `<button type="button" data-min="${n}">${n} min</button>`).join('');
    $('#mPantallaCompleta').innerHTML = `${ico('completa')} Pantalla completa`; $('#mPantallaCompleta').hidden = !document.documentElement.requestFullscreen;
    // En el móvil la barra lleva lo de siempre (micro, cámara, pizarra, chat) y lo demás está en «Más»
    $('#mReac').innerHTML = $('#popReac').innerHTML; $('#mMano').innerHTML = `${ico('mano')} Levantar o bajar la mano`; $('#mPantalla').innerHTML = `${ico('pantalla')} Compartir pantalla`;
    $('#mMano').onclick = () => { $('#popMas').hidden = true; alternarMano(); }; $('#mPantalla').onclick = () => { $('#popMas').hidden = true; alternarPantalla(); };
    $('#mPantalla').hidden = sinCompartir;
    $('#mGirar').innerHTML = `${ico('cam')} Girar la cámara`; $('#mGirar').onclick = () => { $('#popMas').hidden = true; girarCamara(); };
    $('#mGirar').hidden = FALSA || !/Android|iPhone|iPad/i.test(navigator.userAgent) && !(navigator.maxTouchPoints > 1);

    $('#cMic').onclick = alternarMic; $('#cCam').onclick = alternarCam; $('#cPantalla').onclick = alternarPantalla;
    $('#cPizarra').onclick = () => ponerModo($('#escena').classList.contains('modo-pizarra') ? 'video' : 'pizarra');
    $('#cMano').onclick = alternarMano; $('#cChat').onclick = () => alternarChat(); $('#cerrarChat').onclick = () => alternarChat(false);
    const pop = (btn, p) => { btn.onclick = e => { e.stopPropagation(); const abrir = p.hidden; document.querySelectorAll('.pop').forEach(x => { x.hidden = true; }); p.hidden = !abrir; btn.setAttribute('aria-expanded', abrir); }; };
    pop($('#cReac'), $('#popReac')); pop($('#cMas'), $('#popMas'));
    document.addEventListener('click', e => { if (!e.target.closest('.pop')) document.querySelectorAll('.pop').forEach(x => { x.hidden = true; }); });
    $('#popReac').onclick = $('#mReac').onclick = e => { const b = e.target.closest('[data-e]'); if (!b) return; volar(b.dataset.e, 'Tú'); enviar({ op: 'reac', e: b.dataset.e }); $('#popReac').hidden = $('#popMas').hidden = true; };
    $('#cronoOps').onclick = e => { const b = e.target.closest('[data-min]'); if (!b) return; empezarCrono(+b.dataset.min * 60, true); $('#popMas').hidden = true; };
    $('#cronoParar').onclick = () => pararCrono(true);
    $('#mPantallaCompleta').onclick = () => { $('#popMas').hidden = true; if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {}); };
    $('#mInvitar').onclick = () => { $('#popMas').hidden = true; copiarInvitacion(); }; $('#btnInvitar').onclick = copiarInvitacion;
    $('#cSalir').onclick = () => salir(true);
    $('#btnVolver').onclick = () => location.reload();
    $('#chatForm').onsubmit = e => { e.preventDefault(); const t = $('#chatTxt').value.trim(); if (!t) return; $('#chatTxt').value = ''; chatPoner(t, true); if (otro && !cortada()) return enviar({ op: 'chat', texto: t }); pendChat.push(t); if (pendChat.length === 1) chatPoner(otro ? 'Se ha cortado la conexión. Se lo pasamos en cuanto vuelva.' : 'Todavía no ha entrado nadie. Se lo pasamos en cuanto entre.', false, 'ClasUno'); };
    document.addEventListener('keydown', e => {
      if ($('#sala').hidden || e.target.closest('input,textarea,select,[contenteditable]')) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'm' || e.key === 'M') alternarMic(); else if (e.key === 'v' || e.key === 'V') alternarCam();
    });
  }

  // ---------- Antes de entrar ----------
  async function pantallaEspera() {
    $('#esperaTit').textContent = CLASE.titulo; $('#esperaSub').textContent = CLASE.sub;
    if (CLASE.otro) $('#esperaSub').textContent += (CLASE.sub ? ' · ' : '') + `con ${CLASE.otro}`;
    ver('espera'); pintarPrevia();
    // Las barritas del nivel del micro (se vuelven a enganchar al cambiar de micrófono, si no se quedaban quietas)
    const medirPrevia = () => { if (micTrack) medir('previa', micTrack, n => { const bars = document.querySelectorAll('#nivelPrevia i'); bars.forEach((b, i) => { b.style.height = (micOn && n > i / 6 ? 6 + i * 3.5 : 4) + 'px'; }); }); };
    // Los botones, antes de pedir permiso: se puede entrar sin esperar a la cámara
    $('#preMic').onclick = async () => { await alternarMic(); medirPrevia(); };
    $('#preCam').onclick = async () => { await alternarCam(); };
    $('#selCam').onchange = async () => { await pedirMedios({ video: true, audio: false }); camOn = true; ponerPistas(); pintarMedios(); };
    $('#selMic').onchange = async () => { await pedirMedios({ video: false, audio: true }); medirPrevia(); ponerPistas(); pintarMedios(); };
    $('#nombre').oninput = () => { YO.nombre = $('#nombre').value.trim() || YO.nombre; $('#avPrevia').dataset.ini = iniciales(YO.nombre); };
    $('#btnEntrar').onclick = entrar;
    const e = await pedirMedios({ video: true, audio: true });
    if ($('#sala').hidden && $('#espera').hidden) { [camTrack, micTrack].forEach(t => t && t.stop()); camTrack = micTrack = null; return; } // ya se ha ido
    await listarDispositivos(); ponerPistas(); pintarMedios(); if (!$('#sala').hidden) enviar({ op: 'medios', ...estadoMedios() });
    const av = $('#mediosAviso');
    if (e && e.name === 'NotAllowedError') { av.hidden = false; av.textContent = textoMedios(e, 'la cámara y el micro') + ' También puedes entrar sin ellos y usar la pizarra y el chat.'; }
    else if (e && e.name === 'NotReadableError') { av.hidden = false; av.textContent = textoMedios(e, 'la cámara o el micro') + ' También puedes entrar sin ellos.'; }
    else if (!camTrack && !micTrack) { av.hidden = false; av.textContent = 'No encontramos cámara ni micrófono. Puedes entrar igualmente y usar la pizarra y el chat.'; }
    else if (!camTrack) { av.hidden = false; av.textContent = 'No encontramos cámara: entrarás solo con el micro.'; }
    medirPrevia();
  }

  /* ==========================================================
     Pizarra compartida
     Todo se dibuja sobre una hoja virtual de 1600×1000: así los dos ven lo mismo en el mismo sitio aunque las pantallas sean distintas.
     Cada trazo, forma, texto o imagen es un «elemento» con su id; se envían los cambios (no la imagen entera).
     Capas: fondo (blanco + cuadrícula) → imágenes y plantillas → tinta (trazos; la goma borra solo la tinta) → capa de arriba (láser y vista previa).
     ========================================================== */
  const PZ = (() => {
    const W = 1600, H = 1000;
    const COLORES = ['#1F2A44', '#E5402D', '#1F6FEB', '#1A9E5C', '#F59E0B', '#8B5CF6', '#FFFFFF'];
    const GROSORES = [3, 6, 12];
    const HERR = [['lapiz', 'Lápiz'], ['marcador', 'Subrayador'], ['goma', 'Goma'], ['texto', 'Texto'], ['linea', 'Línea'], ['flecha', 'Flecha'], ['rect', 'Rectángulo'], ['elipse', 'Círculo'], ['laser', 'Puntero láser']];
    const SIMBOLOS = ['√', 'π', '²', '³', 'ⁿ', '½', '±', '×', '÷', '≠', '≈', '≤', '≥', '<', '>', '∞', '°', '∠', '△', '∥', '⊥', 'α', 'β', 'θ', 'λ', 'Δ', 'Σ', '∫', '→', '⇒', '∈', '∪', '∩', 'ƒ(x)', 'x₁', 'x₂'];
    const st = { fondo: 'cuadricula', pag: 0, paginas: [[]], libre: true };
    let cambio = 0, herr = 'lapiz', color = COLORES[0], grosor = GROSORES[0], escala = 1, dpr = 1, montada = false;
    let recibida = false; // la otra persona ya nos ha pasado su pizarra en directo
    let actual = null, pendientes = [], flushT = 0, mios = [], rehacer = [], textoAbierto = null;
    const imgs = new Map(), laser = { yo: [], otro: [] };
    let hoja, lienzo, capa, ctx, cctx, tinta, tctx, marco;

    const pagina = (n = st.pag) => { while (st.paginas.length <= n) st.paginas.push([]); return st.paginas[n]; };
    const cuantos = () => st.paginas.reduce((s, p) => s + p.length, 0);
    const puedo = () => YO.rol === 'profe' || st.libre;
    // Siempre hacia delante: si el reloj del aparato va por detrás de la hora de la pizarra cargada, se guarda igual
    const tocar = () => { cambio = Math.max(Date.now(), cambio + 1); };
    const r1 = v => Math.round(v * 10) / 10;

    function iniciar() {
      if (montada) return; montada = true;
      hoja = $('#pzHoja'); lienzo = $('#pzLienzo'); capa = $('#pzCapa'); marco = $('#pzMarco');
      ctx = lienzo.getContext('2d'); cctx = capa.getContext('2d'); tinta = document.createElement('canvas'); tctx = tinta.getContext('2d');
      $('#pzHerramientas').innerHTML = HERR.map(([k, t]) => `<button type="button" class="pz-b" data-h="${k}" aria-pressed="${k === herr}" title="${t}" aria-label="${t}">${ico(k)}</button>`).join('')
        + `<button type="button" class="pz-b" id="pzImg" title="Poner una foto o imagen (por ejemplo, el ejercicio del libro)" aria-label="Poner una imagen">${ico('imagen')}</button>`
        + `<button type="button" class="pz-b" id="pzEjes" title="Ejes de coordenadas" aria-label="Poner ejes de coordenadas">${ico('ejes')}</button>`
        + `<button type="button" class="pz-b" id="pzRecta" title="Recta numérica" aria-label="Poner una recta numérica">${ico('recta')}</button>`
        + `<button type="button" class="pz-b" id="pzSimb" title="Símbolos de mates (√, π, ≤…)" aria-label="Símbolos" aria-pressed="false">${ico('simbolos')}</button>`;
      $('#pzColores').innerHTML = COLORES.map(c => `<button type="button" class="pz-color" role="radio" style="--c:${c}" data-c="${c}" aria-checked="${c === color}" aria-label="Color ${c}"></button>`).join('');
      $('#pzGrosores').innerHTML = GROSORES.map((g, i) => `<button type="button" class="pz-b pz-grosor" role="radio" data-g="${g}" aria-checked="${g === grosor}" aria-label="${['Fino', 'Medio', 'Grueso'][i]}" title="${['Fino', 'Medio', 'Grueso'][i]}"><i style="width:${4 + i * 4}px;height:${4 + i * 4}px"></i></button>`).join('');
      $('#pzAcciones').innerHTML = `<button type="button" class="pz-b" id="pzDeshacer" title="Deshacer (Ctrl+Z)" aria-label="Deshacer">${ico('deshacer')}</button>`
        + `<button type="button" class="pz-b" id="pzRehacer" title="Rehacer (Ctrl+Y)" aria-label="Rehacer">${ico('rehacer')}</button>`
        + `<button type="button" class="pz-b" id="pzFondo" title="Fondo: liso, cuadrícula o pautas" aria-label="Cambiar el fondo">${ico('fondo')}</button>`
        + `<button type="button" class="pz-b" id="pzBorrar" title="Borrar esta página" aria-label="Borrar esta página">${ico('papelera')}</button>`
        + `<button type="button" class="pz-b" id="pzBajar" title="Descargar esta página como imagen (apuntes)" aria-label="Descargar la pizarra">${ico('descargar')}</button>`
        + (YO.rol === 'profe' ? `<button type="button" class="pz-b" id="pzPermiso" aria-pressed="false"></button>` : '');
      $('#pzAnt').innerHTML = ico('ant'); $('#pzSig').innerHTML = ico('sig'); $('#pzNueva').innerHTML = ico('nueva'); $('#pzNueva').title = 'Página nueva';
      $('#pzSimbolos').innerHTML = SIMBOLOS.map(s => `<button type="button" data-s="${s}">${s}</button>`).join('');

      $('#pzHerr').addEventListener('click', e => {
        const h = e.target.closest('[data-h]'); if (h) return elegir(h.dataset.h);
        const c = e.target.closest('[data-c]'); if (c) { color = c.dataset.c; $('#pzColores').querySelectorAll('[data-c]').forEach(b => b.setAttribute('aria-checked', b === c)); if (['goma', 'laser'].includes(herr)) elegir('lapiz'); if (textoAbierto) textoAbierto.style.color = color; return; }
        const g = e.target.closest('[data-g]'); if (g) { grosor = +g.dataset.g; $('#pzGrosores').querySelectorAll('[data-g]').forEach(b => b.setAttribute('aria-checked', b === g)); return; }
        const b = e.target.closest('button'); if (!b) return;
        ({ pzImg: () => puedoAvisar() && $('#pzFoto').click(), pzEjes: () => plantilla('ejes'), pzRecta: () => plantilla('recta'), pzSimb: alternarSimbolos,
          pzDeshacer: deshacer, pzRehacer: rehacerUno, pzFondo: cambiarFondo, pzBorrar: () => borrarPagina(b), pzBajar: descargar, pzPermiso: alternarPermiso,
          pzAnt: () => irPagina(st.pag - 1, true), pzSig: () => irPagina(st.pag + 1, true), pzNueva: nuevaPagina }[b.id] || (() => {}))();
      });
      $('#pzSimbolos').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (!b) return; if (!textoAbierto) abrirTexto(W / 2 - 100, H / 2 - 30); insertar(b.dataset.s); });
      $('#pzFoto').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) ponerImagen(f); };

      hoja.addEventListener('pointerdown', abajo); hoja.addEventListener('pointermove', mueve); hoja.addEventListener('pointerup', arriba); hoja.addEventListener('pointercancel', arriba); hoja.addEventListener('click', ponerTexto);
      hoja.addEventListener('pointerleave', () => { if (herr === 'laser' && !actual) laserPunto(null); });
      document.addEventListener('keydown', e => {
        if ($('#sala').hidden || e.target.closest('input,textarea,select')) return;
        if ((e.ctrlKey || e.metaKey) && !e.altKey) { const k = e.key.toLowerCase(); if (k === 'z' && !e.shiftKey) { e.preventDefault(); deshacer(); } else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); rehacerUno(); } }
      });
      // Pegar una imagen (Ctrl+V) la pone en la pizarra
      document.addEventListener('paste', e => { if ($('#sala').hidden || e.target.closest('input,textarea')) return; const it = [...(e.clipboardData || {}).items || []].find(i => i.type.startsWith('image/')); if (it) { e.preventDefault(); ponerImagen(it.getAsFile()); } });
      new ResizeObserver(ajustar).observe(marco);
      pintarHerr(); ajustar(); pintarPermiso();
    }
    function elegir(k) {
      if (k !== 'laser' && !puedoAvisar()) return;
      cerrarTexto(true); herr = k; hoja.dataset.h = k;
      $('#pzHerramientas').querySelectorAll('[data-h]').forEach(b => b.setAttribute('aria-pressed', b.dataset.h === k));
      if (k === 'texto' && $('#pzSimbolos').hidden) alternarSimbolos();
    }
    function alternarSimbolos() { const s = $('#pzSimbolos'); s.hidden = !s.hidden; $('#pzSimb').setAttribute('aria-pressed', !s.hidden); ajustar(); }
    function puedoAvisar() { if (puedo()) return true; avisito('El profe ha bloqueado la pizarra. Puedes usar el puntero láser.'); return false; }
    function pintarHerr() {
      hoja.dataset.h = herr;
      $('#pzPagTxt').textContent = `${st.pag + 1} / ${st.paginas.length}`;
      $('#pzAnt').disabled = st.pag === 0; $('#pzSig').disabled = st.pag >= st.paginas.length - 1;
      $('#pzDeshacer').disabled = !mios.some(a => a.pag === st.pag); $('#pzRehacer').disabled = !rehacer.some(a => a.pag === st.pag);
      $('#pzFondo').title = 'Fondo: ' + { liso: 'liso', cuadricula: 'cuadrícula', pautas: 'pautas' }[st.fondo] + ' (pulsa para cambiar)';
    }
    function pintarPermiso() {
      const b = $('#pzPermiso');
      if (b) { b.setAttribute('aria-pressed', !st.libre); b.innerHTML = ico(st.libre ? 'abierto' : 'candado'); b.title = st.libre ? 'El alumno puede dibujar (pulsa para bloquear su pizarra)' : 'Pizarra bloqueada para el alumno (pulsa para dejarle dibujar)'; b.setAttribute('aria-label', b.title); }
      $('#pzBloqueo').hidden = puedo();
      if (!puedo() && herr !== 'laser') { cerrarTexto(false); herr = 'laser'; $('#pzHerramientas').querySelectorAll('[data-h]').forEach(x => x.setAttribute('aria-pressed', x.dataset.h === 'laser')); hoja.dataset.h = 'laser'; }
    }

    // Tamaño: la hoja (16:10) se ajusta al hueco que haya, y los lienzos usan los píxeles reales de la pantalla
    function ajustar() {
      if (!montada) return;
      const r = marco.getBoundingClientRect(); if (!r.width || !r.height) return;
      const w = Math.max(200, Math.min(r.width, r.height * W / H)), h = w * H / W;
      hoja.style.width = w + 'px'; hoja.style.height = h + 'px';
      escala = w / W; dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      [lienzo, capa, tinta].forEach(c => { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); });
      if (textoAbierto) colocarTexto();
      pintar();
    }
    const pos = e => { const r = lienzo.getBoundingClientRect(); return [r1((e.clientX - r.left) / escala), r1((e.clientY - r.top) / escala)]; };

    // ---------- Dibujar ----------
    let pintarPend = false;
    function pintar() { if (pintarPend) return; pintarPend = true; requestAnimationFrame(() => { pintarPend = false; pintarYa(ctx, tctx, lienzo.width, lienzo.height, escala * dpr); }); }
    function pintarYa(c, tc, cw, ch, k, n = st.pag) {
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cw, ch); c.setTransform(k, 0, 0, k, 0, 0);
      c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, W, H);
      fondo(c, st.fondo);
      const items = pagina(n);
      items.forEach(it => { if (it.k === 'img') dibImg(c, it); else if (it.k === 'plantilla') dibPlantilla(c, it); });
      tc.setTransform(1, 0, 0, 1, 0, 0); tc.clearRect(0, 0, cw, ch); tc.setTransform(k, 0, 0, k, 0, 0);
      items.forEach(it => { if (it.k !== 'img' && it.k !== 'plantilla') dibujar(tc, it); });
      c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(tc.canvas, 0, 0);
      if (c === ctx) pintarHerr();
    }
    function fondo(c, f) {
      if (f === 'liso') return;
      c.save(); c.lineWidth = 1;
      if (f === 'cuadricula') { c.strokeStyle = '#E3E8EF'; for (let x = 40; x < W; x += 40) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); } for (let y = 40; y < H; y += 40) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } }
      else { c.strokeStyle = '#D9E2F2'; for (let y = 70; y < H; y += 52) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } c.strokeStyle = '#F4B4AB'; c.beginPath(); c.moveTo(110, 0); c.lineTo(110, H); c.stroke(); }
      c.restore();
    }
    function trazo(c, pts) {
      c.beginPath(); c.moveTo(pts[0], pts[1]);
      if (pts.length <= 4) { c.lineTo(pts[pts.length - 2] + .01, pts[pts.length - 1] + .01); return; }
      for (let i = 2; i < pts.length - 2; i += 2) { const mx = (pts[i] + pts[i + 2]) / 2, my = (pts[i + 1] + pts[i + 3]) / 2; c.quadraticCurveTo(pts[i], pts[i + 1], mx, my); }
      c.lineTo(pts[pts.length - 2], pts[pts.length - 1]);
    }
    function dibujar(c, it) {
      c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = c.fillStyle = it.c || '#1F2A44'; c.lineWidth = it.g || 3;
      if (it.k === 'lapiz') { trazo(c, it.pts); c.stroke(); }
      else if (it.k === 'marcador') { c.globalAlpha = .32; c.lineWidth = (it.g || 3) * 5 + 8; c.lineCap = 'butt'; trazo(c, it.pts); c.stroke(); }
      else if (it.k === 'goma') { c.globalCompositeOperation = 'destination-out'; c.lineWidth = (it.g || 3) * 6 + 14; trazo(c, it.pts); c.stroke(); }
      else if (it.k === 'linea' || it.k === 'flecha') {
        c.beginPath(); c.moveTo(it.x1, it.y1); c.lineTo(it.x2, it.y2); c.stroke();
        if (it.k === 'flecha') { const a = Math.atan2(it.y2 - it.y1, it.x2 - it.x1), l = 14 + it.g * 2.5; c.beginPath(); c.moveTo(it.x2, it.y2); c.lineTo(it.x2 - l * Math.cos(a - .45), it.y2 - l * Math.sin(a - .45)); c.moveTo(it.x2, it.y2); c.lineTo(it.x2 - l * Math.cos(a + .45), it.y2 - l * Math.sin(a + .45)); c.stroke(); }
      }
      else if (it.k === 'rect') { c.strokeRect(Math.min(it.x1, it.x2), Math.min(it.y1, it.y2), Math.abs(it.x2 - it.x1), Math.abs(it.y2 - it.y1)); }
      else if (it.k === 'elipse') { c.beginPath(); c.ellipse((it.x1 + it.x2) / 2, (it.y1 + it.y2) / 2, Math.abs(it.x2 - it.x1) / 2 + .1, Math.abs(it.y2 - it.y1) / 2 + .1, 0, 0, Math.PI * 2); c.stroke(); }
      else if (it.k === 'texto') { c.font = `500 ${it.tam}px Figtree, system-ui, sans-serif`; c.textBaseline = 'top'; String(it.t).split('\n').forEach((l, i) => c.fillText(l, it.x, it.y + i * it.tam * 1.25)); }
      c.restore();
    }
    function dibImg(c, it) {
      let im = imgs.get(it.id);
      if (!im) { im = new Image(); im.onload = pintar; im.src = it.src; imgs.set(it.id, im); }
      if (im.complete && im.naturalWidth) { c.save(); c.shadowColor = 'rgba(15,23,42,.18)'; c.shadowBlur = 18; c.shadowOffsetY = 6; c.drawImage(im, it.x, it.y, it.w, it.h); c.restore(); }
    }
    function dibPlantilla(c, it) {
      c.save(); c.strokeStyle = c.fillStyle = '#475569'; c.lineWidth = 2; c.font = '500 18px Figtree, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'top';
      const flecha = (x, y, a) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x - 14 * Math.cos(a - .4), y - 14 * Math.sin(a - .4)); c.moveTo(x, y); c.lineTo(x - 14 * Math.cos(a + .4), y - 14 * Math.sin(a + .4)); c.stroke(); };
      if (it.tipo === 'ejes') {
        const cx = it.x + it.w / 2, cy = it.y + it.h / 2, paso = 50;
        c.strokeStyle = '#E2E8F0'; c.lineWidth = 1;
        for (let x = cx % paso; x <= it.x + it.w; x += paso) if (x >= it.x) { c.beginPath(); c.moveTo(x, it.y); c.lineTo(x, it.y + it.h); c.stroke(); }
        for (let y = cy % paso; y <= it.y + it.h; y += paso) if (y >= it.y) { c.beginPath(); c.moveTo(it.x, y); c.lineTo(it.x + it.w, y); c.stroke(); }
        c.strokeStyle = '#475569'; c.lineWidth = 2.2;
        c.beginPath(); c.moveTo(it.x, cy); c.lineTo(it.x + it.w, cy); c.moveTo(cx, it.y + it.h); c.lineTo(cx, it.y); c.stroke();
        flecha(it.x + it.w, cy, 0); flecha(cx, it.y, -Math.PI / 2);
        for (let i = -Math.floor(it.w / 2 / paso) + 1; i < it.w / 2 / paso; i++) { if (!i) continue; const x = cx + i * paso; c.beginPath(); c.moveTo(x, cy - 6); c.lineTo(x, cy + 6); c.stroke(); c.fillText(i, x, cy + 10); }
        c.textAlign = 'right'; c.textBaseline = 'middle';
        for (let j = -Math.floor(it.h / 2 / paso) + 1; j < it.h / 2 / paso; j++) { if (!j) continue; const y = cy - j * paso; c.beginPath(); c.moveTo(cx - 6, y); c.lineTo(cx + 6, y); c.stroke(); c.fillText(j, cx - 10, y); }
        c.font = 'italic 600 22px Figtree, system-ui, sans-serif'; c.textAlign = 'left'; c.fillText('x', it.x + it.w - 18, cy - 22); c.fillText('y', cx + 14, it.y + 12); c.textAlign = 'right'; c.fillText('0', cx - 8, cy + 16);
      } else {
        const y = it.y + it.h / 2, n = 10, paso = it.w / (2 * n + 2);
        c.lineWidth = 2.2; c.beginPath(); c.moveTo(it.x, y); c.lineTo(it.x + it.w, y); c.stroke(); flecha(it.x + it.w, y, 0); flecha(it.x, y, Math.PI);
        for (let i = -n; i <= n; i++) { const x = it.x + paso * (i + n + 1); c.beginPath(); c.moveTo(x, y - (i % 5 ? 7 : 11)); c.lineTo(x, y + (i % 5 ? 7 : 11)); c.stroke(); c.fillText(i, x, y + 16); }
      }
      c.restore();
    }

    // ---------- Ratón, dedo o lápiz ----------
    // Solo cuenta el dedo que empezó el trazo; y si se usa un lápiz (Apple Pencil, S Pen), la palma y los dedos no pintan
    let puntero = null, conLapiz = false;
    const capturar = e => { puntero = e.pointerId; try { hoja.setPointerCapture(e.pointerId); } catch (x) {} };
    function abajo(e) {
      if (e.button > 0 || e.target.closest('.pz-texto')) return;
      if (e.pointerType === 'pen') conLapiz = true;
      if (actual || (conLapiz && e.pointerType === 'touch' && !['laser', 'texto'].includes(herr))) return;
      const [x, y] = pos(e);
      if (herr === 'laser') { actual = { laser: true }; capturar(e); laserPunto([x, y]); return; }
      if (!puedoAvisar()) return;
      if (herr === 'texto') { e.preventDefault(); return; } // se abre en el clic: si no, el iPhone no saca el teclado
      cerrarTexto(true);
      capturar(e);
      const id = rnd(8);
      if (['lapiz', 'marcador', 'goma'].includes(herr)) {
        actual = { id, autor: YO.id, k: herr, c: color, g: grosor, pts: [x, y] }; pagina().push(actual); pendientes = [];
        enviar({ op: 'pz-ini', pag: st.pag, it: actual }); tocar(); pintar();
      } else actual = { id, autor: YO.id, k: herr, c: color, g: grosor, x1: x, y1: y, x2: x, y2: y, forma: true };
    }
    function ponerTexto(e) {
      if (herr !== 'texto' || e.target.closest('.pz-texto') || !puedo()) return;
      if (textoAbierto) { cerrarTexto(true); return; }
      const [x, y] = pos(e); abrirTexto(x, y);
    }
    function mueve(e) {
      if (actual && e.pointerId !== puntero) return;
      if (herr === 'laser' && (actual || e.pointerType === 'mouse')) { laserPunto(pos(e)); return; }
      if (!actual || actual.laser) return;
      let evs = e.getCoalescedEvents ? e.getCoalescedEvents() : []; if (!evs.length) evs = [e]; // algunos navegadores (Safari) devuelven la lista vacía
      if (actual.forma) { const [x, y] = pos(evs[evs.length - 1] || e); actual.x2 = x; actual.y2 = y; if (e.shiftKey && actual.k !== 'flecha' && actual.k !== 'linea') { const d = Math.max(Math.abs(x - actual.x1), Math.abs(y - actual.y1)); actual.x2 = actual.x1 + Math.sign(x - actual.x1) * d; actual.y2 = actual.y1 + Math.sign(y - actual.y1) * d; } vistaPrevia(); return; }
      for (const ev of evs) { const [x, y] = pos(ev); const n = actual.pts.length; if (Math.hypot(x - actual.pts[n - 2], y - actual.pts[n - 1]) < 1.2) continue; actual.pts.push(x, y); pendientes.push(x, y); }
      pintar();
      const ahora = performance.now();
      if (pendientes.length && ahora - flushT > (dcAbierto() ? 40 : 160)) { flushT = ahora; enviar({ op: 'pz-mas', pag: st.pag, id: actual.id, pts: pendientes }); pendientes = []; }
    }
    function arriba(e) {
      if (!actual || (e && e.pointerId !== puntero)) return;
      if (actual.laser) { actual = null; return; }
      if (actual.forma) {
        delete actual.forma; cctx.setTransform(1, 0, 0, 1, 0, 0); cctx.clearRect(0, 0, capa.width, capa.height);
        if (Math.hypot(actual.x2 - actual.x1, actual.y2 - actual.y1) > 4) { pagina().push(actual); enviar({ op: 'pz-poner', pag: st.pag, it: actual }); hecho(actual); }
      } else {
        if (pendientes.length) enviar({ op: 'pz-mas', pag: st.pag, id: actual.id, pts: pendientes });
        pendientes = []; enviar({ op: 'pz-fin', pag: st.pag, id: actual.id }); hecho(actual);
      }
      actual = null; pintar();
    }
    function hecho(it) { mios.push({ pag: st.pag, id: it.id }); if (mios.length > 300) mios.shift(); rehacer = []; tocar(); pintar(); }
    function vistaPrevia() { const k = escala * dpr; cctx.setTransform(1, 0, 0, 1, 0, 0); cctx.clearRect(0, 0, capa.width, capa.height); cctx.setTransform(k, 0, 0, k, 0, 0); dibujar(cctx, actual); pintarLaser(true); }

    // ---------- Puntero láser (no se queda en la pizarra) ----------
    let laserT = 0, laserAnim = false;
    function laserPunto(p) {
      if (p) laser.yo.push({ x: p[0], y: p[1], t: performance.now() });
      const ahora = performance.now();
      if (p && ahora - laserT > (dcAbierto() ? 35 : 150)) { laserT = ahora; enviar({ op: 'pz-laser', x: p[0], y: p[1] }); }
      animarLaser();
    }
    function animarLaser() { if (laserAnim) return; laserAnim = true; requestAnimationFrame(function paso() { const sigue = pintarLaser(); if (sigue) requestAnimationFrame(paso); else laserAnim = false; }); }
    function pintarLaser(conPrevia) {
      const ahora = performance.now(), k = escala * dpr;
      if (!conPrevia) { cctx.setTransform(1, 0, 0, 1, 0, 0); cctx.clearRect(0, 0, capa.width, capa.height); if (actual && actual.forma) { cctx.setTransform(k, 0, 0, k, 0, 0); dibujar(cctx, actual); } }
      let vivos = false;
      [['yo', '#FF3B30'], ['otro', '#FF3B30']].forEach(([q, col]) => {
        const l = laser[q] = laser[q].filter(p => ahora - p.t < 900); if (!l.length) return; vivos = true;
        cctx.setTransform(k, 0, 0, k, 0, 0); cctx.lineCap = cctx.lineJoin = 'round';
        for (let i = 1; i < l.length; i++) { const a = 1 - (ahora - l[i].t) / 900; cctx.strokeStyle = `rgba(255,59,48,${(a * .55).toFixed(3)})`; cctx.lineWidth = 7 * a + 2; cctx.beginPath(); cctx.moveTo(l[i - 1].x, l[i - 1].y); cctx.lineTo(l[i].x, l[i].y); cctx.stroke(); }
        const u = l[l.length - 1], a = 1 - (ahora - u.t) / 900;
        cctx.shadowColor = col; cctx.shadowBlur = 16; cctx.fillStyle = `rgba(255,59,48,${a.toFixed(3)})`; cctx.beginPath(); cctx.arc(u.x, u.y, 9, 0, Math.PI * 2); cctx.fill(); cctx.shadowBlur = 0;
      });
      return vivos;
    }

    // ---------- Texto ----------
    function abrirTexto(x, y) {
      const t = document.createElement('textarea'); t.className = 'pz-texto'; t.rows = 1; t.spellcheck = false; t.dataset.x = x; t.dataset.y = y;
      t.placeholder = 'Escribe…'; t.style.color = color; hoja.appendChild(t); textoAbierto = t; colocarTexto();
      t.addEventListener('input', () => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; t.style.width = 'auto'; t.style.width = Math.max(120, t.scrollWidth + 8) + 'px'; });
      t.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); cerrarTexto(true); } else if (e.key === 'Escape') cerrarTexto(false); });
      t.addEventListener('blur', () => setTimeout(() => { if (textoAbierto === t && document.activeElement !== t && !document.activeElement.closest('#pzSimbolos')) cerrarTexto(true); }, 120));
      t.focus(); setTimeout(() => { if (textoAbierto === t) t.focus(); }, 0);
    }
    const tamTexto = () => ({ 3: 30, 6: 42, 12: 60 }[grosor] || 34);
    function colocarTexto() { const t = textoAbierto; t.style.left = (+t.dataset.x * escala) + 'px'; t.style.top = (+t.dataset.y * escala) + 'px'; t.style.fontSize = (tamTexto() * escala) + 'px'; }
    function insertar(s) { const t = textoAbierto; const a = t.selectionStart, b = t.selectionEnd; t.value = t.value.slice(0, a) + s + t.value.slice(b); t.selectionStart = t.selectionEnd = a + s.length; t.focus(); t.dispatchEvent(new Event('input')); }
    function cerrarTexto(guardar) {
      const t = textoAbierto; if (!t) return; textoAbierto = null;
      const txt = t.value.replace(/\s+$/, ''); t.remove();
      if (guardar && txt) { const it = { id: rnd(8), autor: YO.id, k: 'texto', x: +t.dataset.x, y: +t.dataset.y, t: txt.slice(0, 2000), c: color === '#FFFFFF' ? '#1F2A44' : color, tam: tamTexto() }; pagina().push(it); enviar({ op: 'pz-poner', pag: st.pag, it }); hecho(it); }
    }

    // ---------- Imágenes y plantillas ----------
    function ponerImagen(file) {
      if (!puedoAvisar()) return;
      if (!file || !/^image\//.test(file.type)) return avisito('Eso no es una imagen.');
      const noVa = () => avisito('No hemos podido abrir esa foto. Prueba con una JPG o PNG.');
      const r = new FileReader(); r.onerror = noVa;
      r.onload = () => {
        const im = new Image(); im.onerror = noVa;
        im.onload = () => {
          const max = 1400, k = Math.min(1, max / Math.max(im.width, im.height));
          const c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
          const cx = c.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, c.width, c.height); cx.drawImage(im, 0, 0, c.width, c.height); // lo transparente, en blanco
          const src = c.toDataURL('image/jpeg', .82), f = Math.min(W * .7 / c.width, H * .78 / c.height, 1.4);
          const w = r1(c.width * f), h = r1(c.height * f);
          const it = { id: rnd(8), autor: YO.id, k: 'img', x: r1((W - w) / 2), y: r1((H - h) / 2), w, h, src };
          pagina().push(it); enviar({ op: 'pz-poner', pag: st.pag, it }); hecho(it); elegir('lapiz');
          avisito('Imagen puesta en la pizarra: ya podéis escribir encima.');
        };
        im.src = r.result;
      };
      r.readAsDataURL(file);
    }
    function plantilla(tipo) {
      if (!puedoAvisar()) return;
      const it = tipo === 'ejes' ? { id: rnd(8), autor: YO.id, k: 'plantilla', tipo, x: 400, y: 100, w: 800, h: 800 } : { id: rnd(8), autor: YO.id, k: 'plantilla', tipo, x: 150, y: 420, w: 1300, h: 160 };
      pagina().push(it); enviar({ op: 'pz-poner', pag: st.pag, it }); hecho(it);
    }

    // ---------- Deshacer, páginas, fondo, borrar, descargar, permiso ----------
    function quitar(pag, id) { const p = pagina(pag), i = p.findIndex(x => x.id === id); if (i < 0) return null; const [it] = p.splice(i, 1); imgs.delete(id); return it; }
    function deshacer() {
      if (!puedoAvisar()) return;
      for (let i = mios.length - 1; i >= 0; i--) { if (mios[i].pag !== st.pag) continue; const a = mios.splice(i, 1)[0], it = quitar(a.pag, a.id); if (it) { rehacer.push({ pag: a.pag, it }); enviar({ op: 'pz-quitar', pag: a.pag, id: a.id }); tocar(); pintar(); return; } }
    }
    function rehacerUno() {
      if (!puedoAvisar()) return;
      for (let i = rehacer.length - 1; i >= 0; i--) { if (rehacer[i].pag !== st.pag) continue; const a = rehacer.splice(i, 1)[0]; pagina(a.pag).push(a.it); mios.push({ pag: a.pag, id: a.it.id }); enviar({ op: 'pz-poner', pag: a.pag, it: a.it }); tocar(); pintar(); return; }
    }
    function irPagina(n, mio) { if (n < 0 || n >= st.paginas.length) return; cerrarTexto(true); st.pag = n; if (mio) enviar({ op: 'pz-pag', n }); pintar(); }
    function nuevaPagina() { if (!puedoAvisar()) return; st.paginas.push([]); tocar(); enviar({ op: 'pz-nueva' }); irPagina(st.paginas.length - 1, true); avisito(`Página ${st.paginas.length}`); }
    function cambiarFondo() { if (!puedoAvisar()) return; st.fondo = { liso: 'cuadricula', cuadricula: 'pautas', pautas: 'liso' }[st.fondo]; tocar(); enviar({ op: 'pz-fondo', f: st.fondo }); pintar(); }
    let borrarT = 0;
    function borrarPagina(b) {
      if (!puedoAvisar()) return;
      if (Date.now() - borrarT > 3000) { borrarT = Date.now(); b.classList.add('aviso'); avisito('Pulsa otra vez la papelera para borrar toda la página'); setTimeout(() => b.classList.remove('aviso'), 3000); return; }
      borrarT = 0; b.classList.remove('aviso'); st.paginas[st.pag] = []; mios = mios.filter(a => a.pag !== st.pag); rehacer = rehacer.filter(a => a.pag !== st.pag); tocar(); enviar({ op: 'pz-limpiar', pag: st.pag }); pintar();
    }
    function descargar() {
      const k = 1.5, c = document.createElement('canvas'), t = document.createElement('canvas'); c.width = t.width = W * k; c.height = t.height = H * k;
      pintarYa(c.getContext('2d'), t.getContext('2d'), c.width, c.height, k);
      const f = new Date(), nombre = `pizarra-clasuno-${f.toISOString().slice(0, 10)}-pagina-${st.pag + 1}.png`;
      c.toBlob(b => guardarArchivo(b, nombre).then(ok => { if (ok) avisito('Pizarra guardada: ' + nombre); }).catch(e => avisito(e.message)), 'image/png');
    }
    function alternarPermiso() { st.libre = !st.libre; enviar({ op: 'pz-permiso', libre: st.libre }); pintarPermiso(); avisito(st.libre ? 'El alumno ya puede dibujar en la pizarra' : 'Pizarra bloqueada: solo dibujas tú'); }

    // ---------- Lo que llega de la otra persona ----------
    function buscar(pag, id) { return pagina(pag).find(x => x.id === id); }
    function recibir(m) {
      switch (m.op) {
        case 'pz-ini': if (!buscar(m.pag, m.it.id)) pagina(m.pag).push(m.it); break;
        case 'pz-mas': { const it = buscar(m.pag, m.id); if (it && it.pts) it.pts.push(...m.pts); break; }
        case 'pz-fin': break;
        case 'pz-poner': if (!buscar(m.pag, m.it.id)) pagina(m.pag).push(m.it); break;
        case 'pz-quitar': quitar(m.pag, m.id); break;
        case 'pz-limpiar': st.paginas[m.pag] = []; mios = mios.filter(a => a.pag !== m.pag); break;
        case 'pz-pag': pagina(m.n); irPagina(m.n, false); return;
        case 'pz-nueva': st.paginas.push([]); break;
        case 'pz-fondo': st.fondo = m.f; break;
        case 'pz-laser': laser.otro.push({ x: m.x, y: m.y, t: performance.now() }); animarLaser(); return;
        case 'pz-permiso': if (YO.rol !== 'profe') { const antes = st.libre; st.libre = !!m.libre; pintarPermiso(); if (antes !== st.libre && conectadoUnaVez) avisito(st.libre ? 'Ya puedes dibujar en la pizarra' : 'El profe ha bloqueado la pizarra: puedes usar el puntero láser'); } return;
        // Al conectar: quien tenga la pizarra más reciente se la pasa al otro
        case 'pz-resumen': if (cuantos() > 0 && cambio > (m.t || 0)) enviar({ op: 'pz-estado', pz: { fondo: st.fondo, pag: st.pag, paginas: st.paginas }, t: cambio }); return;
        case 'pz-estado': {
          // Tras un corte llega la pizarra del otro: lo que dibujaste mientras tanto y no está en ella se vuelve a poner y se le manda
          const rescate = m.local || m.nueva ? [] : mios.filter(a => !((m.pz.paginas || [])[a.pag] || []).some(x => x.id === a.id)).map(a => ({ pag: a.pag, it: buscar(a.pag, a.id) })).filter(x => x.it);
          recibida = true; st.fondo = m.pz.fondo; st.paginas = m.pz.paginas.length ? m.pz.paginas : [[]]; st.pag = Math.min(m.pz.pag || 0, st.paginas.length - 1); imgs.clear(); cambio = m.t || Date.now();
          rescate.forEach(r => { while (st.paginas.length <= r.pag) st.paginas.push([]); st.paginas[r.pag].push(r.it); enviar({ op: 'pz-poner', pag: r.pag, it: r.it }); });
          mios = mios.filter(a => (st.paginas[a.pag] || []).some(x => x.id === a.id)); rehacer = []; break; }
        default: return;
      }
      if (m.op !== 'pz-fin') tocar();
      pintar();
    }
    // ---------- Guardar y retomar (clases de verdad) ----------
    const exportar = () => ({ fondo: st.fondo, paginas: st.paginas });
    // Pone una pizarra guardada (t = cuándo se cambió por última vez) y, si se pide, se la pasa a la otra persona
    function cargar(pz, t, avisarOtro) {
      if (!pz || !Array.isArray(pz.paginas)) return;
      cerrarTexto(false);
      recibir({ op: 'pz-estado', pz: { fondo: pz.fondo || 'cuadricula', pag: 0, paginas: pz.paginas }, t, local: true });
      mios = []; rehacer = []; cambio = t || Date.now();
      if (avisarOtro) enviar({ op: 'pz-estado', pz: { fondo: st.fondo, pag: st.pag, paginas: st.paginas }, t: cambio, nueva: true });
    }
    // Junta una pizarra guardada con lo que se haya dibujado mientras llegaba: página a página, sin repetir ni perder nada
    function juntar(pz, t, avisarOtro) {
      const ahora = st.paginas, n = Math.max(ahora.length, pz.paginas.length);
      const paginas = Array.from({ length: n }, (_, i) => { const a = pz.paginas[i] || [], ids = new Set(a.map(x => x.id)); return [...a, ...(ahora[i] || []).filter(x => !ids.has(x.id))]; });
      const m = mios.slice(); cargar({ fondo: pz.fondo, paginas }, Math.max(t || 0, Date.now()), avisarOtro); mios = m; pintar();
    }
    // Una imagen JPEG de cada página con algo (para verla en el panel). max: cuántas páginas como mucho.
    async function fotos(ancho = 1200, max = 40, calidad = .74) {
      await Promise.all(st.paginas.flat().filter(it => it.k === 'img').map(it => new Promise(ok => {
        let im = imgs.get(it.id); if (!im) { im = new Image(); im.src = it.src; imgs.set(it.id, im); }
        if (im.complete && im.naturalWidth) return ok();
        im.addEventListener('load', ok, { once: true }); im.addEventListener('error', ok, { once: true }); setTimeout(ok, 3000);
      })));
      const k = ancho / W, c = document.createElement('canvas'), t = document.createElement('canvas');
      c.width = t.width = ancho; c.height = t.height = Math.round(H * k);
      const res = [];
      st.paginas.forEach((p, n) => { if (!p.length || res.length >= max) return; pintarYa(c.getContext('2d'), t.getContext('2d'), c.width, c.height, k, n); res.push(c.toDataURL('image/jpeg', calidad)); });
      return res;
    }

    return { iniciar, ajustar, recibir, cuantos, exportar, cargar, juntar, recibida: () => recibida, fotos, cambio: () => cambio, libre: () => st.libre, depurar: () => ({ pag: st.pag, paginas: st.paginas.map(p => p.map(i => i.k + ":" + i.id)), mios, rehacer: rehacer.length }) };
  })();

  /* ---------- Pizarra guardada (solo en clases de verdad, no en la sala de prueba) ----------
     Se guarda sola cada 15 segundos si ha cambiado, y al salir (supabase/13-ranking-pizarras.sql). Con el profe en la sala,
     guarda el profe. Al volver a entrar a la misma clase se recupera; en una clase nueva, el profe puede retomar
     la pizarra de la clase anterior con ese alumno. La familia la ve después en su panel (Informes). */
  let cargaLista = false; // hasta saber si hay una pizarra guardada no se guarda nada: taparía la que hubiera
  let guardadoT = 0, guardando = false, avisoGuardado = false, avisoGrande = false;
  async function guardarPizarra(forzar) {
    if (DEMO || !CLASE.fila || !cargaLista || guardando || !PZ.cuantos() || PZ.cambio() <= guardadoT) return;
    if (!forzar && YO.rol !== 'profe' && otro) return;
    guardando = true; const t = PZ.cambio();
    try {
      const imagenes = await PZ.fotos(1200), [mini] = await PZ.fotos(360, 1, .7);
      await SUPA.guardarPizarra(CLASE.fila.id, PZ.exportar(), imagenes, mini || null);
      guardadoT = t;
      if (!avisoGuardado) { avisoGuardado = true; avisito(YO.rol === 'profe' ? 'La pizarra se guarda sola: en la próxima clase con este alumno podrás retomarla.' : 'La pizarra se guarda sola: después la tenéis en vuestro panel.'); }
    } catch (e) { console.warn('No se ha podido guardar la pizarra:', e.message || e); if (e.code === 'PGRST202' || e.code === '42P01') CLASE.fila = null; // aún no está el SQL 13
      // Demasiado grande: no se reintenta cada 15 s con lo mismo (se probará otra vez cuando cambie algo) y se avisa una vez
      if (/demasiado grande/i.test(e.message || '')) { guardadoT = t; if (!avisoGrande) { avisoGrande = true; avisito('La pizarra es demasiado grande para guardarla. Borra alguna foto o página y se guardará sola.'); } }
    }
    finally { guardando = false; }
  }
  async function cargarGuardada(c = CLASE.fila) {
    try {
      let propia;
      try { propia = await SUPA.pizarraDe(c.id); }
      catch (e) {
        if (e.code === 'PGRST205' || e.code === '42P01') { CLASE.fila = null; return; } // aún no está el SQL 13
        if (!$('#sala').hidden) setTimeout(() => cargarGuardada(c), 5000); // sin conexión: se vuelve a probar, y mientras no se guarda encima
        return;
      }
      cargaLista = true;
      if (propia && propia.contenido && Array.isArray(propia.contenido.paginas)) {
        // Si la otra persona ya nos ha pasado la pizarra en directo, esa manda
        if (PZ.recibida()) return;
        if (PZ.cuantos()) return PZ.juntar(propia.contenido, Date.parse(propia.actualizada), !!otro);
        PZ.cargar(propia.contenido, Date.parse(propia.actualizada), !!otro); guardadoT = PZ.cambio();
        return;
      }
      if (YO.rol !== 'profe') return;
      const ant = await SUPA.ultimaPizarra(c);
      if (!ant || !ant.contenido || !(ant.contenido.paginas || []).some(p => p && p.length)) return;
      const b = $('#pzRetomar'), f = new Date(ant.actualizada).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', ''), n = ant.n_paginas || 1;
      b.innerHTML = `<span>En la clase del ${esc(f)} con ${esc(c.alumno || 'este alumno')} dejasteis ${n} ${n === 1 ? 'página' : 'páginas'} en la pizarra.</span>
        <button type="button" class="pz-retomar-si" data-retomar>Retomar donde lo dejamos</button><button type="button" class="pz-b" data-cerrar title="Empezar en blanco" aria-label="Empezar en blanco">${ico('cerrar')}</button>`;
      b.hidden = false;
      b.onclick = e => {
        if (e.target.closest('[data-retomar]')) {
          if (PZ.cuantos() && !confirm('Lo que hay ahora en la pizarra se cambiará por la de la clase anterior. ¿Seguir?')) return;
          PZ.cargar(ant.contenido, Date.now(), true); b.hidden = true; avisito('Pizarra de la clase anterior recuperada');
        } else if (e.target.closest('[data-cerrar]')) b.hidden = true;
      };
    } catch (e) { console.warn('No se ha podido cargar la pizarra guardada:', e.message || e); }
  }

  if (LOCAL) window.__clase = { PZ, enviar, guardarPizarra, cargarGuardada, estado: () => ({ otro, dc: dc && dc.readyState, pc: pc && pc.connectionState, videoFallo }) }; // solo para probar en local

  // ---------- Arranque ----------
  (async () => {
    montarControles();
    let ok = false;
    try { ok = await preparar(); } catch (e) { console.error(e); aviso('Algo ha fallado', 'No hemos podido preparar la sala. Vuelve a cargar la página.', '<button class="boton" onclick="location.reload()">Volver a cargar</button>'); }
    if (ok) pantallaEspera();
  })();
})();
