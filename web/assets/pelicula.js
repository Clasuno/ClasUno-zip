/* «Así funciona ClasUno» (portada, #pelicula): una pantalla fija que avanza con el scroll, como un vídeo que mueves con la rueda.
   · El avance (p) va de 0 a 8 y se suaviza (ps) para que todo se deslice aunque la rueda vaya a saltos.
   · Cada escena, su tarjeta flotante y su texto reciben --in / --out (entrar y salir) y --t (lo construida que está).
     El estilo está en index.html, «Así funciona ClasUno».
   · La «cámara» (--giro, --cabeceo, --zoom) se mueve entre pasos y se queda quieta en cada uno.
   · Un cursor recorre la pantalla y hace clic; en la pizarra, un boli dibuja la curva; en el grupo, el precio baja.
   · Cada scroll lleva a un paso: al soltar, la página se coloca en el siguiente (o en el anterior si se sube). */
(() => {
  const sec = document.getElementById('pelicula'); if (!sec) return;
  const $$ = s => [...sec.querySelectorAll(s)];
  const textos = $$('.peli-txt'), escenas = $$('.escena'), flotas = $$('.flota'), n = escenas.length;
  const pista = sec.querySelector('.peli-pista'), url = sec.querySelector('.peli-url'), escenario = sec.querySelector('.peli-escenario');
  const pantalla = sec.querySelector('.peli-pantalla'), cursor = sec.querySelector('.peli-cursor');
  const quieto = !!(window.MOV && MOV.quieto) || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const LISTA = .62; // a qué parte de cada paso está su escena completa (y donde se para la página)
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const sm = x => { x = cl(x); return x * x * (3 - 2 * x); };
  const pon = (el, k, v) => el.style.setProperty(k, typeof v === 'number' ? v.toFixed(4) : v);
  sec.classList.add('vivo'); sec.style.setProperty('--n', n);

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

  // Cursor: por dónde pasa en cada escena (elemento o punto de la pantalla), cuándo llega (t) y si hace clic
  const CURSOR = {
    0: [{ x: .92, y: 1.08, t: 0 }, { s: '.e-bus>i', t: .34, clic: .38 }, { s: '.e-prof', t: .78 }],
    1: [{ x: .95, y: .15, t: 0 }, { s: '.e-checks li:nth-child(1)', t: .2 }, { s: '.e-checks li:nth-child(4)', t: .58 }],
    2: [{ x: .9, y: 1.05, t: 0 }, { s: '.e-semana .sel', t: .16, clic: .2 }, { s: '.e-horas .sel', t: .3, clic: .34 }, { s: '.e-prueba', t: .6 }],
    4: [{ x: .95, y: .08, t: 0 }, { s: '.e-fila', t: .25 }, { s: '.e-graf', t: .8 }],
    5: [{ x: .08, y: 1.05, t: 0 }, { s: '.asiento:nth-child(2)', t: .2 }, { s: '.asiento:nth-child(4)', t: .58 }, { s: '.e-precio b', t: .9 }],
    7: [{ x: .95, y: 1.05, t: 0 }, { s: '.e-dias .examen', t: .56, clic: .6 }]
  };
  const centro = (el, esc) => { let x = el.offsetWidth / 2, y = el.offsetHeight / 2, nodo = el; while (nodo && nodo !== esc) { x += nodo.offsetLeft; y += nodo.offsetTop; nodo = nodo.offsetParent; } return [x + esc.offsetLeft, y + esc.offsetTop]; };
  const puntoDe = (w, esc) => { if (w.s) { const el = esc.querySelector(w.s); if (el) return centro(el, esc); } return [w.x * pantalla.clientWidth, w.y * pantalla.clientHeight]; };
  const io = x => x < .5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2;
  function moverCursor(k, t, vis) {
    const ruta = CURSOR[k];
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

  const rango = () => { const ini = sec.getBoundingClientRect().top + scrollY; return { ini, largo: Math.max(1, sec.offsetHeight - innerHeight) }; };
  const posDe = i => { const { ini, largo } = rango(); return Math.round(ini + (i + LISTA) * largo / n); };
  const avance = () => { const { ini, largo } = rango(); return (scrollY - ini) / largo * n; }; // sin recortar: negativo antes de llegar

  let actual = -1;
  function pintar(ps) {
    const pc = cl(ps, 0, n), i = Math.min(n - 1, Math.floor(pc));
    let mejor = 0, vMejor = -1;
    escenas.forEach((e, k) => {
      const u = ps - k, t = quieto ? 1 : cl((u + .16) / (LISTA + .16)); // empieza a montarse mientras entra
      const eIn = k === 0 ? sm((ps + 1) / .8) : sm((u + .2) / .3), eOut = k === n - 1 ? 0 : sm((u - .8) / .3);
      const tIn = k === 0 ? sm((ps + 1.1) / .9) : sm((u + .1) / .45), tOut = k === n - 1 ? 0 : sm((u - .8) / .2);
      pon(e, '--in', eIn); pon(e, '--out', eOut); pon(e, '--t', t);
      if (flotas[k]) { pon(flotas[k], '--t', t); pon(flotas[k], '--out', eOut); }
      pon(textos[k], '--in', quieto ? 1 : tIn); pon(textos[k], '--out', tOut);
      const vis = eIn * (1 - eOut); if (vis > vMejor) { vMejor = vis; mejor = k; }
      if (k === 3) pintarPizarra(t);
      if (k === 5) pintarGrupo(t);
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

  // Suavizado: el avance que se pinta (ps) persigue al del scroll (p)
  let ps = avance(), corriendo = false, tAnt = 0;
  function bucle(ahora) {
    const dt = Math.min(64, ahora - (tAnt || ahora - 16)); tAnt = ahora;
    const p = avance();
    ps = quieto ? p : ps + (p - ps) * (1 - Math.exp(-dt / 90));
    if (Math.abs(p - ps) < .0004) ps = p;
    pintar(ps);
    if (ps !== p) requestAnimationFrame(bucle); else { corriendo = false; tAnt = 0; }
  }
  const pedir = () => { if (!corriendo) { corriendo = true; requestAnimationFrame(bucle); } };

  // Un paso por scroll: al soltar, colocarse en el paso siguiente o en el anterior según hacia dónde se ha movido
  let ultimo = null, tParado, mio = false, tocando = false;
  const irA = i => { ultimo = i; mio = true; scrollTo({ top: posDe(i), behavior: quieto ? 'auto' : 'smooth' }); };
  function alParar() {
    if (tocando) return;
    if (mio) { mio = false; return; }
    const p = avance();
    if (p < 0) { ultimo = -1; return; }   // por encima: al bajar, va al paso 1
    if (p > n) { ultimo = n; return; }    // por debajo: al subir, va al último
    if (ultimo === null) ultimo = cl(Math.round(p - LISTA), 0, n - 1);
    const d = p - (ultimo + LISTA);
    if (Math.abs(d) < .04) return;
    const obj = d > 0 ? ultimo + Math.max(1, Math.round(d)) : ultimo - Math.max(1, Math.round(-d));
    if (obj < 0 || obj > n - 1) { ultimo = obj < 0 ? -1 : n; return; } // al principio o al final se sale sin frenar
    irA(obj);
  }
  addEventListener('scroll', () => { pedir(); clearTimeout(tParado); tParado = setTimeout(alParar, 150); }, { passive: true });
  addEventListener('touchstart', () => { tocando = true; }, { passive: true });
  addEventListener('touchend', () => { tocando = false; clearTimeout(tParado); tParado = setTimeout(alParar, 220); }, { passive: true });
  addEventListener('resize', pedir);
  // Al cambiar entre tema claro y oscuro cambian los colores de los pasos
  new MutationObserver(() => { leerColores(); pintar(ps); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  pista.addEventListener('click', e => { const c = e.target.closest('.peli-cap'); if (c) irA(+c.dataset.i); });
  pintar(ps);
})();
