/* «ClasUno en 1 minuto» (portada, #pelicula): una pantalla fija que avanza con el scroll como un vídeo.
   · El avance (p) va de 0 a 8: el paso es su parte entera. Cada escena recibe --t (0 → 1) con lo construida que está,
     y sus piezas .sc aparecen entre --a y --b (el estilo está en index.html, «ClasUno en 1 minuto»).
   · Cada scroll lleva a un paso: al soltar, la página se coloca en el siguiente (o en el anterior si se sube).
   · La barra de abajo es como la de un vídeo: un capítulo por paso, se puede pulsar para ir a él. */
(() => {
  const sec = document.getElementById('pelicula'); if (!sec) return;
  const textos = [...sec.querySelectorAll('.peli-txt')], escenas = [...sec.querySelectorAll('.escena')];
  const n = escenas.length, pista = sec.querySelector('.peli-pista'), tiempo = sec.querySelector('.peli-tiempo');
  const url = sec.querySelector('.peli-url'), play = sec.querySelector('.peli-play'), desliza = sec.querySelector('.peli-desliza');
  const quieto = !!(window.MOV && MOV.quieto) || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DURA = 60, LISTA = .62; // «1:00» en la barra; a qué parte de cada paso está su escena completa (y donde se para)
  sec.classList.add('vivo'); sec.style.setProperty('--n', n);

  pista.innerHTML = textos.map((t, i) => `<button type="button" class="peli-cap" data-i="${i}" aria-label="Paso ${i + 1}: ${t.querySelector('h2').textContent}"><span>${t.dataset.corto}</span></button>`).join('');
  const caps = [...pista.querySelectorAll('.peli-cap')];

  const rango = () => { const ini = sec.getBoundingClientRect().top + scrollY; return { ini, largo: Math.max(1, sec.offsetHeight - innerHeight) }; };
  const posDe = i => { const { ini, largo } = rango(); return Math.round(ini + (i + LISTA) * largo / n); };
  const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const num = x => x.toFixed(2).replace('.', ',').replace(',00', '');

  // Escena 6: los asientos del grupo se llenan y el precio por familia baja (70 %, 58 %, 50 % del individual)
  const grupo = sec.querySelector('[data-grupo]'), BASE = 22, FACTOR = [1, .7, .58, .5];
  const TXT_GRUPO = ['la hora · solo tú: clase individual', 'la hora por alumno · 30 % menos', 'la hora por alumno · 42 % menos', 'la hora por alumno · la mitad'];
  let ultimosGrupo = -1;
  function pintarGrupo(t) {
    const dentro = 1 + [.2, .4, .6].filter(x => t >= x).length;
    if (dentro === ultimosGrupo) return; ultimosGrupo = dentro;
    grupo.querySelectorAll('.e-asientos span').forEach((s, k) => s.classList.toggle('lleno', k < dentro));
    grupo.querySelector('[data-precio]').textContent = num(BASE * FACTOR[dentro - 1]) + ' €';
    grupo.querySelector('[data-precio-txt]').textContent = TXT_GRUPO[dentro - 1];
    grupo.querySelector('[data-barra]').style.transform = `scaleX(${FACTOR[dentro - 1]})`;
  }

  let actual = -1, p = 0;
  function pintar() {
    const { ini, largo } = rango();
    p = Math.min(n, Math.max(0, (scrollY - ini) / largo * n));
    const i = Math.min(n - 1, Math.floor(p));
    escenas.forEach((e, k) => e.style.setProperty('--t', quieto ? 1 : Math.min(1, Math.max(0, (p - k) / LISTA)).toFixed(3)));
    if (i !== actual) {
      actual = i;
      textos.forEach((t, k) => { t.classList.toggle('activo', k === i); t.classList.toggle('antes', k < i); t.inert = k !== i; });
      escenas.forEach((e, k) => { e.classList.toggle('activo', k === i); e.classList.toggle('antes', k < i); });
      caps.forEach((c, k) => k === i ? c.setAttribute('aria-current', 'step') : c.removeAttribute('aria-current'));
      sec.style.setProperty('--peli-ac', getComputedStyle(escenas[i]).getPropertyValue('--c').trim());
      url.textContent = escenas[i].dataset.url;
    }
    caps.forEach((c, k) => c.style.setProperty('--f', Math.min(1, Math.max(0, p - k)).toFixed(3)));
    tiempo.textContent = `${mmss(p / n * DURA)} / ${mmss(DURA)}`;
    desliza.classList.toggle('fuera', p > .25);
    if (grupo) pintarGrupo(quieto ? 1 : Math.min(1, Math.max(0, (p - 5) / LISTA)));
  }
  let pedido = false;
  const pedir = () => { if (!pedido) { pedido = true; requestAnimationFrame(() => { pedido = false; pintar(); }); } };

  // Un paso por scroll: al soltar, colocarse en el paso siguiente o en el anterior según hacia dónde se ha movido
  let ultimo = null, tParado, mio = false, tocando = false;
  const irA = i => { ultimo = i; mio = true; scrollTo({ top: posDe(i), behavior: quieto ? 'auto' : 'smooth' }); };
  function alParar() {
    play.classList.remove('va');
    if (tocando) return;
    if (mio) { mio = false; return; }
    const { ini, largo } = rango();
    if (scrollY < ini - 1) { ultimo = -1; return; }            // por encima: al bajar, va al paso 1
    if (scrollY > ini + largo + 1) { ultimo = n; return; }     // por debajo: al subir, va al último
    if (ultimo === null) ultimo = Math.max(0, Math.min(n - 1, Math.round(p - LISTA)));
    const d = p - (ultimo + LISTA);
    if (Math.abs(d) < .04) return;
    const obj = d > 0 ? ultimo + Math.max(1, Math.round(d)) : ultimo - Math.max(1, Math.round(-d));
    if (obj < 0 || obj > n - 1) { ultimo = obj < 0 ? -1 : n; return; } // al principio o al final se sale sin frenar
    irA(obj);
  }
  addEventListener('scroll', () => { pedir(); play.classList.add('va'); clearTimeout(tParado); tParado = setTimeout(alParar, 150); }, { passive: true });
  addEventListener('touchstart', () => { tocando = true; }, { passive: true });
  addEventListener('touchend', () => { tocando = false; clearTimeout(tParado); tParado = setTimeout(alParar, 220); }, { passive: true });
  addEventListener('resize', pedir);
  // Al cambiar entre tema claro y oscuro, el color del paso cambia
  new MutationObserver(() => { actual = -1; pedir(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  pista.addEventListener('click', e => { const c = e.target.closest('.peli-cap'); if (c) irA(+c.dataset.i); });
  pintar();
})();
