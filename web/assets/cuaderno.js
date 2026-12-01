/* La libreta: pinta una hoja de cuaderno escrita a mano (en HTML, no una foto) y la corrige «con boli»:
   tick verde en lo que está bien, el paso que falla subrayado en rojo, una nota en el margen y la nota final en un círculo.
   La usan la portada y el corrector (para los ejemplos y para ver «en limpio» cualquier corrección).

   const c = Cuaderno.pintar(contenedor, { titulo, curso, lineas: [{ numero, texto }] })
   await c.corregir(resultado, { animar, alPulsar })   → marca cada ejercicio (resultado con el formato de Deberes)
   c.foco(numero)                                     → resalta esa línea con fosforito
   c.limpiar()                                        → quita las marcas
   Cuaderno.lineasDe(resultado)                       → líneas a partir de enunciado + respuesta del alumno */
window.Cuaderno = (() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const espera = ms => new Promise(r => setTimeout(r, ms));
  const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Tick y círculo dibujados con trazo (se animan con stroke-dashoffset)
  const TICK = '<svg class="cu-tick" viewBox="0 0 40 32" aria-hidden="true"><path d="M3 17 C 8 21, 11 25, 14 29 C 20 18, 28 9, 37 3" pathLength="1"/></svg>';
  const CIRCULO = '<svg class="cu-circulo" viewBox="0 0 120 90" aria-hidden="true"><path d="M70 6 C 30 2, 6 22, 8 46 C 10 72, 44 86, 74 82 C 104 78, 116 58, 112 36 C 108 14, 84 4, 56 8" pathLength="1"/></svg>';

  // Si la IA no da las líneas, se escriben con el enunciado y lo que contestó el alumno
  function lineasDe(r) {
    return (r.ejercicios || []).map(e => ({ numero: String(e.numero), texto: [e.enunciado, e.respuesta_alumno].filter(Boolean).join(' → ') || '…' }));
  }

  function pintar(cont, hoja) {
    const lineas = hoja.lineas && hoja.lineas.length ? hoja.lineas : [];
    cont.innerHTML = `<div class="cuaderno" role="img" aria-label="Hoja de deberes: ${esc(hoja.titulo || '')}">
      <div class="cu-hoja">
        <header class="cu-cab"><span class="cu-tit">${esc(hoja.titulo || 'Deberes')}</span>${hoja.curso ? `<span class="cu-curso">${esc(hoja.curso)}</span>` : ''}</header>
        <ol class="cu-lineas">${lineas.map(l => `<li class="cu-linea" data-ej="${esc(l.numero)}">
          <span class="cu-num">${esc(l.numero)})</span><span class="cu-txt" data-orig="${esc(l.texto)}">${esc(l.texto)}</span>
          <span class="cu-marca" aria-hidden="true"></span><span class="cu-nota" aria-hidden="true"></span></li>`).join('')}</ol>
        <div class="cu-puntos" aria-hidden="true"></div>
      </div></div>`;
    const raiz = cont.querySelector('.cuaderno');
    let alPulsar = null;
    raiz.addEventListener('click', e => { const li = e.target.closest('.cu-linea.marcada'); if (li && alPulsar) alPulsar(li.dataset.ej); });
    raiz.addEventListener('keydown', e => { const li = e.target.closest('.cu-linea.marcada'); if (li && alPulsar && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); alPulsar(li.dataset.ej); } });

    function limpiar() {
      raiz.querySelectorAll('.cu-linea').forEach(li => {
        li.className = 'cu-linea'; li.removeAttribute('tabindex'); li.removeAttribute('role'); li.removeAttribute('aria-label');
        const t = li.querySelector('.cu-txt'); t.innerHTML = esc(t.dataset.orig);
        li.querySelector('.cu-marca').innerHTML = ''; li.querySelector('.cu-nota').textContent = '';
      });
      raiz.querySelector('.cu-puntos').innerHTML = ''; raiz.classList.remove('corregido');
    }

    // Marca un ejercicio: bien (tick), mal (subrayado + nota), a medias / sin hacer / no se lee (interrogación)
    function marcar(li, e) {
      const t = li.querySelector('.cu-txt'), orig = t.dataset.orig;
      const mal = e.estado === 'mal', bien = e.estado === 'bien';
      li.classList.add('marcada', bien ? 'bien' : mal ? 'mal' : 'medio');
      li.tabIndex = 0; li.setAttribute('role', 'button');
      li.setAttribute('aria-label', `Ejercicio ${e.numero}: ${bien ? 'bien' : mal ? 'revisar' : 'a medias'}${e.tipo_error ? ', ' + e.tipo_error : ''}`);
      if (mal || e.estado === 'incompleto') {
        const f = (e.donde_falla || '').trim(), i = f ? orig.indexOf(f) : -1;
        // El trozo que falla se subraya; si no se encuentra tal cual, se subraya la respuesta entera
        if (i >= 0) t.innerHTML = esc(orig.slice(0, i)) + `<span class="cu-fallo">${esc(f)}</span>` + esc(orig.slice(i + f.length));
        else { const j = e.enunciado && orig.startsWith(e.enunciado) ? e.enunciado.length : 0; t.innerHTML = esc(orig.slice(0, j)) + `<span class="cu-fallo">${esc(orig.slice(j))}</span>`; }
        li.querySelector('.cu-nota').textContent = notaCorta(e);
      }
      li.querySelector('.cu-marca').innerHTML = bien ? TICK : mal ? '<b class="cu-x">✗</b>' : '<b class="cu-x medio">?</b>';
    }
    // La nota del margen: corta, como la escribiría un profe
    const notaCorta = e => { const t = (e.tipo_error || '').trim(); return !t ? '¡Revisa!' : t.length > 40 ? t.slice(0, t.lastIndexOf(' ', 38)) + '…' : t; };

    async function corregir(r, op = {}) {
      alPulsar = op.alPulsar || null;
      limpiar();
      const animar = op.animar !== false && !quieto();
      raiz.classList.add('corrigiendo');
      for (const li of raiz.querySelectorAll('.cu-linea')) {
        const e = (r.ejercicios || []).find(x => String(x.numero) === li.dataset.ej); if (!e) continue;
        if (animar) { li.classList.add('leyendo'); await espera(260); li.classList.remove('leyendo'); }
        marcar(li, e);
        if (animar) await espera(e.estado === 'bien' ? 180 : 420);
      }
      raiz.classList.remove('corrigiendo');
      const n = (r.ejercicios || []).length, b = (r.ejercicios || []).filter(x => x.estado === 'bien').length;
      if (n) { raiz.querySelector('.cu-puntos').innerHTML = `${CIRCULO}<b>${b}<small>/${n}</small></b>`; }
      raiz.classList.add('corregido');
      if (animar) await espera(700);
    }
    function foco(n) {
      raiz.querySelectorAll('.cu-linea.foco').forEach(x => x.classList.remove('foco'));
      const li = raiz.querySelector(`.cu-linea[data-ej="${CSS.escape(String(n))}"]`); if (li) li.classList.add('foco');
    }
    return { raiz, corregir, foco, limpiar };
  }

  return { pintar, lineasDe };
})();
