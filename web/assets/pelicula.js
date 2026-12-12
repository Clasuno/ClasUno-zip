/* «Así funciona ClasUno» (portada, #pelicula): una pantalla fija que avanza con el scroll, como un vídeo que mueves con la rueda.
   · 5 pasos (4 en el móvil: sin «Grupos»), cada uno con un tramo corto de scroll (38svh; 40svh en el móvil).
   · El avance (p) va de 0 al número de pasos y se suaviza (ps) para que todo se deslice aunque la rueda vaya a saltos.
   · Cada escena, sus tarjetas flotantes y su texto reciben --in / --out (entrar y salir) y --t (lo construida que está).
     El estilo está en index.html, «Así funciona ClasUno».
   · La «cámara» (--giro, --cabeceo, --zoom) se mueve entre pasos y se queda quieta en cada uno.
   · Un cursor recorre la pantalla y hace clic; en la pizarra, un boli dibuja la curva; en el grupo, el precio baja.
   · El scroll es siempre libre (nada salta ni se bloquea): cada paso tiene un tramo en el que se queda quieto y la
     transición va entre uno y otro, así que se avanza «paso a paso» sin forzar la página.
   · Al entrar, la portada se aleja (--sal en .portada); al final, la hoja #explora sube tapando la pantalla (--fin)
     y empieza la web normal. «Saltar presentación» lleva directo a esa hoja.
   · .ligero (móvil o poca potencia) quita los desenfoques; .quieto (menos movimiento) deja solo fundidos. */
(() => {
  const sec = document.getElementById('pelicula'); if (!sec) return;
  const $$ = s => [...sec.querySelectorAll(s)];
  // En el móvil la presentación es más corta: fuera los pasos marcados data-movil="no" (su texto, su escena y sus tarjetas)
  if (matchMedia('(max-width: 900px)').matches) $$('[data-movil="no"]').forEach(el => {
    if (el.classList.contains('escena')) $$(`.flota[data-i="${el.dataset.i}"]`).forEach(f => f.remove());
    el.remove();
  });
  const textos = $$('.peli-txt'), escenas = $$('.escena'), n = escenas.length;
  // Las tarjetas flotantes van con la escena del mismo data-i (puede haber dos por escena; --d retrasa la segunda)
  const flotasDe = escenas.map(e => $$(`.flota[data-i="${e.dataset.i}"]`));
  const dos = x => String(x).padStart(2, '0');
  textos.forEach((t, i) => { t.querySelector('.peli-num').innerHTML = `${dos(i + 1)} <span>/ ${dos(n)}</span>`; });
  const pista = sec.querySelector('.peli-pista'), url = sec.querySelector('.peli-url'), escenario = sec.querySelector('.peli-escenario');
  const pantalla = sec.querySelector('.peli-pantalla'), cursor = sec.querySelector('.peli-cursor'), fin = sec.querySelector('.peli-fin');
  const portada = document.getElementById('portada'), rejilla = portada && portada.querySelector('.portada-rejilla');
  const quieto = !!(window.MOV && MOV.quieto) || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const LISTA = .62; // a qué parte de cada paso está su escena completa (ahí se queda quieta un rato)
  const QUIETO = .2;  // parte del tramo de cada paso, a cada lado, en la que la escena no se mueve
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const sm = x => { x = cl(x); return x * x * (3 - 2 * x); };
  const pon = (el, k, v) => el.style.setProperty(k, typeof v === 'number' ? v.toFixed(4) : v);
  sec.classList.add('vivo'); sec.style.setProperty('--n', n);
  const ligero = matchMedia('(max-width: 900px), (pointer: coarse)').matches || (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
  sec.classList.toggle('ligero', ligero); sec.classList.toggle('quieto', quieto); if (portada) portada.classList.toggle('quieto', quieto);

  // Títulos palabra a palabra (la última, en el color del paso)
  textos.forEach(t => {
    const h = t.querySelector('h2'), pals = h.textContent.trim().split(/\s+/);
    h.textContent = '';
    pals.forEach((w, k) => {
      const s = document.createElement('span');
      s.className = 'pal' + (k === pals.length - 1 ? ' clave' : ''); s.textContent = w;
      s.style.cssText = `--w:${k};--nw:${pals.length}`;
      h.append(s, k < pals.length - 1 ? ' ' : '');
    });
  });

  // Rayas de los pasos (se pueden pulsar)
  pista.innerHTML = textos.map((t, i) => `<button type="button" class="peli-cap" data-i="${i}" aria-label="Paso ${i + 1}: ${t.querySelector('h2').textContent}"></button>`).join('');
  const caps = [...pista.querySelectorAll('.peli-cap')];

  // Colores de cada paso (cambian con el tema) para mezclar la luz de un paso al siguiente
  let colores = [];
  const leerColores = () => { colores = escenas.map(e => { const h = getComputedStyle(e).getPropertyValue('--c').trim().replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) || 0); }); };
  const mezcla = (a, b, f) => `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * f)).join(',')})`;
  leerColores();

  // Cursor: por dónde pasa en cada escena (según su data-i), por qué elemento o punto de la pantalla, cuándo llega (t) y si hace clic
  const CURSOR = {
    0: [{ x: .92, y: 1.08, t: 0 }, { s: '.e-bus>i', t: .34, clic: .38 }, { s: '.e-prof', t: .78 }],
    1: [{ x: .95, y: .15, t: 0 }, { s: '.e-checks li:nth-child(1)', t: .2 }, { s: '.e-checks li:nth-child(4)', t: .58 }],
    5: [{ x: .08, y: 1.05, t: 0 }, { s: '.asiento:nth-child(2)', t: .2 }, { s: '.asiento:nth-child(4)', t: .58 }, { s: '.e-precio b', t: .9 }]
  };
  const centro = (el, esc) => { let x = el.offsetWidth / 2, y = el.offsetHeight / 2, nodo = el; while (nodo && nodo !== esc) { x += nodo.offsetLeft; y += nodo.offsetTop; nodo = nodo.offsetParent; } return [x + esc.offsetLeft, y + esc.offsetTop]; };
  const puntoDe = (w, esc) => { if (w.s) { const el = esc.querySelector(w.s); if (el) return centro(el, esc); } return [w.x * pantalla.clientWidth, w.y * pantalla.clientHeight]; };
  const io = x => x < .5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2;
  function moverCursor(k, t, vis) {
    const ruta = CURSOR[escenas[k].dataset.i];
    if (!ruta || quieto) { pon(cursor, '--cv', 0); return; }
    const esc = escenas[k]; let j = 0;
    while (j < ruta.length - 1 && t > ruta[j + 1].t) j++;
    const a = ruta[j], b = ruta[Math.min(j + 1, ruta.length - 1)], f = b === a ? 1 : io(cl((t - a.t) / (b.t - a.t)));
    const [ax, ay] = puntoDe(a, esc), [bx, by] = puntoDe(b, esc);
    pon(cursor, '--cx', (ax + (bx - ax) * f - 4).toFixed(1) + 'px'); pon(cursor, '--cy', (ay + (by - ay) * f - Math.sin(f * Math.PI) * 26 - 3).toFixed(1) + 'px');
    let clic = 0, onda = 0;
    ruta.forEach(w => { if (w.clic == null) return; const d = (t - w.clic) / .08; if (d >= 0 && d <= 1) { clic = Math.sin(d * Math.PI); onda = d; } });
    pon(cursor, '--clic', clic); pon(cursor, '--onda', onda); pon(cursor, '--cv', vis);
  }

  // Pizarra: el boli sigue la curva mientras se dibuja, y la profe «habla»
  const curva = sec.querySelector('.e-curva'), boli = sec.querySelector('.e-boli'), caraProfe = sec.querySelector('.e-caras span');
  const largoCurva = curva ? curva.getTotalLength() : 0;
  function pintarPizarra(t) {
    if (!curva) return;
    const k = cl((t - .24) / (.6 - .24)), pt = curva.getPointAtLength(k * largoCurva);
    boli.setAttribute('cx', pt.x.toFixed(1)); boli.setAttribute('cy', pt.y.toFixed(1));
    pon(boli, '--boli', Math.min(k * 12, (1 - k) * 12, 1));
    if (caraProfe) pon(caraProfe, '--habla', k > 0 && k < 1 ? Math.abs(Math.sin(k * Math.PI * 9)) : 0);
  }

  // Grupo: entra cada alumno y el precio por familia baja poco a poco (70 %, 58 %, 50 % del individual)
  const grupo = sec.querySelector('[data-grupo]'), BASE = 22, FACTOR = [1, .7, .58, .5];
  const TXT_GRUPO = ['la hora · solo tú: clase individual', 'la hora por alumno · 30 % menos', 'la hora por alumno · 42 % menos', 'la hora por alumno · la mitad'];
  const asientos = grupo ? [...grupo.querySelectorAll('.asiento')].slice(1).map(s => [parseFloat(s.style.getPropertyValue('--a')), parseFloat(s.style.getPropertyValue('--b'))]) : [];
  function pintarGrupo(t) {
    if (!grupo) return;
    const dentro = 1 + asientos.reduce((s, [a, b]) => s + cl((t - a) / (b - a)), 0), j = Math.min(2, Math.floor(dentro - 1)), f = dentro - 1 - j;
    const factor = FACTOR[j] + (FACTOR[j + 1] - FACTOR[j]) * f;
    grupo.querySelector('[data-precio]').textContent = (BASE * factor).toFixed(2).replace('.', ',').replace(',00', '') + ' €';
    grupo.querySelector('[data-precio-txt]').textContent = TXT_GRUPO[Math.round(dentro) - 1];
    grupo.querySelector('[data-barra]').style.transform = `scaleX(${factor.toFixed(4)})`;
  }

  // Cada paso ocupa un tramo de scroll igual (el margen de arriba de la hoja final, dividido entre los pasos)
  let tramo = 1;
  const medir = () => { tramo = Math.max(1, parseFloat(getComputedStyle(fin).marginTop) / n); };
  const ini = () => sec.getBoundingClientRect().top + scrollY;
  const posDe = i => Math.round(ini() + (i + LISTA) * tramo);
  const avance = () => (scrollY - ini()) / tramo; // sin recortar: negativo antes de llegar
  // Del scroll a la historia: en cada paso, un tramo quieto antes y después de la escena completa; entre medias, la transición.
  // Antes del primer paso y después del último, tal cual.
  const historia = p => {
    const q = p - LISTA; if (q <= 0 || q >= n - 1 || quieto) return p;
    const j = Math.floor(q), r = q - j;
    return LISTA + j + (r < QUIETO ? 0 : r > 1 - QUIETO ? 1 : sm((r - QUIETO) / (1 - 2 * QUIETO)));
  };

  let actual = -1;
  function pintar(ps) {
    const pc = cl(ps, 0, n), i = Math.min(n - 1, Math.floor(pc));
    let mejor = 0, vMejor = -1;
    escenas.forEach((e, k) => {
      const u = ps - k, t = quieto ? 1 : cl((u + .16) / (LISTA + .16)); // empieza a montarse mientras entra
      const eIn = k === 0 ? sm((ps + 1) / .8) : sm((u + .2) / .3), eOut = k === n - 1 ? 0 : sm((u - .8) / .3);
      const tIn = k === 0 ? sm((ps + 1.1) / .9) : sm((u + .1) / .45), tOut = k === n - 1 ? 0 : sm((u - .8) / .2);
      pon(e, '--in', eIn); pon(e, '--out', eOut); pon(e, '--t', t);
      flotasDe[k].forEach(f => { pon(f, '--t', t); pon(f, '--out', eOut); });
      pon(textos[k], '--in', quieto ? 1 : tIn); pon(textos[k], '--out', tOut);
      const vis = eIn * (1 - eOut); if (vis > vMejor) { vMejor = vis; mejor = k; }
      if (e.classList.contains('e-sala')) pintarPizarra(t);
      if (e === grupo) pintarGrupo(t);
    });
    moverCursor(mejor, quieto ? 1 : cl((ps - mejor + .16) / (LISTA + .16)), vMejor);

    // Cámara: se balancea al pasar de un paso a otro y se queda quieta en cada uno; al llegar, se acerca y se endereza
    const d = ps - LISTA, peso = quieto || ps > n - 1 + LISTA ? 0 : 1, llega = quieto ? 1 : sm((ps + 1.2) / 1.2);
    const giro = Math.sin(2 * Math.PI * d) * 7 * peso;
    pon(escenario, '--giro', giro);
    pon(escenario, '--cabeceo', (1 - Math.cos(2 * Math.PI * d)) * 2.5 * peso + (1 - llega) * 18);
    pon(escenario, '--zoom', (1 - (1 - Math.cos(2 * Math.PI * d)) / 2 * .06 * peso) * (.86 + .14 * llega));
    pon(sec, '--giro', giro);
    pon(sec, '--avance', pc / n);

    // La luz cambia de color poco a poco entre un paso y el siguiente
    const m = cl(ps - .8, 0, n - 1), k0 = Math.floor(m), f = sm((m - k0) / .3);
    sec.style.setProperty('--peli-ac', mezcla(colores[k0], colores[Math.min(n - 1, k0 + 1)], f));
    caps.forEach((c, k) => pon(c, '--f', cl(pc - k)));

    if (i !== actual) {
      actual = i;
      textos.forEach((t, k) => { t.inert = k !== i; });
      caps.forEach((c, k) => k === i ? c.setAttribute('aria-current', 'step') : c.removeAttribute('aria-current'));
      url.textContent = escenas[i].dataset.url;
    }
  }

  // Entrada y salida: la portada se aleja al bajar y, al final, la pantalla se aleja mientras sube la hoja de cierre (sin suavizar: van pegadas al scroll)
  function bordes() {
    if (portada) portada.classList.toggle('lejos', scrollY > 60); // el atajo «Ir directo a todos los apartados» solo en la primera pantalla
    if (rejilla && !quieto) {
      const r = rejilla.getBoundingClientRect();
      // En el móvil la portada (texto, buscador, cifras y foto) es más alta que la pantalla: si se apagara desde arriba,
      // la foto ya saldría desvaída al llegar a ella. Ahí se apaga solo cuando su final (la foto) se va por arriba.
      const alta = r.height > innerHeight * .85;
      pon(portada, '--sal', alta ? cl((innerHeight * .35 - r.bottom) / (innerHeight * .35)) : r.top < 0 ? cl(-r.top / (r.height * .75)) : 0);
    }
    const f = cl(1 - fin.getBoundingClientRect().top / innerHeight);
    pon(sec, '--fin', quieto ? 0 : sm(f));
  }

  // Suavizado: el avance que se pinta (ps) persigue al del scroll (p)
  medir();
  let ps = historia(avance()), corriendo = false, tAnt = 0;
  function bucle(ahora) {
    const dt = Math.min(64, ahora - (tAnt || ahora - 16)); tAnt = ahora;
    bordes();
    const p = historia(avance());
    ps = quieto ? p : ps + (p - ps) * (1 - Math.exp(-dt / 90));
    if (Math.abs(p - ps) < .0004) ps = p;
    pintar(ps);
    if (ps !== p) requestAnimationFrame(bucle); else { corriendo = false; tAnt = 0; }
  }
  const pedir = () => { if (!corriendo) { corriendo = true; requestAnimationFrame(bucle); } };

  // Las rayas llevan a su paso (el scroll del usuario nunca se corrige solo)
  const irA = i => scrollTo({ top: posDe(i), behavior: quieto ? 'auto' : 'smooth' });
  addEventListener('scroll', pedir, { passive: true });
  addEventListener('resize', () => { medir(); pedir(); });
  // Al cambiar entre tema claro y oscuro cambian los colores de los pasos
  new MutationObserver(() => { leerColores(); pintar(ps); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  pista.addEventListener('click', e => { const c = e.target.closest('.peli-cap'); if (c) irA(+c.dataset.i); });
  bordes(); pintar(ps);
})();
