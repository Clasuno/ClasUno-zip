/* ClasUno en el móvil (estilos en movil.css). Lo carga comun.js en todas las páginas; en el ordenador no se nota.
   - MOVIL.cabecera(caja, {color, obj, atras}): junta el título de una pantalla y su línea en la cabecera de color (.cab-v)
   - El título en pequeño arriba al bajar (.m-mini) y la barra de la hora del color de la cabecera (html[data-tope], lo leen nativo.js y app.js) */
window.MOVIL = (() => {
  const html = document.documentElement;
  const FLECHA = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="m14.5 5-7 7 7 7"/></svg>';
  // En el ordenador .cab-v es «display:contents» (estilo.css): el título y la línea se quedan donde estaban
  function cabecera(caja, { color = 'gris', obj = '', atras = false } = {}) {
    if (!caja || caja.querySelector('.cab-v,.m-cab')) return;
    const h = caja.querySelector('h1'); if (!h) return;
    let top = h; while (top.parentElement !== caja) top = top.parentElement;
    const sub = top.nextElementSibling, cab = document.createElement('header');
    cab.className = 'cab-v' + (obj ? '' : ' sin-dibujo'); cab.dataset.color = color;
    top.before(cab); cab.append(top);
    if (sub && sub.matches('.sub-vista,p.suave')) cab.append(sub);
    if (obj && window.OBJ) cab.insertAdjacentHTML('beforeend', OBJ(obj));
    if (atras) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'm-atras'; b.setAttribute('aria-label', 'Atrás'); b.innerHTML = FLECHA;
      b.onclick = () => { const a = document.querySelector('.atras-app'); if (a) a.click(); else history.back(); };
      cab.prepend(b);
    }
    mirar();
    return cab;
  }

  let mini = null, ojo = null;
  const hex = c => { const m = (c || '').match(/[\d.]+/g); return m && m.length >= 3 ? '#' + m.slice(0, 3).map(n => Math.round(+n).toString(16).padStart(2, '0')).join('') : ''; };
  const tope = c => { if ((html.dataset.tope || '') === c) return; if (c) html.dataset.tope = c; else delete html.dataset.tope; };
  function mirar() {
    if (ojo) ojo.disconnect();
    const movil = matchMedia('(max-width:760px)').matches, cab = movil && document.querySelector('main .cab-v, main .m-cab');
    if (!mini) { mini = document.createElement('div'); mini.className = 'm-mini'; mini.setAttribute('aria-hidden', 'true'); document.body.append(mini); }
    mini.classList.remove('ver');
    if (!cab) return tope('');
    const tit = cab.dataset.titulo || (cab.querySelector('h1') || {}).textContent || '';
    mini.textContent = tit.trim();
    ojo = new IntersectionObserver(([e]) => {
      const fuera = !e.isIntersecting && e.boundingClientRect.top < 0;
      mini.classList.toggle('ver', fuera && cab.matches('.cab-v')); tope(fuera ? '' : hex(getComputedStyle(cab).backgroundColor));
    }, { rootMargin: '-70px 0px 0px 0px' });
    ojo.observe(cab);
  }
  matchMedia('(max-width:760px)').addEventListener('change', mirar);
  new MutationObserver(() => requestAnimationFrame(mirar)).observe(html, { attributes: true, attributeFilter: ['data-theme'] });
  // Páginas sueltas: la cabecera se marca en el HTML con data-cab-movil="color|dibujo"
  document.querySelectorAll('main [data-cab-movil]').forEach(c => { const [color, obj] = c.dataset.cabMovil.split('|'); cabecera(c, { color, obj }); });
  mirar();
  return { cabecera, mirar };
})();
document.dispatchEvent(new Event('movil-listo'));
