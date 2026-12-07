/* ClasUno · movimiento (v4, 2-dic-2026)
   Animaciones comunes de toda la web. Lo carga comun.js en todas las páginas; no hace falta añadirlo a mano.
   Cada efecto se activa con una clase o un data-atributo (lista completa en estilo.css → «MOVIMIENTO»).
   Si el sistema pide «reducir movimiento», solo se dejan las cosas visibles y quietas.
   Para contenido que se pinta después (paneles, listas): llamar a window.MOV.refrescar() o observarApariciones(). */
(() => {
  if (window.MOV) return;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // v5 (7-dic-2026): sin luz que sigue al ratón, sin imán en los botones y sin inclinación 3D (parecían de plantilla).
  // Para volver a ponerlos, cambiar el «false» por matchMedia('(hover: hover) and (pointer: fine)').matches.
  const raton = false;
  const raf = requestAnimationFrame;
  const html = document.documentElement;

  /* ---------- Apariciones ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const n = e.target;
    if (n.hasAttribute('data-palabras')) n.classList.add('palabras-ver');
    if (n.classList.contains('aparece')) n.classList.add('visto');
    if (n.hasAttribute('data-contar')) contar(n);
    if (n.hasAttribute('data-descifra')) descifrar(n);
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

  // Parte un título en palabras sin romper lo que lleva dentro (<em class="clave">, <br>…)
  function partir(el) {
    if (el.dataset.partido) return; el.dataset.partido = '1'; el.classList.add('partido');
    let i = 0;
    const recorrer = nodo => [...nodo.childNodes].forEach(h => {
      if (h.nodeType === 3) {
        const trozos = h.textContent.split(/(\s+)/);
        const f = document.createDocumentFragment();
        trozos.forEach(t => {
          if (!t) return;
          if (/^\s+$/.test(t)) { f.append(document.createTextNode(' ')); return; }
          const w = document.createElement('span'); w.className = 'palabra';
          const s = document.createElement('span'); s.textContent = t; s.style.setProperty('--i', i++);
          w.append(s); f.append(w);
        });
        h.replaceWith(f);
      } else if (h.nodeType === 1 && h.tagName !== 'BR') recorrer(h);
    });
    recorrer(el);
    if (!el.getAttribute('aria-label')) el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
  }

  // Números que cuentan
  function contar(n) {
    const fin = parseFloat(n.dataset.contar), dec = +(n.dataset.decimales || 0), suf = n.dataset.sufijo || '', pre = n.dataset.prefijo || '';
    const fmt = v => pre + v.toLocaleString('es-ES', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suf;
    if (isNaN(fin)) return;
    if (quieto) { n.textContent = fmt(fin); return; }
    const dur = +(n.dataset.duracion || 1600), t0 = performance.now();
    const paso = t => { const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 4); n.textContent = fmt(fin * e); if (p < 1) raf(paso); };
    raf(paso);
  }

  // Letras que se descifran (como la maqueta «soon»)
  const SIGNOS = 'abcdefghijklmnopqrstuvwxyz0123456789';
  function descifrar(n) {
    const final = n.dataset.texto || n.textContent; n.dataset.texto = final;
    // v5: las letras ya no se «descifran» (era un efecto de plantilla); el texto sale tal cual
    if (quieto || true) { n.textContent = final; return; }
    n.setAttribute('aria-label', final); n.classList.add('descifrando');
    const t0 = performance.now(), dur = +(n.dataset.duracion || 900 + final.length * 25);
    const paso = t => {
      const p = Math.min(1, (t - t0) / dur), hechas = Math.floor(p * final.length);
      n.innerHTML = [...final].map((c, i) => i < hechas || c === ' ' ? c.replace(/[<&]/g, m => m === '<' ? '&lt;' : '&amp;')
        : `<span class="cifra">${SIGNOS[(Math.random() * SIGNOS.length) | 0]}</span>`).join('');
      if (p < 1) raf(paso); else { n.textContent = final; n.classList.remove('descifrando'); }
    };
    raf(paso);
  }

  function refrescar(raiz = document) {
    escalonar(raiz);
    raiz.querySelectorAll('[data-palabras]').forEach(el => { if (!quieto) partir(el); });
    raiz.querySelectorAll('.aparece:not(.visto),[data-palabras]:not(.palabras-ver),[data-contar]:not(html):not([data-contado]),[data-descifra]:not([data-descifrado])').forEach(n => {
      if (n.hasAttribute('data-contar')) n.dataset.contado = '1';
      if (n.hasAttribute('data-descifra')) n.dataset.descifrado = '1';
      if (quieto) { n.classList.add('visto', 'palabras-ver'); if (n.dataset.contar) contar(n); return; }
      io.observe(n);
    });
    if (raton && !quieto) {
      raiz.querySelectorAll('.hoja:not([data-foco]),.tarjeta-profe:not([data-foco])').forEach(n => {
        n.dataset.foco = '';
        if (n.classList.contains('foco-raton') || n.dataset.sinFoco !== undefined) return;
        if (getComputedStyle(n, '::before').content === 'none' && getComputedStyle(n).position !== 'static') n.classList.add('foco-raton');
      });
    }
  }

  /* ---------- Ratón: foco de luz, imán, inclinación ---------- */
  if (raton && !quieto) {
    document.addEventListener('pointermove', e => {
      const f = e.target.closest && e.target.closest('.foco-raton');
      if (f) { const r = f.getBoundingClientRect(); f.style.setProperty('--mx', (e.clientX - r.left) + 'px'); f.style.setProperty('--my', (e.clientY - r.top) + 'px'); }
      const im = e.target.closest && e.target.closest('.iman');
      if (im) { const r = im.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; im.style.transform = `translate(${x * .18}px,${y * .25}px)`; }
      const inc = e.target.closest && e.target.closest('.inclina');
      if (inc) {
        const r = inc.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5, g = +(inc.dataset.grados || 7);
        inc.classList.add('moviendo'); inc.style.transform = `perspective(900px) rotateX(${-y * g}deg) rotateY(${x * g}deg)`;
      }
    }, { passive: true });
    document.addEventListener('pointerout', e => {
      const im = e.target.closest && e.target.closest('.iman'); if (im && !im.contains(e.relatedTarget)) im.style.transform = '';
      const inc = e.target.closest && e.target.closest('.inclina'); if (inc && !inc.contains(e.relatedTarget)) { inc.classList.remove('moviendo'); inc.style.transform = ''; }
    });
  }

  /* ---------- Onda al pulsar ---------- */
  if (!quieto) document.addEventListener('pointerdown', e => {
    const b = e.target.closest && e.target.closest('.boton'); if (!b || b.disabled) return;
    const r = b.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2.2, o = document.createElement('span');
    o.className = 'onda'; o.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
    b.append(o); setTimeout(() => o.remove(), 650);
  });

  /* ---------- Scroll: cabecera, barra de lectura, paralaje ---------- */
  const barra = document.createElement('div'); barra.className = 'progreso-lectura'; barra.setAttribute('aria-hidden', 'true');
  const ponerBarra = () => { if (document.body && !barra.isConnected && document.body.scrollHeight > innerHeight * 2.2) document.body.append(barra); };
  let pendiente = false;
  const alScroll = () => {
    pendiente = false;
    const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
    html.classList.toggle('bajado', y > 12);
    if (barra.isConnected) barra.style.setProperty('--p', max > 0 ? (y / max).toFixed(4) : 0);
    if (!quieto) document.querySelectorAll('[data-paralaje]').forEach(n => {
      const r = n.getBoundingClientRect(); if (r.bottom < -200 || r.top > innerHeight + 200) return;
      const c = (r.top + r.height / 2 - innerHeight / 2) * -(+n.dataset.paralaje || .15);
      n.style.translate = `0 ${c.toFixed(1)}px`;
    });
  };
  addEventListener('scroll', () => { if (!pendiente) { pendiente = true; raf(alScroll); } }, { passive: true });

  /* ---------- Arranque ---------- */
  const iniciar = () => { refrescar(); ponerBarra(); alScroll(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
  addEventListener('load', () => { ponerBarra(); refrescar(); });
  // Contenido que se pinta tarde (panel, buscador…): se revisa solo
  let espera;
  new MutationObserver(() => { clearTimeout(espera); espera = setTimeout(() => refrescar(), 120); }).observe(document.documentElement, { childList: true, subtree: true });

  window.MOV = { refrescar, partir, contar, descifrar, quieto };
  // Compatibilidad: comun.js y las páginas llaman a observarApariciones()
  window.observarApariciones = () => refrescar();
})();
