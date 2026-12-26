/* ==========================================================
   ClasUno Kids · Juegos de Uno (juegos.html)
   El niño elige curso y asignatura; Uno le lleva por una serie de 5 juegos (un camino con estrellas).
   Uno explica cada juego, lee en voz alta (se puede quitar), anima y, si se falla, explica la respuesta.
   El contenido está en assets/juegos-datos.js. El progreso se guarda en este dispositivo (localStorage «juegos-uno»):
   no hace falta cuenta ni se manda nada a ningún sitio.
   ========================================================== */
(() => {
  const $ = s => document.querySelector(s);
  const J = window.JUEGOS_DATOS, { mezcla } = J;
  const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const azar = l => l[Math.floor(Math.random() * l.length)];
  const espera = ms => new Promise(r => setTimeout(r, ms));

  // ---------- Pantalla completa ----------
  // La página ya va sin cabecera ni menús (<html class="jg-inmersivo">, juegos.css). Además:
  // · En la web se pide la pantalla completa del navegador al primer toque (sin un toque el navegador no deja).
  //   Si el niño sale con Esc o el gesto de atrás, no se le vuelve a meter. En el iPhone Safari no la permite: se queda sin menús.
  // · En la app (Capacitor) se esconde la barra de estado; nativo.js la vuelve a enseñar en las demás páginas.
  // · El botón ✕ de arriba a la derecha sale de los juegos (en mitad de una partida pregunta antes).
  const html = document.documentElement;
  const NATIVA = !!(window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform());
  const barraNativa = ver => { try { const S = Capacitor.Plugins.StatusBar; if (S) (ver ? S.show() : S.hide()).catch(() => {}); } catch (e) {} };
  const enPC = () => document.fullscreenElement || document.webkitFullscreenElement;
  let pcFuera = false, saliendo = false;
  function entrarPC() {
    if (NATIVA) return barraNativa(false);
    if (enPC() || pcFuera) return;
    const f = html.requestFullscreen || html.webkitRequestFullscreen; if (!f) return;
    try { const r = f.call(html, { navigationUI: 'hide' }); if (r && r.catch) r.catch(() => {}); } catch (e) {}
  }
  if (NATIVA) barraNativa(false);
  const alTocar = e => { if (!e.target.closest || !e.target.closest('.jg-salir, .jg-seguro')) entrarPC(); };
  document.addEventListener('click', alTocar, true); document.addEventListener('keydown', alTocar, true);
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(ev => document.addEventListener(ev, () => { if (!enPC() && !saliendo) pcFuera = true; }));
  // ¿Seguro? Solo si está en mitad de una partida
  const seguro = () => new Promise(ok => {
    const d = document.createElement('div'); d.className = 'jg-seguro'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
    d.innerHTML = `<div><div class="e" aria-hidden="true">🦉</div><p>¿Seguro que quieres salir? Se perderá esta partida.</p><div class="botones"><button type="button" class="boton" data-s="no">Seguir jugando</button><button type="button" class="boton sec" data-s="si">Salir</button></div></div>`;
    document.body.appendChild(d); d.querySelector('[data-s="no"]').focus();
    const fin = v => { d.remove(); document.removeEventListener('keydown', tecla, true); ok(v); };
    const tecla = e => { if (e.key === 'Escape') { e.preventDefault(); fin(false); } };
    document.addEventListener('keydown', tecla, true);
    d.addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) fin(b.dataset.s === 'si'); else if (e.target === d) fin(false); });
  });
  async function salir() {
    if (document.body.dataset.jugando && !(await seguro())) return;
    saliendo = true;
    try { if (enPC()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) {}
    if (NATIVA) barraNativa(true);
    // Vuelve a la página de la que venía (si era de ClasUno); si no, a ClasUno Kids
    let vuelve = false; try { const u = new URL(document.referrer); vuelve = u.origin === location.origin && !/juegos\.html$/.test(u.pathname); } catch (e) {}
    if (vuelve && history.length > 1) history.back(); else location.href = 'kids.html';
  }
  document.body.insertAdjacentHTML('beforeend', `<button type="button" class="jg-salir" id="jgSalir" aria-label="Salir de los juegos" title="Salir de los juegos"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg><span>Salir</span></button>`);
  document.getElementById('jgSalir').addEventListener('click', salir);

  // ---------- Lo que se guarda en el dispositivo ----------
  const CLAVE = 'juegos-uno';
  // xp, racha y album son de todos los cursos: { xp: 1234, racha: {dia:'2026-12-2', n:3}, album: { Despiste: {v:2, jefe:true, m:{aspecto}} } }
  let EST = { curso: 0, nombre: '', sonido: true, prog: {}, xp: 0, racha: {}, album: {} };
  try { EST = { ...EST, ...JSON.parse(localStorage.getItem(CLAVE) || '{}') }; } catch (e) {}
  const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(EST)); } catch (e) {} };
  // Si la familia tiene cuenta con un hijo en Primaria, ese curso sale ya elegido
  if (!EST.curso) { try { const s = U.sesion(); const h = ((s && s.hijos) || []).find(x => /Primaria/.test(x.curso || '')); if (h) { EST.curso = parseInt(h.curso, 10) || 0; if (!EST.nombre) EST.nombre = h.nombre || ''; } } catch (e) {} }
  const progDe = asig => EST.prog[`${EST.curso}-${asig}`] || [];
  const estrellasAsig = asig => progDe(asig).reduce((s, x) => s + (x || 0), 0);

  // ---------- Nivel del jugador: los puntos de todos los juegos suman experiencia ----------
  const TITULOS = ['Aprendiz', 'Explorador', 'Aventurero', 'Valiente', 'Héroe', 'Superhéroe', 'Campeón', 'Maestro', 'Gran maestro', 'Leyenda'];
  const xpPara = n => 500 * n * (n + 1); // puntos totales para pasar del nivel n al n+1 (1.000, 3.000, 6.000, 10.000…)
  const nivelDe = xp => { let n = 1; while (xp >= xpPara(n)) n++; return n; };
  const tituloDe = n => TITULOS[Math.min(n, TITULOS.length) - 1];
  const fraccionNivel = xp => { const n = nivelDe(xp), a = xpPara(n - 1), b = xpPara(n); return (xp - a) / (b - a); };

  // ---------- Racha: días seguidos jugando (se apunta al terminar un juego) ----------
  const diaDe = d => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  const ayer = () => { const d = new Date(); d.setDate(d.getDate() - 1); return diaDe(d); };
  const rachaViva = () => { const r = EST.racha || {}; return r.dia === diaDe(new Date()) || r.dia === ayer() ? r.n || 0 : 0; };
  function apuntarDia() {
    const hoy = diaDe(new Date()), r = EST.racha || {};
    if (r.dia === hoy) return false;
    EST.racha = { dia: hoy, n: r.dia === ayer() ? (r.n || 0) + 1 : 1 };
    return true;
  }
  const albumN = () => Object.keys(EST.album || {}).length;

  // ---------- Sonidos (cortos y suaves) ----------
  let actx = null;
  function tono(notas) {
    if (!EST.sonido) return;
    try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) { return; }
    let t = actx.currentTime;
    notas.forEach(([f, d, tipo = 'sine', vol = .13]) => { const o = actx.createOscillator(), g = actx.createGain(); o.type = tipo; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(actx.destination); o.start(t); o.stop(t + d + .05); t += d * .7; });
  }
  const SON = { bien: () => tono([[660, .14], [880, .22]]), mal: () => tono([[220, .22, 'triangle', .12]]), pop: () => tono([[900 + Math.random() * 300, .09, 'sine', .1]]), carta: () => tono([[520, .06, 'triangle', .07]]),
    fin: () => tono([[523, .16], [659, .16], [784, .16], [1047, .4]]), clic: () => tono([[440, .05, 'triangle', .05]]),
    // El golpe suena más agudo cuanto más largo es el combo
    golpe: c => tono([[480 + Math.min(c, 10) * 45, .06, 'square', .05], [740 + Math.min(c, 10) * 60, .14, 'sine', .12]]),
    ko: () => tono([[392, .1, 'square', .06], [523, .1, 'square', .06], [659, .1, 'square', .06], [784, .34, 'square', .07]]),
    listo: () => tono([[988, .08, 'sine', .1], [1319, .08, 'sine', .1], [1976, .25, 'sine', .09]]),
    super: () => tono([[180, .1, 'sawtooth', .05], [260, .1, 'sawtooth', .05], [390, .1, 'sawtooth', .06], [620, .1, 'square', .06], [1040, .4, 'square', .07]]),
    nivel: () => tono([[523, .12], [659, .12], [784, .12], [1047, .18], [784, .1], [1047, .5]]) };
  const CB = window.JUEGOS_COMBATE;

  // ---------- Voz: solo para decir las palabras en inglés con acento inglés (en español no se lee nada en voz alta) ----------
  const VOZ = 'speechSynthesis' in window;
  let voces = []; const cargarVoces = () => { voces = VOZ ? speechSynthesis.getVoices() : []; }; cargarVoces(); if (VOZ) speechSynthesis.onvoiceschanged = cargarVoces;
  // Se elige la voz más natural que tenga cada aparato (antes, la primera que hubiera, que solía ser la más robótica):
  // las «Natural», «Neural», «Online», «Premium», «Mejorada», «Siri»… (Edge, Safari, Android) y las de Google (Chrome)
  // van primero; dentro de cada calidad, la de España (o la británica para el inglés).
  const puntosVoz = (v, idioma) => {
    const lang = (v.lang || '').replace('_', '-').toLowerCase(), n = v.name || '';
    const base = idioma === 'en' ? 'en' : 'es', propio = idioma === 'en' ? 'en-gb' : 'es-es';
    if (!lang.startsWith(base)) return -1;
    let p = lang === propio ? 20 : idioma === 'en' && lang === 'en-us' ? 10 : 5;
    if (/natural|neural|online|premium|enhanced|mejorad|siri|wavenet|journey|studio/i.test(n)) p += 100;
    else if (/network/i.test(n)) p += 70; // Android: las voces «-network» son las buenas
    else if (/^google/i.test(n)) p += 60;
    if (/helena|laura|pablo|hazel|george|susan|espeak|compact|eloquence|grandma|grandpa|bubbles|bad news|bells|boing|jester|organ|superstar|trinoids|whisper|wobble|zarvox|albert|fred|junior|ralph|rocko|shelley/i.test(n)) p -= 30; // las robóticas o de broma
    return Math.max(0, p); // si solo hay voces robóticas, se usa la mejor de ellas
  };
  const vozDe = idioma => { let mejor = null, max = -1; for (const v of voces) { const p = puntosVoz(v, idioma); if (p > max) { max = p; mejor = v; } } return max >= 0 ? mejor : null; };
  const paraLeer = t => String(t).replace(/<[^>]+>/g, ' ').replace(/\p{Extended_Pictographic}|️|‍/gu, '').replace(/×/g, ' por ').replace(/ : /g, ' entre ').replace(/−/g, ' menos ').replace(/ \+ /g, ' más ').replace(/%/g, ' por ciento')
    .replace(/²/g, ' al cuadrado').replace(/³/g, ' al cubo').replace(/⁴/g, ' elevado a cuatro').replace(/⁵/g, ' elevado a cinco').replace(/_+/g, ' ... ').replace(/\s+/g, ' ').trim();
  function hablar(texto, idioma = 'es') {
    if (idioma !== 'en') return; // en español Uno no lee: lo dice el bocadillo y ulula
    if (!VOZ || !EST.sonido || !texto) return;
    try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(idioma === 'en' ? String(texto).replace(/<[^>]+>/g, '') : paraLeer(texto)); u.lang = idioma === 'en' ? 'en-GB' : 'es-ES'; const v = vozDe(idioma); if (v) { u.voice = v; u.lang = v.lang; }
      // Sin subir el tono: al forzarlo, las voces buenas suenan a robot. Solo un pelín más despacio, para niños
      u.rate = idioma === 'en' ? .9 : .97; u.pitch = 1; speechSynthesis.speak(u); } catch (e) {}
  }

  // ---------- Uno no habla: ulula como un búho ----------
  // Lo que dice Uno (saludos, ánimos, «¡casi!»…) se escribe en el bocadillo y suena como un búho de verdad:
  // ululatos hechos al momento con Web Audio (sin archivos): tono casi puro que sube al empezar y cae al final,
  // un poco de soplido, un leve vibrato, el temblor del «huu-u-u» del cárabo y algo de eco de bosque.
  // La voz de hablar() queda solo para pronunciar el inglés de los juegos; las preguntas en español no se leen.
  let ruido = null, eco = null, frase = null;
  function salidaBuho() {
    if (eco) return eco;
    const entrada = actx.createGain(), ret = actx.createDelay(1), fb = actx.createGain(), filt = actx.createBiquadFilter(), mojado = actx.createGain();
    ret.delayTime.value = .14; fb.gain.value = .3; filt.type = 'lowpass'; filt.frequency.value = 1300; mojado.gain.value = .2;
    entrada.connect(actx.destination); entrada.connect(ret); ret.connect(filt); filt.connect(fb); fb.connect(ret); filt.connect(mojado); mojado.connect(actx.destination);
    return (eco = entrada);
  }
  function ruidoBlanco() {
    if (ruido) return ruido;
    const n = actx.sampleRate * 2, b = actx.createBuffer(1, n, actx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return (ruido = b);
  }
  // Un «huu»: f = tono, dur = segundos; sube/cae = cuánto sube al empezar y dónde acaba; temblor = Hz del trémolo final
  function huu(destino, t, f, dur, { sube = 1.06, cae = .88, temblor = 0, vol = .22 } = {}) {
    const fin = t + dur + .12, env = actx.createGain(), lp = actx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = f * 3; lp.Q.value = .5;
    env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(vol, t + Math.min(.07, dur * .3));
    env.gain.linearRampToValueAtTime(vol * .8, t + dur * .75); env.gain.exponentialRampToValueAtTime(.0001, fin);
    let sal = env;
    if (temblor) { // el «u-u-u» tembloroso del final
      const trem = actx.createGain(), lfoT = actx.createOscillator(), prof = actx.createGain();
      trem.gain.value = .7; lfoT.frequency.value = temblor; prof.gain.setValueAtTime(0, t); prof.gain.linearRampToValueAtTime(.3, t + dur * .6);
      lfoT.connect(prof); prof.connect(trem.gain); trem.connect(env); sal = trem; lfoT.start(t); lfoT.stop(fin);
    }
    lp.connect(sal); env.connect(destino);
    const vib = actx.createOscillator(); vib.frequency.value = 5 + Math.random() * 2; vib.start(t); vib.stop(fin);
    [[1, 1], [2, .1], [3, .03]].forEach(([k, g]) => { // el tono y dos armónicos muy suaves
      const o = actx.createOscillator(), og = actx.createGain(), vg = actx.createGain();
      o.frequency.setValueAtTime(f * .9 * k, t); o.frequency.linearRampToValueAtTime(f * sube * k, t + dur * .3); o.frequency.linearRampToValueAtTime(f * cae * k, t + dur);
      vg.gain.value = f * k * .012; vib.connect(vg); vg.connect(o.frequency);
      og.gain.value = g; o.connect(og); og.connect(lp); o.start(t); o.stop(fin);
    });
    const n = actx.createBufferSource(), bp = actx.createBiquadFilter(), ng = actx.createGain(); // soplido
    n.buffer = ruidoBlanco(); bp.type = 'bandpass'; bp.frequency.value = f * 1.5; bp.Q.value = .9; ng.gain.value = .09;
    n.connect(bp); bp.connect(ng); ng.connect(sal); n.start(t, Math.random()); n.stop(fin);
  }
  function callarBuho() { if (frase && actx) try { frase.gain.setTargetAtTime(0, actx.currentTime, .03); } catch (e) {} frase = null; }
  function ulular(texto, animo = '') {
    if (!EST.sonido) return;
    try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) { return; }
    try {
      callarBuho(); // si Uno ya estaba ululando, se corta para no amontonarse
      frase = actx.createGain(); frase.connect(salidaBuho());
      const limpio = paraLeer(texto || ''), pregunta = /^¿|\?\s*$/.test(limpio);
      const largo = Math.max(1, Math.min(4, Math.round(limpio.length / 25) + 1)), f = 470 * (.96 + Math.random() * .08), r = () => .9 + Math.random() * .2;
      let plan;
      if (animo === 'no') plan = [[.96, .16, .1], [.84, .6, 0, { sube: 1.02, cae: .74, temblor: 8 }]]; // «hu-huuu…» que cae: «vaya»
      else if (animo === 'salta') { // contento: ululatos cortos que van subiendo y uno final alegre
        plan = Array.from({ length: largo }, (_, i) => [1 + i * .05, .14 * r(), .07]);
        plan.push([1.08 + largo * .04, .34, 0, pregunta ? { sube: 1.02, cae: 1.16 } : { sube: 1.12, cae: .95 }]);
      } else { // tranquilo: el «hu… huu-u-u» clásico del búho
        plan = Array.from({ length: largo - 1 }, () => [1, .2 * r(), .16]);
        plan.push([1.02, .62, 0, pregunta ? { sube: 1, cae: 1.15 } : { temblor: 11 }]);
      }
      let t = actx.currentTime + .03;
      plan.forEach(([k, dur, hueco, opc]) => { huu(frase, t, f * k, dur, opc); t += dur + hueco; });
    } catch (e) {}
  }

  // ---------- Uno, el guía ----------
  const unoBtn = $('#uno'), boc = $('#bocadillo');
  UNO.vivo(unoBtn, { frases: [] });
  let ultimo = { t: '', voz: '', animo: '' };
  function decir(t, { voz, idioma = 'es', animo = '' } = {}) {
    boc.innerHTML = t; boc.classList.remove('nuevo'); void boc.offsetWidth; boc.classList.add('nuevo');
    ultimo = { t, voz: voz == null ? t : voz, animo };
    if (voz !== false) ulular(ultimo.voz, animo); // Uno ulula; el texto va en el bocadillo
    if (!quieto && animo) { unoBtn.classList.remove('uno-salta', 'uno-no'); void unoBtn.offsetWidth; unoBtn.classList.add(animo === 'no' ? 'uno-no' : 'uno-salta'); }
  }
  unoBtn.addEventListener('animationend', e => { if (e.animationName === 'unoNo') unoBtn.classList.remove('uno-no'); });
  unoBtn.addEventListener('click', () => { ulular(ultimo.voz || ultimo.t || '¡Hola!', ultimo.animo === 'no' ? '' : 'salta'); });
  const nombre = () => (EST.nombre ? ', ' + esc(EST.nombre) : '');
  const BIEN = ['¡Genial!', '¡Muy bien!', '¡Eso es!', '¡Bravo!', '¡Lo has clavado!', '¡Qué crack!', '¡Perfecto!', '¡Superbién!', '¡Correcto!'];
  const MAL = ['¡Casi! Prueba otra vez.', 'Uy, esa no. ¡Tú puedes!', 'Piénsalo un poquito más.', '¡Ánimo! Mira bien otra vez.'];

  // ---------- Confeti ----------
  function confeti() {
    if (quieto) return;
    const c = $('#confeti'), cols = ['var(--k-sol)', 'var(--k-coral)', 'var(--k-cielo)', 'var(--k-menta)', 'var(--k-lila)'];
    c.innerHTML = Array.from({ length: 70 }, () => `<i style="left:${Math.random() * 100}%;--c:${azar(cols)};--d:${(1.6 + Math.random() * 1.6).toFixed(2)}s;--r:${Math.round(Math.random() * 720 - 360)}deg;--x:${Math.round(Math.random() * 160 - 80)}px;animation-delay:${(Math.random() * .4).toFixed(2)}s;${Math.random() < .3 ? 'border-radius:50%;' : ''}"></i>`).join('');
    setTimeout(() => { c.innerHTML = ''; }, 3600);
  }

  // ---------- Pantallas ----------
  const pantalla = $('#pantalla'), barra = $('#barra');
  let limpiar = [];
  const alSalir = f => limpiar.push(f);
  function cambiar(html, barraHtml = '') {
    limpiar.forEach(f => { try { f(); } catch (e) {} }); limpiar = [];
    delete document.body.dataset.jugando; // jugar() lo vuelve a poner: el ✕ pregunta antes de salir de una partida
    callarBuho(); if (VOZ) try { speechSynthesis.cancel(); } catch (e) {}
    pantalla.innerHTML = html; barra.innerHTML = barraHtml;
    pantalla.classList.remove('entra'); void pantalla.offsetWidth; pantalla.classList.add('entra');
    pintarSonido();
  }
  const botonSonido = () => `<button type="button" class="jg-sonido" id="bSonido" aria-pressed="${EST.sonido}" title="${EST.sonido ? 'Quitar el sonido y la voz de Uno' : 'Poner el sonido y la voz de Uno'}">${EST.sonido ? '🔊' : '🔇'}<span class="oculto">Sonido</span></button>`;
  function pintarSonido() { const b = $('#bSonido'); if (b) b.onclick = () => { EST.sonido = !EST.sonido; guardar(); if (!EST.sonido) { callarBuho(); if (VOZ) speechSynthesis.cancel(); } b.outerHTML = botonSonido(); pintarSonido(); if (EST.sonido) decir('¡Ya te oigo! Y tú a mí.', { animo: 'salta' }); }; }
  const barraCon = (atras, txt) => `${atras ? `<button type="button" class="jg-atras" data-ir="${atras}">‹ <span>${atras === 'asignaturas' ? 'Asignaturas' : atras === 'inicio' ? 'Curso' : 'Mapa'}</span></button>` : '<span></span>'}<span class="jg-miga">${txt || ''}</span>${botonSonido()}`;
  barra.addEventListener('click', async e => { const b = e.target.closest('[data-ir]'); if (!b || (document.body.dataset.jugando && !(await seguro()))) return; SON.clic(); const d = b.dataset.ir; d === 'inicio' ? inicio() : d === 'asignaturas' ? asignaturas() : mapa(actual.asig); });
  let actual = { asig: null, i: 0 };

  // 1. ¿Qué curso haces?
  function inicio() {
    cambiar(`<div class="jg-hola">
        <p class="kicker">ClasUno Kids · Juegos de Uno</p>
        <h1>¡A jugar y aprender!</h1>
        <p class="suave">Juegos para repasar Mates, Lengua, Inglés y Ciencias de 1º a 6º de Primaria. Gratis y sin cuenta.</p>
        <label class="jg-nombre"><span>¿Cómo te llamas? <small>(si quieres)</small></span><input class="entrada" id="nombre" maxlength="20" autocomplete="off" value="${esc(EST.nombre)}" placeholder="Tu nombre"></label>
        <p class="jg-pregunta">¿En qué curso estás?</p>
        <div class="jg-cursos">${[1, 2, 3, 4, 5, 6].map(c => `<button type="button" class="jg-curso" data-c="${c}" aria-label="${c}º de Primaria" style="--c:${['var(--k-coral)', 'var(--k-sol)', 'var(--k-menta)', 'var(--k-cielo)', 'var(--k-lila)', 'var(--k-coral)'][c - 1]}" aria-pressed="${EST.curso === c}"><b>${c}º</b><small>Primaria</small></button>`).join('')}</div>
      </div>`, barraCon('', '') );
    decir(EST.curso ? `¡Hola otra vez${nombre()}! ¿Seguimos en ${EST.curso}º o cambias de curso?` : '¡Hola! Soy Uno. Dime en qué curso estás y jugamos.', { animo: 'salta' });
    $('#nombre').oninput = e => { EST.nombre = e.target.value.trim().slice(0, 20); guardar(); };
    pantalla.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { EST.curso = +b.dataset.c; guardar(); SON.bien(); const p = pendiente; pendiente = null; p ? mapa(p) : asignaturas(); });
  }

  // 2. ¿Qué asignatura?
  function asignaturas() {
    if (!EST.curso) return inicio();
    const nv = nivelDe(EST.xp || 0), racha = rachaViva();
    cambiar(`<div class="jg-titulo"><p class="kicker">${EST.curso}º de Primaria</p><h1>Elige asignatura</h1></div>
      <div class="jg-perfil">
        <div class="jg-nivel" title="Cada punto que ganas en los juegos suma para subir de nivel"><span class="jg-nivel-n" aria-hidden="true">${nv}</span><p><b>Nivel ${nv} · ${tituloDe(nv)}</b><span class="jg-xp"><i style="width:${Math.round(fraccionNivel(EST.xp || 0) * 100)}%"></i></span><small>${CB.fmt(EST.xp || 0)} / ${CB.fmt(xpPara(nv))} puntos</small></p></div>
        <div class="jg-racha ${racha ? 'si' : ''}" title="Días seguidos jugando"><span aria-hidden="true">🔥</span><p><b>${racha} ${racha === 1 ? 'día' : 'días'}</b><small>${racha ? 'seguidos' : 'de racha'}</small></p></div>
        <button type="button" class="jg-album-b" id="bAlbum"><span aria-hidden="true">📖</span><p><b>Álbum</b><small>${albumN()} de ${CB.NOMBRES.length}</small></p></button>
      </div>
      <div class="jg-asigs">${J.ASIGNATURAS.map(a => { const n = estrellasAsig(a.id); return `<button type="button" class="jg-asig" data-a="${a.id}" style="--c:${a.c}">
        <span class="jg-asig-e" aria-hidden="true">${a.e}</span><b>${a.nombre}</b><small>${n ? `⭐ ${n} de 15` : '5 juegos'}</small>${n >= 15 ? '<span class="jg-copa" title="¡Todo con 3 estrellas!">🏆</span>' : ''}</button>`; }).join('')}</div>`,
      barraCon('inicio', `${EST.curso}º de Primaria`));
    decir(`${EST.nombre ? '¡Muy bien, ' + esc(EST.nombre) + '!' : '¡Genial!'} ¿Qué te apetece repasar hoy?`, { animo: 'salta' });
    pantalla.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { SON.clic(); mapa(b.dataset.a); });
    $('#bAlbum').onclick = () => { SON.clic(); album(); };
  }

  // El álbum de monstruos: los que has vencido salen con su truco para vencerlos de verdad
  function album() {
    const A = EST.album || {}, n = albumN(), N = CB.NOMBRES.length;
    cambiar(`<div class="jg-titulo"><p class="kicker">📖 Álbum de monstruos</p><h1>${n === N ? '¡Álbum completo!' : `${n} de ${N} monstruos`}</h1>
        <p class="suave">Vence monstruos en los juegos para llenar el álbum. Cada uno es algo que no te deja estudiar bien… y aquí tienes el truco para vencerlo de verdad.</p></div>
      <div class="jg-album">${CB.NOMBRES.map((nm, i) => { const f = A[nm];
        return f ? `<figure class="si" style="--n:${i}">${f.jefe ? '<span class="jg-corona" title="Has vencido a su jefe">👑</span>' : ''}${CB.monstruoSVG(f.m)}<figcaption><b>${esc(nm)}</b><small class="veces">Vencido ${f.v} ${f.v === 1 ? 'vez' : 'veces'}</small><span>${esc(CB.FICHAS[nm] || '')}</span></figcaption></figure>`
          : `<figure class="no" style="--n:${i}"><div class="jg-sombra-mo" aria-hidden="true">?</div><figcaption><b>???</b><span>Todavía no lo has vencido.</span></figcaption></figure>`; }).join('')}</div>`,
      barraCon('asignaturas', 'Álbum de monstruos'));
    decir(n === 0 ? '¡Tu álbum está vacío! Vence monstruos en los juegos y aparecerán aquí.' : n === N ? `¡Increíble${nombre()}! Has vencido a todos los monstruos.` : `¡Llevas ${n} monstruos! Te faltan ${N - n}. ¿Los encuentras?`, { animo: 'salta' });
  }

  // 3. El camino de la asignatura: 5 juegos que se van abriendo
  function mapa(asig) {
    actual.asig = asig;
    const A = J.ASIGNATURAS.find(x => x.id === asig), S = J.serie(asig, EST.curso), p = progDe(asig);
    const sig = S.findIndex((_, i) => !p[i]); const todo = sig < 0;
    cambiar(`<div class="jg-titulo"><p class="kicker">${A.e} ${A.nombre} · ${EST.curso}º</p><h1>${todo ? '¡Camino completado!' : 'Tu camino'}</h1></div>
      <ol class="jg-camino" style="--c:${A.c}">${S.map((g, i) => { const abierto = i === 0 || p[i - 1] || p[i], e = p[i] || 0;
        return `<li class="${abierto ? '' : 'cerrado'} ${i === sig ? 'toca' : ''} ${e ? 'hecho' : ''}" style="--n:${i}">
          <button type="button" data-g="${i}" ${abierto ? '' : 'disabled'} aria-label="Juego ${i + 1}: ${esc(g.titulo)}${abierto ? '' : ' (todavía cerrado)'}${e ? `, ${e} estrellas` : ''}">
            <span class="jg-nodo">${abierto ? g.e : '🔒'}</span>
            <span class="jg-nodo-txt"><b>${i + 1}. ${g.titulo}</b><small>${e ? '⭐'.repeat(e) + '<span class="apagada">' + '⭐'.repeat(3 - e) + '</span>' + (recordDe(asig, i) ? ` <span class="jg-rec-mapa">🏅 ${CB.fmt(recordDe(asig, i))}</span>` : '') : abierto ? (i === sig ? '¡Te toca!' : 'Abierto') : 'Termina el anterior'}</small></span>
          </button></li>`; }).join('')}</ol>`,
      barraCon('asignaturas', `${EST.curso}º · ${A.nombre}`));
    decir(todo ? `¡Has hecho todo el camino de ${A.nombre}${nombre()}! Puedes repetir los juegos para conseguir más estrellas.` : sig === 0 ? A.hola + ' Empieza por el primer juego.' : `¡Ahora toca el juego ${sig + 1}: ${S[sig].titulo}!`, { animo: 'salta' });
    pantalla.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { SON.clic(); presentar(asig, +b.dataset.g); });
  }

  // 4. Uno presenta el juego
  const TIPO_TXT = { quiz: 'Elige la respuesta', burbujas: 'Explota burbujas', ordenar: 'Ordena', parejas: 'Juego de memoria', clasificar: 'Clasifica' };
  function presentar(asig, i) {
    actual = { asig, i };
    const A = J.ASIGNATURAS.find(x => x.id === asig), g = J.serie(asig, EST.curso)[i];
    const cfg = g.crear();
    const intro = g.intro || cfg.regla + '.';
    cambiar(`<div class="jg-intro" style="--c:${A.c}">
        <span class="jg-intro-e" aria-hidden="true">${g.e}</span>
        <p class="kicker">Juego ${i + 1} de 5 · ${TIPO_TXT[g.tipo]}</p>
        <h1>${g.titulo}</h1>
        <p class="jg-intro-txt">${intro}</p>
        <p class="jg-reto"><span aria-hidden="true">👾</span> Cada acierto le quita vida a un monstruo. <b>Cuanto más rápido y más seguidas, más daño.</b><br><span aria-hidden="true">☄️</span> Cuando se llene el <b>Súper golpe</b>, ¡tócalo!${recordDe(asig, i) ? `<br>🏅 Tu récord: <b>${CB.fmt(recordDe(asig, i))} puntos</b>` : ''}</p>
        <button type="button" class="boton jg-vamos" id="vamos">¡A jugar!</button>
      </div>`, barraCon('mapa', `${EST.curso}º · ${A.nombre}`));
    decir(intro, { voz: cfg.voz ? `${g.intro ? g.intro + ' ' : ''}${cfg.voz}` : intro, idioma: 'es', animo: 'salta' });
    $('#vamos').onclick = () => { SON.clic(); jugar(asig, i, g, cfg); };
    $('#vamos').focus({ preventScroll: true });
  }

  // 5. El juego: cada juego es un combate contra los monstruos del estudio (assets/juegos-combate.js)
  const RAPIDO = ['⚡ ¡Rapidísimo!', '⚡ ¡Como un rayo!', '⚡ ¡Qué velocidad!', '⚡ ¡Zas! ¡Rapidísimo!'];
  const totalDe = (g, cfg) => g.tipo === 'quiz' ? cfg.preguntas.length : g.tipo === 'burbujas' ? (cfg.meta || 8) : g.tipo === 'ordenar' ? cfg.rondas.length : g.tipo === 'parejas' ? cfg.pares.length : cfg.items.length;
  function jugar(asig, i, g, cfg) {
    if (window.medirUnaVez) medirUnaVez('herramienta', 'juegos|' + asig);
    const A = J.ASIGNATURAS.find(x => x.id === asig);
    cambiar(`<div class="jg-pelea" id="pelea"></div><div class="jg-progreso" aria-hidden="true"><i id="prog"></i></div><div class="jg-juego jg-tipo-${g.tipo}" id="juego" style="--c:${A.c}"></div>`, barraCon('mapa', `${g.e} ${g.titulo}`));
    document.body.dataset.jugando = '1';
    // Los pequeños tienen más tiempo para el bonus de rapidez
    const ritmo = EST.curso <= 2 ? 1.5 : EST.curso <= 4 ? 1.2 : 1;
    const habla = g.tipo === 'quiz' || g.tipo === 'ordenar';
    let vivo = true, terminado = false;
    const cb = CB.crear({
      el: $('#pelea'), total: totalDe(g, cfg), quieto, sonido: () => EST.sonido,
      alKO: m => { SON.ko(); decir(azar([`¡K.O.! Has vencido a ${m.nombre}.`, `¡Adiós, ${m.nombre}! ¡K.O.!`, `¡Toma ya! ${m.nombre} está K.O.`]), { animo: 'salta', voz: false }); },
      alEntrar: (m, k) => {
        if (k === 0) decir(`¡Cuidado${nombre()}! Ahí viene <b>${m.nombre}</b>. Acierta rápido y seguido para quitarle más vida.`, { voz: `¡Cuidado! Ahí viene ${m.nombre}. Acierta rápido para quitarle más vida.`, animo: 'salta' });
        else if (k === 2) decir(`¡Llega el <b>${m.nombre}</b>! Es el más fuerte. ¡A por él!`, { voz: false, animo: 'salta' });
        else decir(`¡Viene otro monstruo! Es <b>${m.nombre}</b>.`, { voz: false, animo: 'salta' });
      },
      alSuperListo: () => { SON.listo(); decir('☄️ ¡El <b>Súper golpe</b> está listo! Tócalo cuando quieras.', { voz: false, animo: 'salta' }); },
      alSuper: () => { SON.super(); decir(azar(['¡Toma Súper golpe!', '¡Allá va mi cometa!', '¡Zasca! ¡Súper golpe!']), { voz: false, animo: 'salta' }); }
    });
    alSalir(() => { vivo = false; cb.parar(); });
    const api = {
      idioma: cfg.idioma || g.idioma || 'es',
      progreso: (n, total) => { const p = $('#prog'); if (p) p.style.width = Math.round(n / total * 100) + '%'; },
      // Si ya ha salido del juego (por ejemplo, al mapa), Uno no sigue hablando de él
      decir: (...a) => { if (vivo) decir(...a); }, hablar: (...a) => { if (vivo) hablar(...a); }, alSalir,
      // Empieza a contar el tiempo de una pregunta (para el bonus de rapidez)
      marca: ms => cb.marca(ms * ritmo),
      acierto: (el, opc = {}) => {
        const r = cb.acierto(el); SON.golpe(r.combo);
        const t = opc.texto || (r.sube ? `🔥 ¡Combo ${CB.multTxt(r.mult)}! ¡${r.combo} seguidas!` : r.critico ? azar(['💥 ¡Golpe crítico! ¡Doble daño!', '💥 ¡Crítico! ¡Le has dado de lleno!']) : r.rapido ? azar(RAPIDO) : azar(BIEN) + (Math.random() < .25 ? nombre() : ''));
        decir(t, { animo: 'salta', voz: opc.voz !== undefined ? opc.voz : habla ? (r.sube ? `¡Combo! ${r.combo} seguidas` : undefined) : false });
        return r;
      },
      fallo: (t, opc = {}) => { cb.fallo(opc); SON.mal(); decir(t || azar(MAL), { animo: 'no', ...opc }); },
      fin: async err => {
        if (terminado || !vivo) return; terminado = true;
        await cb.calma(); await espera(350); if (!vivo) return;
        terminar(asig, i, g, cfg, err, cb.parar());
      }
    };
    cb.empezar(tono).then(ok => { if (ok && vivo) MOTORES[g.tipo]($('#juego'), cfg, api); });
  }

  // 6. Estrellas y siguiente juego
  function estrellas(tipo, err, cfg) {
    if (tipo === 'parejas') { const n = cfg.pares.length; return err <= n ? 3 : err <= n * 2 ? 2 : 1; }
    if (tipo === 'burbujas' || tipo === 'clasificar') return err <= 1 ? 3 : err <= 4 ? 2 : 1;
    return err === 0 ? 3 : err <= 2 ? 2 : 1;
  }
  const recordDe = (asig, i) => ((EST.pts || {})[`${EST.curso}-${asig}`] || [])[i] || 0;
  function terminar(asig, i, g, cfg, err, st) {
    const e = estrellas(g.tipo, err, cfg), k = `${EST.curso}-${asig}`, p = EST.prog[k] = EST.prog[k] || [];
    if (e > (p[i] || 0)) p[i] = e;
    EST.pts = EST.pts || {}; const r = EST.pts[k] = EST.pts[k] || [];
    const recAntes = r[i] || 0, record = st.puntos > recAntes; if (record) r[i] = st.puntos;
    // Experiencia y nivel
    const xpAntes = EST.xp || 0; EST.xp = xpAntes + st.puntos;
    const nvAntes = nivelDe(xpAntes), nv = nivelDe(EST.xp), subeNivel = nv > nvAntes;
    // Racha de días
    const diaNuevo = apuntarDia(), racha = EST.racha.n;
    // Álbum: los monstruos vencidos se guardan (con su aspecto) y se marca si es nuevo
    EST.album = EST.album || {};
    const nuevos = new Set();
    st.historia.filter(h => h.vencido).forEach(h => {
      const b = h.m.base || h.m.nombre.replace(/^Jefe /, ''), f = EST.album[b];
      if (!f) { nuevos.add(b); EST.album[b] = { v: 1, jefe: !!h.m.jefe, m: { c: h.m.c, forma: h.m.forma, ojos: h.m.ojos, cuernos: h.m.cuernos, antena: h.m.antena } }; }
      else { f.v++; if (h.m.jefe) f.jefe = true; }
    });
    guardar();
    const S = J.serie(asig, EST.curso), hay = i < S.length - 1, todo = S.every((_, j) => p[j]);
    const escapo = st.historia.some(h => !h.vencido);
    const kos = st.kos === 1 ? 'un monstruo' : `${st.kos} monstruos`;
    const msg = `${e === 3 ? '¡Tres estrellas' : e === 2 ? '¡Muy bien' : '¡Lo has terminado'}${nombre()}! Has vencido a ${kos} y has hecho ${CB.fmt(st.puntos)} puntos.${record && recAntes ? ' ¡Es tu nuevo récord!' : escapo ? ' Un monstruo se ha escapado… ¿La revancha?' : ''}`
      + (subeNivel ? ` ¡Y subes a nivel ${nv}: ya eres ${tituloDe(nv)}!` : '')
      + (nuevos.size ? ` ${nuevos.size === 1 ? 'Hay un monstruo nuevo' : `Hay ${nuevos.size} monstruos nuevos`} en tu álbum.` : '')
      + (diaNuevo && racha > 1 ? ` ¡Llevas ${racha} días seguidos jugando!` : '');
    cambiar(`<div class="jg-fin">
        <div class="jg-estrellas" aria-label="${e} de 3 estrellas">${[1, 2, 3].map(n => `<span class="${n <= e ? 'si' : ''}" style="--n:${n}">⭐</span>`).join('')}</div>
        <h1>${e === 3 ? '¡Perfecto!' : e === 2 ? '¡Muy bien!' : '¡Conseguido!'}</h1>
        <div class="jg-marcador">
          <div class="jg-m-pts"><small>Puntos</small><b id="finPts">0</b>${record && recAntes ? '<em>¡Récord!</em>' : ''}</div>
          <div><small>Tiempo</small><b>${CB.reloj(st.ms)}</b></div>
          <div><small>Mejor racha</small><b>${st.comboMax} ${st.comboMax === 1 ? 'acierto' : 'seguidos'}</b></div>
          <div><small>Fallos</small><b>${err}</b></div>
        </div>
        <div class="jg-vencidos">${st.historia.map((h, j) => `<figure class="${h.vencido ? 'si' : 'no'}" style="--n:${j}">${h.vencido && nuevos.has(h.m.base) ? '<em class="jg-nuevo">¡Nuevo en tu álbum!</em>' : ''}${CB.monstruoSVG(h.m)}<figcaption><b>${esc(h.m.nombre)}</b><small>${h.vencido ? '¡K.O.!' : `Se escapó con el ${h.pct} % de vida`}</small></figcaption></figure>`).join('')}</div>
        <div class="jg-sube ${subeNivel ? 'arriba' : ''}">
          <span class="jg-nivel-n" id="finNv" aria-hidden="true">${nvAntes}</span>
          <p><b id="finNvTxt">Nivel ${nvAntes} · ${tituloDe(nvAntes)}</b><span class="jg-xp"><i id="finXp" style="width:${Math.round(fraccionNivel(xpAntes) * 100)}%"></i></span><small>+${CB.fmt(st.puntos)} puntos de experiencia</small></p>
          ${diaNuevo ? `<div class="jg-racha si"><span aria-hidden="true">🔥</span><p><b>${racha} ${racha === 1 ? 'día' : 'días'}</b><small>${racha === 1 ? '¡Vuelve mañana!' : 'seguidos'}</small></p></div>` : ''}
        </div>
        <p class="suave jg-rec">${record && recAntes ? `🏅 ¡Nuevo récord! Antes tenías ${CB.fmt(recAntes)} puntos.` : record ? `🏅 Tu primer récord en este juego: ${CB.fmt(st.puntos)} puntos.` : `🏅 Tu récord es ${CB.fmt(recAntes)} puntos. ¡A por él!`}</p>
        <div class="jg-fin-botones">
          ${hay ? `<button type="button" class="boton" id="fSig">Siguiente juego ›</button>` : ''}
          <button type="button" class="boton ${hay ? 'sec' : ''}" id="fOtra">${escapo ? '¡Revancha!' : 'Otra vez'}</button>
          <button type="button" class="boton sec" id="fMapa">Ver el camino</button>
        </div>
        ${!hay && todo ? `<p class="jg-trofeo">🏆 ¡Has completado los 5 juegos de ${J.ASIGNATURAS.find(x => x.id === asig).nombre}!</p>` : ''}
      </div>`, barraCon('mapa', `${g.e} ${g.titulo}`));
    SON.fin(); if (e >= 2 || record) confeti();
    decir(msg, { animo: 'salta' });
    // Los puntos suben de cero hasta el total
    const b = $('#finPts'), tot = st.puntos; let n = 0;
    const t = setInterval(() => { n++; b.textContent = CB.fmt(tot * Math.min(1, n / 40)); if (n >= 40) clearInterval(t); }, 30); alSalir(() => clearInterval(t));
    // Después, la barra de experiencia se llena; si sube de nivel, fiesta
    const xpBar = $('#finXp'), tiempos = [];
    alSalir(() => tiempos.forEach(clearTimeout));
    tiempos.push(setTimeout(() => {
      if (!subeNivel) { xpBar.style.width = Math.round(fraccionNivel(EST.xp) * 100) + '%'; return; }
      xpBar.style.width = '100%';
      tiempos.push(setTimeout(() => {
        const caja = $('.jg-sube'); caja.classList.add('fiesta');
        $('#finNv').textContent = nv; $('#finNvTxt').textContent = `¡Nivel ${nv}! Ya eres ${tituloDe(nv)}`;
        SON.nivel(); confeti();
        xpBar.style.transition = 'none'; xpBar.style.width = '0%'; void xpBar.offsetWidth; xpBar.style.transition = '';
        tiempos.push(setTimeout(() => { xpBar.style.width = Math.round(fraccionNivel(EST.xp) * 100) + '%'; }, 60));
      }, 900));
    }, 1500));
    if (hay) $('#fSig').onclick = () => presentar(asig, i + 1);
    $('#fOtra').onclick = () => presentar(asig, i);
    $('#fMapa').onclick = () => mapa(asig);
  }

  /* ==========================================================
     Los cinco tipos de juego
     ========================================================== */
  const MOTORES = {
    // ---------- Elige la respuesta ----------
    quiz(el, cfg, api) {
      const P = cfg.preguntas; let n = 0, err = 0;
      const pintar = () => {
        const p = P[n]; let fallos = 0, listo = false;
        api.progreso(n, P.length);
        el.innerHTML = `<p class="jg-cuenta">${n + 1} / ${P.length}</p>
          <p class="jg-q-txt">${p.q}</p>${p.grande ? `<p class="jg-q-grande" id="qGrande">${p.grande}</p>` : ''}
          <div class="jg-ops">${p.ops.map(o => `<button type="button" class="jg-op" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>`;
        api.decir(n === 0 ? '¡Primera pregunta!' : n === P.length - 1 ? '¡La última!' : azar(['¡Vamos con otra!', '¿Y esta?', '¡Siguiente!', 'Mira bien…']), { voz: false });
        const leer = p.voz || (p.grande ? `${p.q} ${p.grande}` : p.q);
        if (p.idioma === 'en') setTimeout(() => api.hablar(leer, 'en'), 150); // solo se oye la pronunciación en inglés; en español no se lee
        // Tiempo para el bonus: más si la pregunta es larga de leer
        api.marca(Math.min(18000, 6500 + 85 * (String(p.q).replace(/<[^>]+>/g, '').length + String(p.grande || '').length)));
        el.querySelectorAll('.jg-op').forEach(b => b.onclick = async () => {
          if (listo || b.disabled) return;
          if (b.dataset.o === String(p.ok)) {
            listo = true; b.classList.add('bien'); api.acierto(b);
            if (p.despues && $('#qGrande')) { $('#qGrande').textContent = p.despues; $('#qGrande').classList.add('resuelto'); if (p.idioma === 'en') setTimeout(() => api.hablar(p.despues, 'en'), 500); }
            await espera(p.despues ? 1300 : 950); siguiente();
          } else {
            fallos++; err++; b.classList.add('mal'); b.disabled = true;
            if (fallos >= Math.min(2, p.ops.length - 1)) {
              listo = true; const buena = [...el.querySelectorAll('.jg-op')].find(x => x.dataset.o === String(p.ok)); buena.classList.add('muestra');
              api.fallo(`La respuesta era <b>${esc(p.ok)}</b>. ¡La próxima la sacas!`, { voz: `La respuesta era ${p.ok}` });
              await espera(2300); siguiente();
            } else api.fallo();
          }
        });
      };
      const siguiente = () => { n++; if (n < P.length) pintar(); else { api.progreso(1, 1); api.fin(err); } };
      pintar();
    },

    // ---------- Explota burbujas ----------
    burbujas(el, cfg, api) {
      const N = innerWidth < 560 ? 9 : 12, meta = cfg.meta || 8, oks = cfg.items.filter(x => x.ok), nos = cfg.items.filter(x => !x.ok);
      let hechos = 0, err = 0, fin = false;
      const huecos = Array.from({ length: N }, () => null);
      el.innerHTML = `<p class="jg-regla">${cfg.regla}</p><div class="jg-burbujas" id="burb">${huecos.map((_, i) => `<div class="jg-hueco-b" data-h="${i}"></div>`).join('')}</div>
        <p class="jg-contador"><b id="hechos">0</b> de ${meta}</p>`;
      const tonos = ['var(--k-sol)', 'var(--k-coral)', 'var(--k-cielo)', 'var(--k-menta)', 'var(--k-lila)'];
      const elegir = () => { const visOk = huecos.filter(x => x && x.ok).length; const usados = new Set(huecos.filter(Boolean).map(x => x.t)); const fuente = visOk < 3 ? oks : Math.random() < .45 ? oks : nos; const libres = fuente.filter(x => !usados.has(x.t)); return azar(libres.length ? libres : fuente); };
      const poner = i => {
        const it = elegir(); huecos[i] = it;
        const h = el.querySelector(`[data-h="${i}"]`);
        h.innerHTML = `<button type="button" class="jg-bur" style="--c:${azar(tonos)};--d:${(2.6 + Math.random() * 1.6).toFixed(2)}s;--r:${(-Math.random() * 3).toFixed(2)}s">${it.e ? `<span class="e">${it.e}</span>` : ''}<span>${esc(it.t)}</span></button>`;
        const b = h.firstChild;
        b.onclick = () => {
          if (fin || b.classList.contains('pop') || b.classList.contains('mal')) return; // un doble toque en una burbuja mala cuenta un solo fallo
          if (api.idioma === 'en') api.hablar(it.t, 'en');
          if (it.ok) {
            hechos++; $('#hechos').textContent = hechos; api.progreso(hechos, meta); SON.pop(); b.classList.add('pop');
            if (hechos >= meta) { fin = true; api.acierto(b, { texto: '¡Todas! ¡Qué buena puntería!', voz: api.idioma === 'en' ? false : '¡Todas! Qué buena puntería' }); api.fin(err); return; }
            api.acierto(b, { voz: false }); api.marca(2800);
            setTimeout(() => { if (!fin) poner(i); }, 380);
          } else {
            err++; b.classList.add('mal'); api.fallo(`¡Esa no! ${cfg.regla}.`, { voz: api.idioma === 'en' ? false : `Esa no. ${cfg.voz || cfg.regla}` });
            setTimeout(() => { if (!fin) poner(i); }, 700);
          }
        };
      };
      huecos.forEach((_, i) => poner(i));
      // Cada poco cambia una burbuja de las que no valen, para que no se quede quieto
      const t = setInterval(() => { if (fin) return; const js = huecos.map((x, i) => (x && !x.ok ? i : -1)).filter(i => i >= 0); if (js.length) { const i = azar(js); const b = el.querySelector(`[data-h="${i}"] .jg-bur`); if (b) { b.classList.add('sale'); setTimeout(() => { if (!fin) poner(i); }, 300); } } }, 3200);
      api.alSalir(() => clearInterval(t));
      api.progreso(0, meta); api.marca(3500);
    },

    // ---------- Ordena ----------
    ordenar(el, cfg, api) {
      const R = cfg.rondas; let n = 0, err = 0;
      const pintar = () => {
        const r = R[n], fichas = (() => { let m; let k = 0; do { m = mezcla(r.items.map((t, i) => ({ id: i, t }))); k++; } while (k < 10 && r.items.length > 1 && m.map(x => x.t).join('|') === r.items.join('|')); return m; })();
        const sitio = Array(r.items.length).fill(null);
        const letras = r.unir === '';
        api.progreso(n, R.length);
        el.innerHTML = `<p class="jg-cuenta">${n + 1} / ${R.length}</p><p class="jg-regla">${r.instr}</p>${r.pista ? `<p class="jg-pista">${r.pista}</p>` : ''}
          <div class="jg-huecos ${letras ? 'letras' : ''}" id="huecos">${sitio.map((_, i) => `<button type="button" class="jg-hueco" data-s="${i}" aria-label="Hueco ${i + 1}"></button>`).join('')}</div>
          <div class="jg-fichas ${letras ? 'letras' : ''}" id="fichas">${fichas.map(f => `<button type="button" class="jg-ficha" data-f="${f.id}">${esc(f.t)}</button>`).join('')}</div>`;
        if (n === 0) api.decir(r.instr + '. Toca las fichas en orden.', { voz: r.instr });
        else api.decir(azar(['¡Otra!', '¡Vamos con la siguiente!', '¡Tú puedes!']), { voz: false });
        api.marca(3000 + 1700 * r.items.length);
        const pintarHuecos = () => el.querySelectorAll('.jg-hueco').forEach((h, i) => { const f = sitio[i] == null ? null : r.items[sitio[i]]; h.textContent = f == null ? '' : f; h.classList.toggle('lleno', f != null); h.classList.remove('mal'); });
        const fichaBtn = id => el.querySelector(`.jg-ficha[data-f="${id}"]`);
        let comprobando = false;
        el.querySelector('#fichas').onclick = e => {
          const b = e.target.closest('.jg-ficha'); if (!b || b.classList.contains('usada') || comprobando) return;
          const i = sitio.indexOf(null); if (i < 0) return;
          sitio[i] = +b.dataset.f; b.classList.add('usada'); SON.carta(); pintarHuecos();
          if (api.idioma === 'en' && letras) api.hablar(r.items[+b.dataset.f], 'en');
          if (!sitio.includes(null)) comprobar();
        };
        el.querySelector('#huecos').onclick = e => {
          const h = e.target.closest('.jg-hueco'); if (!h || comprobando) return; const i = +h.dataset.s; if (sitio[i] == null) return;
          fichaBtn(sitio[i]).classList.remove('usada'); sitio[i] = null; SON.clic(); pintarHuecos();
        };
        const comprobar = async () => {
          comprobando = true;
          const puesto = sitio.map(id => r.items[id]);
          if (puesto.join('|') === r.items.join('|')) {
            el.querySelectorAll('.jg-hueco').forEach(h => h.classList.add('bien'));
            api.acierto(el.querySelector('#huecos'), r.voz && api.idioma === 'en' ? { voz: false } : {});
            if (r.voz && api.idioma === 'en') setTimeout(() => api.hablar(r.voz, 'en'), 400);
            await espera(1400); n++; if (n < R.length) pintar(); else { api.progreso(1, 1); api.fin(err); }
          } else {
            err++;
            const malos = []; puesto.forEach((t, i) => { if (t !== r.items[i]) malos.push(i); });
            malos.forEach(i => el.querySelectorAll('.jg-hueco')[i].classList.add('mal'));
            api.fallo(malos.length === 1 ? '¡Casi! Solo hay una en mal sitio.' : '¡Uy! Las rojas no están en su sitio.');
            await espera(1000);
            malos.forEach(i => { fichaBtn(sitio[i]).classList.remove('usada'); sitio[i] = null; });
            pintarHuecos(); comprobando = false;
          }
        };
      };
      pintar();
    },

    // ---------- Memoria: parejas ----------
    parejas(el, cfg, api) {
      const cartas = mezcla(cfg.pares.flatMap(([a, b], k) => [{ k, t: a, lado: 0 }, { k, t: b, lado: 1 }]));
      let abiertas = [], hechas = 0, err = 0, bloqueo = false;
      el.innerHTML = `<p class="jg-regla">Encuentra las ${cfg.pares.length} parejas</p><div class="jg-cartas" style="--n:${cartas.length}">${cartas.map((c, i) => `<button type="button" class="jg-carta" data-i="${i}" aria-label="Carta ${i + 1}, boca abajo"><span class="jg-dorso" aria-hidden="true">?</span><span class="jg-cara${/[\p{L}\d]/u.test(c.t.replace(/<[^>]+>/g, '')) ? '' : ' dibujo'}">${c.t}</span></button>`).join('')}</div>`;
      api.progreso(0, cfg.pares.length); api.marca(7000);
      el.querySelector('.jg-cartas').onclick = async e => {
        const b = e.target.closest('.jg-carta'); if (!b || bloqueo || b.classList.contains('vuelta')) return;
        const c = cartas[+b.dataset.i]; b.classList.add('vuelta'); b.setAttribute('aria-label', 'Carta: ' + c.t.replace(/<[^>]+>/g, '')); SON.carta();
        if (api.idioma === 'en' && c.lado === 1) api.hablar(c.t, 'en');
        abiertas.push(b);
        if (abiertas.length < 2) return;
        const [x, y] = abiertas.map(z => cartas[+z.dataset.i]); const par = abiertas; abiertas = [];
        if (x.k === y.k) {
          par.forEach(z => z.classList.add('hecha')); hechas++; api.progreso(hechas, cfg.pares.length);
          if (hechas === cfg.pares.length) { api.acierto(par[1], { texto: '¡Todas las parejas! ¡Qué memoria!', voz: api.idioma === 'en' ? false : undefined }); api.fin(err); }
          else { api.acierto(par[1]); api.marca(7000); }
        } else {
          // En la memoria fallar es normal: rompe el combo, pero el monstruo no ataca
          err++; bloqueo = true;
          api.fallo(azar(['¡Casi! Fíjate dónde estaba cada una.', 'Esas no son pareja. ¡Recuérdalas!', 'Mmm… ¡no! Pero ya sabes dónde están.']), { voz: false, suave: true });
          await espera(950); par.forEach(z => { z.classList.remove('vuelta'); z.setAttribute('aria-label', 'Carta boca abajo'); }); bloqueo = false;
        }
      };
    },

    // ---------- Clasifica en cestas ----------
    clasificar(el, cfg, api) {
      const I = cfg.items, C = cfg.cestas; let n = 0, err = 0, ocupado = false;
      const cuenta = C.map(() => 0);
      el.innerHTML = `<p class="jg-cuenta" id="cnt"></p><div class="jg-mesa"><div class="jg-cosa" id="cosa" role="button" tabindex="0"></div></div>
        <div class="jg-cestas" style="--n:${C.length}">${C.map((c, i) => `<button type="button" class="jg-cesta" data-c="${i}"><span class="e" aria-hidden="true">${c.e}</span><b>${esc(c.t)}</b><small class="n">0</small>${C.length <= 3 ? `<kbd aria-hidden="true">${i + 1}</kbd>` : ''}</button>`).join('')}</div>`;
      const cosa = $('#cosa');
      const pintar = () => {
        const it = I[n]; api.progreso(n, I.length); $('#cnt').textContent = `${n + 1} / ${I.length}`;
        cosa.className = 'jg-cosa'; void cosa.offsetWidth; cosa.classList.add('nueva');
        cosa.innerHTML = `${it.e ? `<span class="e">${it.e}</span>` : ''}<b>${esc(it.t)}</b>`;
        if (api.idioma === 'en') api.hablar(it.t, 'en');
        api.marca(4500);
      };
      cosa.onclick = () => { if (api.idioma === 'en') api.hablar(I[n] && I[n].t, 'en'); };
      const elegir = async k => {
        if (ocupado || n >= I.length) return; ocupado = true;
        const it = I[n], cestas = el.querySelectorAll('.jg-cesta'), destino = cestas[it.c];
        if (k === it.c) { api.acierto(destino); }
        else { err++; cestas[k].classList.add('mal'); destino.classList.add('muestra'); api.fallo(`<b>${esc(it.t)}</b> va en «${esc(C[it.c].t)}».`, { voz: api.idioma === 'en' ? false : `${it.t} va en ${C[it.c].t}` }); await espera(1500); cestas[k].classList.remove('mal'); destino.classList.remove('muestra'); }
        cosa.style.setProperty('--x', ((it.c - (C.length - 1) / 2) * 140) + 'px'); cosa.classList.add('va');
        cuenta[it.c]++; destino.querySelector('.n').textContent = cuenta[it.c]; destino.classList.remove('salta'); void destino.offsetWidth; destino.classList.add('salta');
        await espera(450); n++; ocupado = false;
        if (n < I.length) pintar(); else { api.progreso(1, 1); api.fin(err); }
      };
      el.querySelectorAll('.jg-cesta').forEach(b => b.onclick = () => elegir(+b.dataset.c));
      const tecla = e => { if (e.target.closest('input,textarea')) return; const k = +e.key - 1; if (k >= 0 && k < C.length) elegir(k); else if (C.length === 2 && e.key === 'ArrowLeft') elegir(0); else if (C.length === 2 && e.key === 'ArrowRight') elegir(1); };
      document.addEventListener('keydown', tecla); api.alSalir(() => document.removeEventListener('keydown', tecla));
      api.decir(C.map(c => c.t).join(' o ') + '. ¿Dónde va cada una?', { voz: api.idioma === 'en' ? false : undefined });
      pintar();
    }
  };

  // ---------- Arranque: ?asig=mat abre directamente esa asignatura (si ya hay curso) ----------
  const q = new URLSearchParams(location.search);
  let pendiente = J.ASIGNATURAS.some(a => a.id === q.get("asig")) ? q.get("asig") : null;
  if (q.get('curso') && /^[1-6]$/.test(q.get('curso'))) { EST.curso = +q.get('curso'); guardar(); }
  if (EST.curso && pendiente) { mapa(pendiente); pendiente = null; }
  else if (EST.curso) asignaturas();
  else inicio();
  if (LOCAL_PRUEBA()) window.__juegos = { J, EST, MOTORES, mapa, presentar, asignaturas, album };
  function LOCAL_PRUEBA() { return /^(localhost|127\.0\.0\.1)$/.test(location.hostname); }
})();
