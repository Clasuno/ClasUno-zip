/* Ajustar una foto antes de mandarla a corregir: girarla, recortarla con el dedo, cambiarla o quitarla.
   Lo carga corrector.js la primera vez que se toca una foto. Necesita comun.js (window.U).
   FotoEditor.abrir({ archivo, giro, recorte }, { titulo }) → { accion: 'guardar', giro, recorte } · { accion: 'cambiar' } · { accion: 'quitar' } · null (sin cambios)
   recorte: { x, y, w, h } de 0 a 1 sobre la foto ya girada; null = la foto entera. Quien lo pide aplica el resultado (Deberes.ajustarFoto).
   Estilo: estilo.css → «Ajustar la foto». */
window.FotoEditor = (() => {
  const ico = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const MIN = .12; // lo más pequeño que se puede recortar (parte del lado)
  async function abrir(foto, { titulo = 'Ajusta la foto' } = {}) {
    const url = URL.createObjectURL(foto.archivo), img = new Image();
    try { await new Promise((ok, mal) => { img.onload = ok; img.onerror = mal; img.src = url; }); } catch (e) { URL.revokeObjectURL(url); throw new Error('No se puede abrir esa foto.'); }
    let giro = foto.giro || 0, r = foto.recorte ? { ...foto.recorte } : { x: 0, y: 0, w: 1, h: 1 };
    const d = document.createElement('dialog'); d.className = 'fe'; d.setAttribute('aria-label', titulo);
    d.innerHTML = `<div class="fe-cab"><button type="button" data-fe="cerrar" aria-label="Cerrar sin guardar">${ico('<path d="M6 6l12 12M18 6 6 18"/>')}</button><b>${titulo}</b><button type="button" class="fe-listo" data-fe="listo">Listo</button></div>
      <div class="fe-mesa"><canvas></canvas><div class="fe-marco" tabindex="0" role="group" aria-label="Recorte: arrastra las esquinas para dejar solo los ejercicios">${['no', 'ne', 'so', 'se'].map(e => `<i data-esq="${e}"></i>`).join('')}</div></div>
      <p class="fe-ayuda">Arrastra las esquinas y deja solo los ejercicios</p>
      <div class="fe-pie">
        <button type="button" data-fe="girar">${ico('<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 4.5v4h-4"/>')}Girar</button>
        <button type="button" data-fe="entera">${ico('<path d="M4 9V5.5A1.5 1.5 0 0 1 5.5 4H9M15 4h3.5A1.5 1.5 0 0 1 20 5.5V9M20 15v3.5a1.5 1.5 0 0 1-1.5 1.5H15M9 20H5.5A1.5 1.5 0 0 1 4 18.5V15"/>')}Entera</button>
        <button type="button" data-fe="cambiar">${ico('<path d="M4 8h13l-3-3M20 16H7l3 3"/>')}Cambiar</button>
        <button type="button" data-fe="quitar">${ico('<path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/>')}Quitar</button>
      </div>`;
    document.body.append(d);
    const mesa = d.querySelector('.fe-mesa'), lienzo = d.querySelector('canvas'), marco = d.querySelector('.fe-marco');
    const colocar = () => {
      Object.assign(marco.style, { left: lienzo.offsetLeft + r.x * lienzo.clientWidth + 'px', top: lienzo.offsetTop + r.y * lienzo.clientHeight + 'px', width: r.w * lienzo.clientWidth + 'px', height: r.h * lienzo.clientHeight + 'px' });
      d.querySelector('[data-fe=entera]').disabled = r.w > .995 && r.h > .995;
    };
    function dibujar() {
      const deLado = giro % 180 !== 0, W = deLado ? img.naturalHeight : img.naturalWidth, H = deLado ? img.naturalWidth : img.naturalHeight;
      const hueco = getComputedStyle(mesa), an = mesa.clientWidth - parseFloat(hueco.paddingLeft) * 2, al = mesa.clientHeight - parseFloat(hueco.paddingTop) * 2;
      const k = Math.min(an / W, al / H), dpr = Math.min(2, devicePixelRatio || 1);
      lienzo.style.width = Math.round(W * k) + 'px'; lienzo.style.height = Math.round(H * k) + 'px';
      const q = Math.min(1, k * dpr); lienzo.width = Math.max(1, Math.round(W * q)); lienzo.height = Math.max(1, Math.round(H * q));
      const g = lienzo.getContext('2d'); g.translate(lienzo.width / 2, lienzo.height / 2); g.rotate(giro * Math.PI / 180); g.scale(q, q); g.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
      colocar();
    }
    // Mover el marco o una esquina: con el dedo, el ratón o las flechas
    const lim = (v, a, b) => Math.min(b, Math.max(a, v));
    function mover(ini, esq, dx, dy) {
      if (!esq) { r.x = lim(ini.x + dx, 0, 1 - r.w); r.y = lim(ini.y + dy, 0, 1 - r.h); return colocar(); }
      let x1 = ini.x, y1 = ini.y, x2 = ini.x + ini.w, y2 = ini.y + ini.h;
      if (esq[1] === 'o') x1 = lim(x1 + dx, 0, x2 - MIN); else x2 = lim(x2 + dx, x1 + MIN, 1);
      if (esq[0] === 'n') y1 = lim(y1 + dy, 0, y2 - MIN); else y2 = lim(y2 + dy, y1 + MIN, 1);
      r = { x: x1, y: y1, w: x2 - x1, h: y2 - y1 }; colocar();
    }
    let arr = null;
    marco.addEventListener('pointerdown', e => { if (arr) return; e.preventDefault(); marco.setPointerCapture(e.pointerId); arr = { id: e.pointerId, x: e.clientX, y: e.clientY, esq: e.target.dataset.esq || '', ini: { ...r } }; d.classList.add('fe-mueve'); });
    marco.addEventListener('pointermove', e => { if (arr && e.pointerId === arr.id) mover(arr.ini, arr.esq, (e.clientX - arr.x) / lienzo.clientWidth, (e.clientY - arr.y) / lienzo.clientHeight); });
    ['pointerup', 'pointercancel'].forEach(t => marco.addEventListener(t, e => { if (arr && e.pointerId === arr.id) { arr = null; d.classList.remove('fe-mueve'); } }));
    marco.addEventListener('keydown', e => { const p = { ArrowLeft: [-.02, 0], ArrowRight: [.02, 0], ArrowUp: [0, -.02], ArrowDown: [0, .02] }[e.key]; if (!p) return; e.preventDefault(); mover({ ...r }, e.shiftKey ? 'se' : '', p[0], p[1]); });
    const alMedir = () => dibujar(); addEventListener('resize', alMedir);
    return new Promise(ok => {
      let sale = null;
      d.addEventListener('click', e => {
        const b = e.target.closest('[data-fe]'); if (!b) return; const a = b.dataset.fe;
        if (a === 'girar') { giro = (giro + 90) % 360; r = { x: 1 - r.y - r.h, y: r.x, w: r.h, h: r.w }; return dibujar(); }
        if (a === 'entera') { r = { x: 0, y: 0, w: 1, h: 1 }; return colocar(); }
        if (a === 'listo') sale = { accion: 'guardar', giro, recorte: r.w > .995 && r.h > .995 ? null : r };
        else if (a !== 'cerrar') sale = { accion: a };
        d.close();
      });
      d.addEventListener('close', () => { removeEventListener('resize', alMedir); URL.revokeObjectURL(url); img.src = ''; lienzo.width = lienzo.height = 0; d.remove(); ok(sale); }, { once: true });
      d.showModal(); dibujar(); d.querySelector('.fe-listo').focus({ preventScroll: true });
    });
  }
  return { abrir };
})();
