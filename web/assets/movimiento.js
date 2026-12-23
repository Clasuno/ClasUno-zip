/* ClasUno · movimiento (v7, 22-dic-2026: poco y con motivo)
   Animaciones comunes de toda la web. Lo carga comun.js en todas las páginas; no hace falta añadirlo a mano.
   Cada efecto se activa con una clase o un data-atributo (lista completa en estilo.css → «MOVIMIENTO»).
   Si el sistema pide «reducir movimiento», solo se dejan las cosas visibles y quietas.
   Para contenido que se pinta después (paneles, listas): llamar a window.MOV.refrescar() o observarApariciones(). */
(() => {
  if (window.MOV) return;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const raf = requestAnimationFrame;
  const html = document.documentElement;

  /* ---------- Apariciones ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const n = e.target;
    if (n.classList.contains('aparece')) n.classList.add('visto');
    if (n.hasAttribute('data-contar')) contar(n);
    io.unobserve(n);
  }), { threshold: .14, rootMargin: '0px 0px -6% 0px' });

  // Hijos que entran uno detrás de otro
  function escalonar(raiz) {
    raiz.querySelectorAll('[data-escalonado]:not([data-esc-hecho])').forEach(c => {
      c.dataset.escHecho = '1';
      const paso = +c.dataset.escalonado || 90;
      [...c.children].forEach((h, i) => { h.classList.add('aparece'); h.style.setProperty('--retraso', (i * paso / 1000) + 's'); });
    });
  }

  // Números que cuentan
  function contar(n) {
    const fin = parseFloat(n.dataset.contar), dec = +(n.dataset.decimales || 0), suf = n.dataset.sufijo || '', pre = n.dataset.prefijo || '';
    const fmt = v => pre + v.toLocaleString('es-ES', { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: 'always' }) + suf;
    if (isNaN(fin)) return;
    if (quieto) { n.textContent = fmt(fin); return; }
    const dur = +(n.dataset.duracion || 1600), t0 = performance.now();
    const paso = t => { const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 4); n.textContent = fmt(fin * e); if (p < 1) raf(paso); };
    raf(paso);
  }

  /* ---------- iPhone de muestra (.iphone[data-pasa]): sus pantallas (.ip-vista) pasan solas, como en la app ----------
     Solo mientras se ve en pantalla; con «reducir movimiento» se queda en la primera. data-pasa = milisegundos por pantalla. */
  const ioMovil = new IntersectionObserver(es => es.forEach(e => { e.target.dataset.seVe = e.isIntersecting ? '1' : ''; }), { threshold: .25 });
  function pasarPantallas(raiz) {
    raiz.querySelectorAll('.iphone[data-pasa]:not([data-pasando])').forEach(m => {
      m.dataset.pasando = '';
      const vs = [...m.querySelectorAll('.ip-vista')], pestanas = [...m.querySelectorAll('.ip-barra span')];
      if (vs.length < 2 || quieto) return;
      let i = Math.max(0, vs.findIndex(v => v.classList.contains('activa')));
      ioMovil.observe(m);
      const mostrar = n => {
        if (n === i) return;
        const sale = vs[i]; sale.classList.remove('activa'); sale.classList.add('sale'); setTimeout(() => sale.classList.remove('sale'), 560);
        m.classList.toggle('ip-vuelve', n < i); // hacia atrás, entra por la izquierda
        i = n; vs[i].classList.remove('sale'); vs[i].classList.add('activa');
        const p = +vs[i].dataset.pestana; if (p >= 0) pestanas.forEach((s, k) => s.classList.toggle('on', k === p)); // la pestaña de abajo sigue a la pantalla
        m.dispatchEvent(new CustomEvent('pantalla', { detail: i })); // para quien enseñe en qué pantalla va (puntos de la portada)
      };
      // Tocarlo (o hacer clic) lo para y lo vuelve a poner en marcha; elegir una pantalla desde fuera (evento «ir») lo deja parado en ella
      m.addEventListener('click', e => {
        // Como en la app: las pestañas de abajo y lo que lleva data-ir-a (un profe, «Reservar»…) cambian de pantalla
        const pes = pestanas.indexOf(e.target.closest('.ip-barra span')), ir = e.target.closest('[data-ir-a]');
        const n = pes >= 0 ? vs.findIndex(v => +v.dataset.pestana === pes) : ir ? +ir.dataset.irA : -1;
        if (n >= 0) { m.setAttribute('data-parado', ''); mostrar(n); } else if (pes < 0) m.toggleAttribute('data-parado');
      });
      m.addEventListener('ir', e => { m.setAttribute('data-parado', ''); mostrar(e.detail); });
      // Cada pantalla dura lo suyo (data-dura); si no lo dice, data-pasa. El reloj vuelve a empezar al cambiar de pantalla
      let desde = Date.now(); m.addEventListener('pantalla', () => { desde = Date.now(); });
      setInterval(() => {
        // Quieto si no se ve, si la pestaña está escondida, si está parado o mientras el ratón o el foco están encima (para poder leerlo)
        if (!m.dataset.seVe || document.hidden) { desde = Date.now(); return; }
        if (m.hasAttribute('data-parado') || m.matches(':hover, :focus-within')) return;
        if (Date.now() - desde >= (+vs[i].dataset.dura || +m.dataset.pasa || 4200)) mostrar((i + 1) % vs.length);
      }, 250);
    });
  }

  // Lo que se mueve con el scroll (paralaje, iPhone que se levanta): solo se recalcula lo que está cerca de la pantalla
  const cerca = new Set();
  const ioCerca = 'IntersectionObserver' in window ? new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? cerca.add(e.target) : cerca.delete(e.target)); if (!pendiente) { pendiente = true; raf(alScroll); } }, { rootMargin: '200px 0px' }) : null;
  function refrescar(raiz = document) {
    escalonar(raiz);
    if (!quieto) raiz.querySelectorAll('[data-paralaje]:not([data-cerca]),[data-movil-vivo]:not([data-cerca])').forEach(n => { n.dataset.cerca = ''; if (ioCerca) ioCerca.observe(n); else cerca.add(n); });
    pasarPantallas(raiz);
    raiz.querySelectorAll('.aparece:not(.visto),[data-contar]:not(html):not([data-contado])').forEach(n => {
      if (n.hasAttribute('data-contar')) n.dataset.contado = '1';
      if (quieto) { n.classList.add('visto'); if (n.dataset.contar) contar(n); return; }
      io.observe(n);
    });
  }

  /* ---------- Scroll: cabecera y paralaje ---------- */
  let pendiente = false;
  const alScroll = () => {
    pendiente = false;
    const y = scrollY;
    html.classList.toggle('bajado', y > 12);
    if (!quieto) cerca.forEach(n => {
      if (!n.hasAttribute('data-paralaje')) return;
      const r = n.getBoundingClientRect();
      const c = (r.top + r.height / 2 - innerHeight / 2) * -(+n.dataset.paralaje || .15);
      n.style.translate = `0 ${c.toFixed(1)}px`;
    });
    // iPhone que se levanta al bajar (como en la web de Apple): llega tumbado hacia atrás y se pone de pie.
    // --fv va de 0 (entrando por abajo) a 1 (ya bien a la vista).
    if (!quieto) cerca.forEach(n => {
      if (!n.hasAttribute('data-movil-vivo')) return;
      const r = n.getBoundingClientRect();
      const v = Math.min(1, Math.max(0, (innerHeight - r.top) / (Math.min(r.height, innerHeight) * .95)));
      n.style.setProperty('--fv', (1 - Math.pow(1 - v, 3)).toFixed(3));
    });
  };
  addEventListener('scroll', () => { if (!pendiente) { pendiente = true; raf(alScroll); } }, { passive: true });

  /* ---------- Fluidez: modo ligero y animaciones que no se ven ---------- */
  // Modo ligero (sin cristal difuminado; ver «FLUIDEZ» en estilo.css): en equipos con poca potencia, con «ahorro de datos»,
  // o si al hacer scroll se notan tirones. Se recuerda en este aparato para que la próxima vez vaya bien desde el principio.
  const LIGERO = 'clasuno-ligero';
  const ponerLigero = () => { html.classList.add('ligero'); try { localStorage.setItem(LIGERO, '1'); } catch (e) {} };
  try {
    const c = navigator.connection;
    if (localStorage.getItem(LIGERO) === '1' || (navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4 || (c && c.saveData)) html.classList.add('ligero');
  } catch (e) {}
  // Mide los fotogramas durante el scroll (solo entonces, para no gastar batería): si muchos tardan demasiado, ligero
  let midiendo = false, malas = 0;
  const medirTirones = () => {
    if (midiendo || html.classList.contains('ligero') || document.visibilityState !== 'visible' || performance.now() < 4000) return;
    midiendo = true; let n = 0, lentos = 0, ant = 0;
    const paso = t => {
      if (ant) { n++; if (t - ant > 34) lentos++; }
      ant = t;
      if (n < 40 && document.visibilityState === 'visible') return raf(paso);
      midiendo = false;
      if (n >= 30 && lentos / n > .2) { if (++malas >= 2) ponerLigero(); } else malas = 0;
    };
    raf(paso);
  };
  addEventListener('scroll', medirTirones, { passive: true });

  // Las animaciones que se repiten sin fin (halos, latidos, brillos…) se pausan cuando su bloque está fuera de la pantalla
  // y siguen al volver. Solo se tocan las que se han pausado aquí.
  const pausadas = new WeakSet(), vigiladas = new WeakSet();
  const infinitas = n => (n.getAnimations ? n.getAnimations({ subtree: true }) : []).filter(a => a.effect && a.effect.getTiming && a.effect.getTiming().iterations === Infinity);
  const ioAnim = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => {
    infinitas(e.target).forEach(a => {
      if (!e.isIntersecting && a.playState === 'running') { a.pause(); pausadas.add(a); }
      else if (e.isIntersecting && pausadas.has(a)) { pausadas.delete(a); a.play(); }
    });
  }), { rootMargin: '200px 0px' }) : null;
  function vigilarAnimaciones() {
    if (!ioAnim || !document.getAnimations) return;
    document.getAnimations().forEach(a => {
      if (!a.effect || !a.effect.getTiming || a.effect.getTiming().iterations !== Infinity) return;
      const n = a.effect.target; if (!n || n === document.body || n === html || vigiladas.has(n) || getComputedStyle(n).position === 'fixed') return;
      vigiladas.add(n); ioAnim.observe(n);
    });
  }

  /* ---------- Arranque ---------- */
  const iniciar = () => { refrescar(); alScroll(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
  addEventListener('load', () => { refrescar(); setTimeout(vigilarAnimaciones, 600); });
  // Contenido que se pinta tarde (panel, buscador…): se revisa solo. Los cambios de solo texto (relojes, cuentas atrás,
  // números que cuentan) no añaden nada que animar, así que no hacen repasar toda la página
  let espera;
  new MutationObserver(ms => {
    if (!ms.some(m => [...m.addedNodes].some(n => n.nodeType === 1))) return;
    clearTimeout(espera); espera = setTimeout(() => { refrescar(); vigilarAnimaciones(); }, 120);
  }).observe(document.documentElement, { childList: true, subtree: true });

  window.MOV = { refrescar, contar, quieto };
  // Compatibilidad: comun.js y las páginas llaman a observarApariciones()
  window.observarApariciones = () => refrescar();
})();
