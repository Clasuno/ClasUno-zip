/* ==========================================================
   ClasUno Kids · Juegos de Uno · El combate contra los monstruos del estudio
   Cada juego es una pelea: cada acierto lanza una estrella al monstruo y le quita vida.
   · Cuanto más rápido aciertas, más daño (la barra del rayo ⚡ se va vaciando).
   · Si aciertas seguidas sube el combo (x1,5 · x2 · x3) y el daño se multiplica.
   · Si el monstruo se queda sin vida: ¡K.O.! y sale otro con más vida (el tercero es el jefe, con corona).
   · A veces un acierto es un GOLPE CRÍTICO (doble daño); es más fácil si aciertas muy rápido.
   · Cada acierto carga la barra del Súper golpe ☄️; cuando está llena se toca y le quita mucha vida al monstruo.
   · Si fallas, el monstruo se ríe, te ataca y se cura un poquito, y el combo vuelve a x1. Nunca se pierde la partida.
   Lo usa assets/juegos.js: JUEGOS_COMBATE.crear({...}).
   ========================================================== */
(() => {
  const azar = l => l[Math.floor(Math.random() * l.length)];
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const fmt = n => Math.round(n).toLocaleString('es-ES');
  const reloj = ms => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const espera = ms => new Promise(r => setTimeout(r, ms));

  // Los monstruos son las cosas que nos impiden estudiar bien
  const NOMBRES = ['Despiste', 'Pereza', 'Borrón', 'Tachón', 'Lío', 'Prisas', 'Bostezo', 'Olvido', 'Garabato', 'Remolón', 'Mancha', 'Desorden'];
  const COLS = ['#8E7CFF', '#FF7A9A', '#4FC3F7', '#4DD9A0', '#FFB347', '#B983FF', '#FF8A65', '#8BD450', '#F06EC8', '#5C9DFF'];
  const CUERPOS = [
    'M22 70C12 40 32 14 60 14s48 26 38 56c-4 22-20 34-38 34S26 92 22 70Z', // huevo
    'M16 66C16 32 36 16 60 16s44 16 44 50v34l-11-9-11 9-11-9-11 9-11-9-11 9-11-9-11 9Z', // fantasma
    'M60 12l17 17 26 5-7 26 6 30-29 8-13 10-13-10-29-8 6-30-7-26 26-5Z', // pinchos
    'M20 62c0-30 18-46 40-46s40 16 40 46c0 20-6 42-40 42S20 82 20 62Z' // gota
  ];
  const OSCURO = '#1F2A44';
  const OJOS = { 1: [[60, 50, 15]], 2: [[45, 50, 10.5], [75, 50, 10.5]], 3: [[38, 52, 8], [60, 42, 9], [82, 52, 8]] };

  function monstruoSVG(m) {
    const c = m.c, ojos = OJOS[m.ojos];
    const ojo = ([x, y, r]) => `<g class="n"><circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><circle class="mo-pupila" cx="${x}" cy="${y + 1}" r="${(r * .52).toFixed(1)}" fill="${OSCURO}"/><circle cx="${x - r * .25}" cy="${y - r * .25}" r="${(r * .18).toFixed(1)}" fill="#fff"/></g>
      <path class="a" d="M${x - r} ${y + 2}Q${x} ${y - r * .9} ${x + r} ${y + 2}" stroke="${OSCURO}" stroke-width="3.5" fill="none" stroke-linecap="round"/>
      <path class="k" d="M${x - r * .7} ${y - r * .7}L${x + r * .7} ${y + r * .7}M${x + r * .7} ${y - r * .7}L${x - r * .7} ${y + r * .7}" stroke="${OSCURO}" stroke-width="3.5" stroke-linecap="round"/>`;
    // El jefe frunce el ceño: cejas que bajan hacia el centro
    const cejas = m.jefe ? ojos.map(([x, y, r]) => { const a = x < 60 ? 9 : x > 60 ? 2 : 5, b = x < 60 ? 2 : x > 60 ? 9 : 5;
      return `<path d="M${x - r} ${y - r - a}L${x + r} ${y - r - b}" stroke="${OSCURO}" stroke-width="4" stroke-linecap="round"/>`; }).join('') : '';
    return `<svg viewBox="0 0 120 120" class="mo-svg" aria-hidden="true">
      <ellipse class="mo-sombra" cx="60" cy="113" rx="34" ry="5"/>
      <g class="mo-cuerpo">
        ${m.cuernos ? `<path d="M34 34L24 6l22 18Z" fill="#FFE7A8" stroke="rgba(0,0,0,.25)" stroke-width="2.5" stroke-linejoin="round"/><path d="M86 34l10-28-22 18Z" fill="#FFE7A8" stroke="rgba(0,0,0,.25)" stroke-width="2.5" stroke-linejoin="round"/>` : ''}
        ${m.antena && !m.jefe ? `<path d="M60 16Q62 2 74 4" stroke="${c}" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="75" cy="4" r="4.5" fill="#FFE066"/>` : ''}
        <ellipse class="mo-brazo i" cx="15" cy="72" rx="9" ry="14" fill="${c}" stroke="rgba(0,0,0,.25)" stroke-width="2.5"/>
        <ellipse class="mo-brazo d" cx="105" cy="72" rx="9" ry="14" fill="${c}" stroke="rgba(0,0,0,.25)" stroke-width="2.5"/>
        <path d="${CUERPOS[m.forma]}" fill="${c}" stroke="rgba(0,0,0,.28)" stroke-width="3" stroke-linejoin="round"/>
        <ellipse cx="60" cy="80" rx="23" ry="16" fill="rgba(255,255,255,.2)"/>
        <circle cx="32" cy="38" r="4" fill="rgba(0,0,0,.12)"/><circle cx="90" cy="86" r="5" fill="rgba(0,0,0,.12)"/><circle cx="84" cy="30" r="3" fill="rgba(0,0,0,.12)"/>
        ${cejas}${ojos.map(ojo).join('')}
        <g class="n"><path d="M42 78Q60 96 78 78Z" fill="#3A0D1A"/><path d="M48 79l4 6 4-5.5ZM64 79.5l4 5.5 4-6Z" fill="#fff"/></g>
        <ellipse class="a" cx="60" cy="84" rx="7" ry="6" fill="#3A0D1A"/>
        <path class="k" d="M46 86q7-6 14 0t14 0" stroke="#3A0D1A" stroke-width="3.5" fill="none" stroke-linecap="round"/>
        ${m.jefe ? `<path d="M38 18l5-15 10 9 7-11 7 11 10-9 5 15Z" fill="#FFD166" stroke="#B7791F" stroke-width="2" stroke-linejoin="round"/><circle cx="60" cy="10" r="2.5" fill="#FF6B57"/>` : ''}
      </g></svg>`;
  }

  // Multiplicador del combo según los aciertos seguidos
  const multDe = c => (c >= 8 ? 3 : c >= 5 ? 2 : c >= 3 ? 1.5 : 1);
  const multTxt = m => 'x' + String(m).replace('.', ',');

  function crear({ el, total, quieto, sonido, alKO, alEntrar, alSuperListo, alSuper }) {
    const C = { puntos: 0, mostrados: 0, combo: 0, comboMax: 0, kos: 0, oleada: 0, t0: 0, marcaT: 0, ventana: 8000, m: null, historia: [], vivo: true, cola: Promise.resolve(), parado: false, energia: 0, supers: 0, criticos: 0 };
    const n = Math.max(1, total);
    const vidaDe = k => Math.max(100, Math.round(n * 100 * [0.55, 0.8, 1.1][Math.min(k, 2)] * (k > 2 ? Math.pow(1.25, k - 2) : 1) / 10) * 10);

    el.insertAdjacentHTML('afterbegin', `<div class="jg-arena" id="arena">
      <div class="jg-hud">
        <div class="jg-hud-c jg-pts"><small>Puntos</small><b id="cbPts">0</b></div>
        <div class="jg-hud-c jg-combo" id="cbCombo" data-n="1"><small>Combo</small><b id="cbMult">x1</b></div>
        <div class="jg-hud-c jg-reloj"><small>Tiempo</small><b id="cbReloj">0:00</b></div>
      </div>
      <div class="jg-rayo" title="Bonus de rapidez: cuanto antes aciertes, más daño"><span aria-hidden="true">⚡</span><div><i id="cbRayo"></i></div></div>
      <div class="jg-ring">
        <div class="jg-mo-vida"><p><b id="cbNombre"></b><small id="cbOleada"></small></p><div class="jg-barra-vida"><i class="fantasma" id="cbVidaF"></i><i id="cbVida"></i></div><small id="cbVidaTxt"></small>
          <button type="button" class="jg-super" id="cbSuper" disabled title="Cada acierto carga el Súper golpe. Cuando esté lleno, ¡tócalo!"><i aria-hidden="true"></i><span class="carga">☄️ Súper golpe</span><span class="ya">☄️ ¡Toca! Súper golpe</span></button></div>
        <div class="jg-mo" id="cbMo"></div>
        <div class="jg-fx" id="cbFx" aria-hidden="true"></div>
      </div>
    </div>`);
    const $ = id => el.querySelector('#' + id);
    const arena = $('arena'), mo = $('cbMo'), fx = $('cbFx'), rayo = $('cbRayo');

    // ---------- El monstruo ----------
    function nuevoMonstruo() {
      const k = C.oleada, jefe = k >= 2;
      const base = azar(NOMBRES.filter(x => !C.historia.some(h => h.m.base === x)));
      const m = { base, nombre: (jefe ? 'Jefe ' : '') + base, c: azar(COLS), forma: rnd(0, CUERPOS.length - 1), ojos: rnd(1, 3), cuernos: jefe || Math.random() < .45, antena: Math.random() < .5, jefe };
      m.max = m.vida = vidaDe(k);
      C.m = m;
      mo.className = 'jg-mo entra' + (jefe ? ' jefe' : ''); mo.innerHTML = monstruoSVG(m);
      $('cbNombre').textContent = m.nombre; $('cbOleada').textContent = `Monstruo ${k + 1}`;
      pintarVida(true);
      if (alEntrar) alEntrar(m, k);
    }
    function pintarVida(sinAnim) {
      const m = C.m, pct = Math.max(0, m.vida / m.max * 100);
      const v = $('cbVida'), f = $('cbVidaF');
      if (sinAnim) { f.style.transition = v.style.transition = 'none'; }
      v.style.width = pct + '%'; f.style.width = pct + '%';
      v.dataset.nivel = pct > 50 ? 'alta' : pct > 20 ? 'media' : 'baja';
      $('cbVidaTxt').textContent = `${fmt(Math.max(0, m.vida))} / ${fmt(m.max)}`;
      if (sinAnim) { void v.offsetWidth; f.style.transition = v.style.transition = ''; }
    }

    // ---------- Marcador ----------
    let tPts = null;
    function pintarPuntos() {
      const b = $('cbPts'); if (!b) return;
      clearInterval(tPts);
      const desde = C.mostrados, hasta = C.puntos, pasos = 12; let i = 0;
      tPts = setInterval(() => { i++; C.mostrados = i >= pasos ? hasta : desde + (hasta - desde) * i / pasos; b.textContent = fmt(C.mostrados); if (i >= pasos) clearInterval(tPts); }, 28);
      b.parentNode.classList.remove('sube'); void b.offsetWidth; b.parentNode.classList.add('sube');
    }
    function pintarCombo() {
      const m = multDe(C.combo), c = $('cbCombo');
      $('cbMult').textContent = multTxt(m);
      c.dataset.n = m === 3 ? 4 : m === 2 ? 3 : m === 1.5 ? 2 : 1;
      c.classList.remove('sube'); void c.offsetWidth; if (m > 1) c.classList.add('sube');
    }
    const tReloj = setInterval(() => { if (C.t0 && !C.parado) $('cbReloj').textContent = reloj(performance.now() - C.t0); }, 250);

    // ---------- La barra del rayo (bonus de rapidez) ----------
    function marca(ms) {
      C.marcaT = performance.now(); C.ventana = ms;
      rayo.style.transition = 'none'; rayo.style.transform = 'scaleX(1)'; rayo.parentNode.classList.add('lleno'); void rayo.offsetWidth;
      rayo.style.transition = `transform ${Math.round(ms * .8)}ms linear ${Math.round(ms * .2)}ms`; rayo.style.transform = 'scaleX(0)';
      clearTimeout(C.tLleno); C.tLleno = setTimeout(() => rayo.parentNode.classList.remove('lleno'), ms * .45);
    }
    // Si se sale de la app en mitad de la partida (una llamada, otra app), el reloj y el rayo se paran y siguen al volver
    let fuera = 0;
    const alOcultar = () => {
      if (!document.body.contains(el)) return document.removeEventListener('visibilitychange', alOcultar);
      if (document.hidden) { fuera = performance.now(); return; }
      if (!fuera) return; const d = performance.now() - fuera; fuera = 0;
      if (C.t0) C.t0 += d; if (!C.marcaT) return; C.marcaT += d;
      const t = performance.now() - C.marcaT, W = C.ventana, queda = W - t, f = Math.max(0, Math.min(1, 1 - (t - .2 * W) / (.8 * W)));
      if (queda <= 0 || C.parado) return;
      rayo.style.transition = 'none'; rayo.style.transform = `scaleX(${f})`; void rayo.offsetWidth;
      rayo.style.transition = `transform ${Math.round(Math.min(queda, W * .8))}ms linear`; rayo.style.transform = 'scaleX(0)';
    };
    document.addEventListener('visibilitychange', alOcultar);
    function congelarRayo(frac) { rayo.style.transition = 'none'; rayo.style.transform = `scaleX(${frac})`; }

    // ---------- Efectos ----------
    function texto(cls, html, dur = 900, estilo = '') {
      if (!fx) return; const s = document.createElement('span'); s.className = cls; s.innerHTML = html; if (estilo) s.style.cssText = estilo; fx.appendChild(s); setTimeout(() => s.remove(), dur);
    }
    function chispas(nn, cols) {
      if (quieto) return;
      for (let i = 0; i < nn; i++) { const a = Math.PI * 2 * i / nn + Math.random() * .4, d = 40 + Math.random() * 50;
        texto('jg-chispa', '', 700, `--x:${Math.cos(a) * d}px;--y:${Math.sin(a) * d}px;--c:${azar(cols)}`); }
    }
    function proyectil(desde, emoji, grande) {
      return new Promise(res => {
        if (quieto || !desde || !desde.getBoundingClientRect || !document.body.animate) return res();
        const a = desde.getBoundingClientRect(), b = mo.getBoundingClientRect();
        if (!a.width || !b.width) return res();
        const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, x1 = b.left + b.width / 2, y1 = b.top + b.height / 2;
        const s = document.createElement('span'); s.className = 'jg-proyectil' + (grande ? ' grande' : ''); s.textContent = emoji; document.body.appendChild(s);
        const mx = (x0 + x1) / 2, my = Math.min(y0, y1) - (grande ? 110 : 70), dur = grande ? 650 : 420;
        const anim = s.animate([{ transform: `translate(${x0}px,${y0}px) scale(.5) rotate(0)` }, { transform: `translate(${mx}px,${my}px) scale(${grande ? 2 : 1.4}) rotate(200deg)`, offset: .5 }, { transform: `translate(${x1}px,${y1}px) scale(${grande ? 1.6 : .9}) rotate(400deg)` }], { duration: dur, easing: 'cubic-bezier(.4,0,.6,1)' });
        anim.onfinish = () => { s.remove(); res(); }; setTimeout(() => { s.remove(); res(); }, dur + 300);
      });
    }
    function vibrar(p) { try { if (sonido() && navigator.vibrate) navigator.vibrate(p); } catch (e) {} }
    function sacudir(cls) { arena.classList.remove(cls); void arena.offsetWidth; arena.classList.add(cls); }

    // ---------- Acierto: calcula los puntos y lanza el golpe ----------
    function acierto(desde) {
      const t = performance.now() - C.marcaT, W = C.ventana;
      const frac = Math.max(0, Math.min(1, 1 - (t - .2 * W) / (.8 * W)));
      const antes = multDe(C.combo);
      C.combo++; C.comboMax = Math.max(C.comboMax, C.combo);
      const mult = multDe(C.combo), sube = mult > antes;
      // Golpe crítico: doble daño. Sale más si aciertas muy rápido o llevas combo
      const critico = Math.random() < .06 + .2 * frac + (mult >= 2 ? .06 : 0);
      if (critico) C.criticos++;
      const pts = Math.round((100 + 100 * frac) * mult / 10) * 10 * (critico ? 2 : 1);
      C.puntos += pts; congelarRayo(frac); pintarPuntos(); pintarCombo();
      const rapido = frac >= .75;
      if (sube) texto('jg-banner', `¡COMBO ${multTxt(mult)}!`, 1300);
      else if (critico) texto('jg-banner critico', '💥 ¡CRÍTICO!', 1200);
      const emoji = critico ? '💫' : mult >= 3 ? '🔥' : mult >= 2 ? '💥' : rapido ? '⚡' : '⭐';
      // Las estrellas vuelan a la vez; los golpes llegan al monstruo en orden
      const vuelo = proyectil(desde, emoji);
      C.cola = Promise.all([C.cola, vuelo]).then(() => golpe(pts, rapido, mult, critico)).catch(() => {});
      cargar(16 + 14 * frac + (critico ? 10 : 0));
      return { pts, frac, rapido, mult, sube, combo: C.combo, critico };
    }

    // ---------- El Súper golpe: se carga con los aciertos y se lanza tocando el botón ----------
    const bSuper = $('cbSuper');
    function pintarEnergia() {
      const listo = C.energia >= 100;
      bSuper.style.setProperty('--e', C.energia + '%'); bSuper.disabled = !listo; bSuper.classList.toggle('listo', listo);
    }
    function cargar(n) {
      if (C.parado) return;
      const antes = C.energia; C.energia = Math.min(100, C.energia + n); pintarEnergia();
      if (C.energia >= 100 && antes < 100) { texto('jg-banner super', '☄️ ¡SÚPER LISTO!', 1200); if (alSuperListo) alSuperListo(); }
    }
    bSuper.addEventListener('click', () => {
      if (C.energia < 100 || C.parado || !C.m || !C.t0) return;
      C.energia = 0; C.supers++; pintarEnergia();
      const dmg = Math.max(200, Math.round(C.m.max * .4 / 10) * 10);
      C.puntos += dmg; pintarPuntos();
      texto('jg-banner super', '☄️ ¡SÚPER GOLPE!', 1300); sacudir('destello'); vibrar([30, 30, 30]);
      if (alSuper) alSuper();
      const vuelo = proyectil(bSuper, '☄️', true);
      C.cola = Promise.all([C.cola, vuelo]).then(() => golpe(dmg, true, 1, false, true)).catch(() => {});
    });

    async function golpe(pts, rapido, mult, critico, superG) {
      if (C.parado || !C.m) return;
      const m = C.m; m.vida -= pts;
      mo.classList.remove('entra', 'golpe', 'ataca'); void mo.offsetWidth; mo.classList.add('golpe', 'dolor');
      texto('jg-dano' + (superG ? ' super' : critico ? ' critico' : rapido || mult > 1 ? ' fuerte' : ''), `−${fmt(pts)}${superG ? ' ☄️' : critico ? '!!' : rapido ? ' ⚡' : ''}`, 1000, `--x:${rnd(-20, 20)}px`);
      if (superG || Math.random() < .45) texto('jg-burla ay', azar(superG ? ['¡AAAAH!', '¡Socorro!', '¡Mamá!', '¡Qué daño!'] : ['¡Ay!', '¡Uf!', '¡Auch!', '¡Ouch!', '¡Nooo!']), 800);
      chispas(superG ? 22 : critico ? 16 : rapido || mult > 1 ? 12 : 7, superG ? ['#FFD166', '#FF6B57', '#fff', '#A890FF'] : ['#FFD166', '#fff', m.c]);
      if (pts >= 300 || critico) sacudir('tiembla');
      vibrar(pts >= 300 ? 45 : 20);
      pintarVida();
      setTimeout(() => { if (C.m === m && m.vida > 0) mo.classList.remove('dolor'); }, 450);
      if (m.vida <= 0) await ko(m);
    }
    async function ko(m) {
      C.kos++; C.historia.push({ m, vencido: true });
      mo.classList.add('ko');
      texto('jg-ko', 'K.O.!', 1300); chispas(18, ['#FFD166', '#FF6B57', '#45D6AE', '#5DB4F2', '#A890FF', m.c]);
      sacudir('tiembla'); vibrar([40, 40, 80]);
      if (alKO) alKO(m, C.kos);
      await espera(quieto ? 300 : 1100);
      if (C.parado) return;
      C.oleada++; nuevoMonstruo();
    }

    // ---------- Fallo: el monstruo se ríe y ataca; el combo vuelve a x1 ----------
    function fallo({ suave } = {}) {
      const habia = C.combo >= 3; C.combo = 0; pintarCombo();
      if (habia) texto('jg-banner roto', 'Combo roto', 1000);
      if (!C.m || C.parado) return;
      texto('jg-burla', azar(['¡Je, je!', '¡Ja, ja!', '¡Fallaste!', '¡Ñaca, ñaca!', '¡Jo, jo!']), 900);
      if (suave) return;
      mo.classList.remove('entra', 'golpe', 'ataca', 'dolor'); void mo.offsetWidth; mo.classList.add('ataca');
      sacudir('herido'); vibrar(70);
      // Y se cura un poquito (nunca por encima de su vida máxima)
      const m = C.m, cura = Math.min(m.max - m.vida, Math.round(m.max * .05 / 10) * 10);
      if (cura > 0 && m.vida > 0) { m.vida += cura; pintarVida(); texto('jg-dano cura', `+${fmt(cura)} 💚`, 1000, `--x:${rnd(-10, 10)}px`); }
    }

    // ---------- Cuenta atrás 3, 2, 1, ¡ya! ----------
    async function empezar(tono) {
      nuevoMonstruo();
      const caja = document.createElement('div'); caja.className = 'jg-ya'; el.appendChild(caja);
      for (const [t, f] of [['3', 520], ['2', 520], ['1', 520], ['¡YA!', 880]]) {
        caja.innerHTML = `<b>${t}</b>`; if (tono) tono([[f, t === '¡YA!' ? .3 : .12, 'square', .07]]);
        await espera(quieto ? 250 : 620);
        if (C.parado) { caja.remove(); return false; }
      }
      caja.remove(); C.t0 = performance.now();
      return true;
    }

    // Espera a que acaben los golpes y el K.O. que estén en marcha
    const calma = () => C.cola.then(() => espera(80));

    function parar() {
      if (C.parado) return resumen();
      C.parado = true; clearInterval(tReloj); clearInterval(tPts); clearTimeout(C.tLleno); bSuper.disabled = true;
      C.ms = C.t0 ? performance.now() - C.t0 : 0;
      // El que está en el ring se escapa (si acaba de llegar y no ha recibido ningún golpe, no cuenta)
      if (C.m && C.m.vida > 0 && C.m.vida < C.m.max) C.historia.push({ m: C.m, vencido: false, pct: Math.max(1, Math.round(C.m.vida / C.m.max * 100)) });
      return resumen();
    }
    const resumen = () => ({ puntos: C.puntos, ms: C.ms || 0, comboMax: C.comboMax, kos: C.kos, historia: C.historia, supers: C.supers, criticos: C.criticos });

    return { marca, acierto, fallo, empezar, calma, parar, get combo() { return C.combo; } };
  }

  // El álbum de monstruos: qué hace cada uno y cómo se vence de verdad (un truco de estudio)
  const FICHAS = {
    Despiste: 'Aparece cuando estudias con la tele puesta. Se vence apagando las pantallas.',
    Pereza: 'Siempre dice «luego, luego». Se vence empezando por lo más fácil.',
    'Borrón': 'Ensucia los cuadernos. Se vence escribiendo despacio y con buena letra.',
    'Tachón': 'Le encanta tachar. Se vence pensando un poco antes de escribir.',
    'Lío': 'Mezcla todos los apuntes. Se vence con la mesa y la mochila ordenadas.',
    Prisas: 'Te hace contestar sin leer. Se vence leyendo la pregunta dos veces.',
    Bostezo: 'Llega cuando duermes poco. Se vence yéndote pronto a la cama.',
    Olvido: 'Borra lo que estudiaste. Se vence repasando un poquito cada día.',
    Garabato: 'Pinta monigotes en los deberes. Se vence haciendo primero los deberes y luego los dibujos.',
    'Remolón': 'Nunca quiere empezar. Se vence con un reloj: ¡diez minutos y a por ello!',
    Mancha: 'Deja migas de merienda en el libro. Se vence merendando antes de estudiar.',
    Desorden: 'Esconde el lápiz y la goma. Se vence preparando todo antes de empezar.'
  };

  window.JUEGOS_COMBATE = { crear, monstruoSVG, reloj, fmt, multDe, multTxt, NOMBRES, FICHAS };
})();
