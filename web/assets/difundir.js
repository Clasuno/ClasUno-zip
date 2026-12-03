/* ==========================================================
   El enlace propio y el cartel con QR de cada profe
   Cada profe tiene un enlace a su ficha (profe.html?id=…&de=…) para pasarlo por WhatsApp, y un cartel
   para imprimir (cartel.html) con su QR y tiras recortables, para el portal, la facultad o el colegio.
   «de» dice por dónde ha llegado la familia (enlace, cartel o tarjeta): la ficha la saluda y la lista de espera lo apunta.
   El QR se dibuja aquí mismo con la librería qrcode-generator (cdnjs): no se manda el enlace a ningún servicio.
   Lo usan panel.html (Inicio y Mi perfil del profe) y cartel.html.
   ========================================================== */
(() => {
  const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const web = () => window.WEB_PUBLICA || 'https://clasuno.com/';
  const enlace = (id, de = 'enlace') => `${web()}profe.html?id=${encodeURIComponent(id)}&de=${de}`;
  const cartelUrl = id => `cartel.html?id=${encodeURIComponent(id)}`;

  // ---------- El QR ----------
  function matriz(texto) {
    if (typeof window.qrcode !== 'function') return null;
    try { const q = window.qrcode(0, 'M'); q.addData(texto); q.make(); const n = q.getModuleCount(); return { n, oscuro: (f, c) => q.isDark(f, c) }; } catch (e) { return null; }
  }
  // SVG nítido a cualquier tamaño (con 2 módulos de margen blanco, que hace falta para que la cámara lo lea)
  function qrSVG(texto, { color = '#111', fondo = '#fff', clase = '' } = {}) {
    const m = matriz(texto); if (!m) return '';
    const q = 2, t = m.n + q * 2; let d = '';
    for (let f = 0; f < m.n; f++) for (let c = 0; c < m.n; c++) if (m.oscuro(f, c)) d += `M${c + q} ${f + q}h1v1h-1z`;
    return `<svg class="${clase}" viewBox="0 0 ${t} ${t}" shape-rendering="crispEdges" role="img" aria-label="Código QR de la ficha"><rect width="${t}" height="${t}" fill="${fondo}"/><path d="${d}" fill="${color}"/></svg>`;
  }
  // PNG para descargar (1.200 px, sirve para imprimir grande o ponerlo en Instagram)
  function descargarPNG(texto, nombre = 'qr-clasuno') {
    const m = matriz(texto); if (!m) return false;
    const q = 2, t = m.n + q * 2, px = Math.floor(1200 / t), cv = document.createElement('canvas');
    cv.width = cv.height = t * px; const g = cv.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#111';
    for (let f = 0; f < m.n; f++) for (let c = 0; c < m.n; c++) if (m.oscuro(f, c)) g.fillRect((c + q) * px, (f + q) * px, px, px);
    cv.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nombre.replace(/[^\w-]+/g, '-').toLowerCase() + '.png'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }, 'image/png');
    return true;
  }

  // ---------- Lo que dice el profe ----------
  // «Matemáticas y de Física y Química»: el «de» evita que se lea como tres asignaturas
  const lista = l => l.length <= 1 ? l.join('') : l.slice(0, -1).join(', ') + (/ y /.test(l[l.length - 1]) ? ' y de ' : ' y ') + l[l.length - 1];
  function datos(p) {
    const D = window.D, asig = (p.asig || []).map(a => (D.asig(a) || {}).nombre).filter(Boolean);
    const z = p.zona && D.zona ? D.zona(p.zona) : null;
    const donde = p.modo === 'online' ? 'online' : z ? (p.modo === 'ambas' ? `${z.nombre} y online` : z.nombre) : 'en persona y online';
    return { nom: String(p.nombrePila || (p.nombre || '').split(' ')[0] || 'tu profe'), asig, asigTxt: lista(asig), niveles: (p.niveles || []).filter(n => n !== 'Adultos'), donde, zona: z };
  }
  function textoWhatsApp(p) {
    const x = datos(p);
    return `¡Hola! Soy ${x.nom} y doy clases particulares de ${x.asigTxt || 'varias asignaturas'}${x.niveles.length ? ` (${x.niveles.join(', ')})` : ''}${x.donde === 'online' ? ' online' : ` en ${x.donde}`}. `
      + `Aquí tienes mi ficha en ClasUno, con mis horarios, el precio y las opiniones de otras familias.${D.primera(p).frase ? ' ' + D.primera(p).frase : ''} 👇\n${enlace(p.id, 'enlace')}`;
  }

  // ---------- La tarjeta del panel: «Consigue tus propias familias» ----------
  function tarjeta(p, { compacta = false } = {}) {
    if (!p || !p.id) return '';
    const url = enlace(p.id, 'enlace'), qr = qrSVG(enlace(p.id, 'qr'), { clase: 'df-qr' });
    return `<section class="df-tarjeta${compacta ? ' compacta' : ''}" aria-label="Tu enlace y tu cartel">
      <div class="ini-tit"><h2>Consigue tus propias familias</h2></div>
      <p class="df-txt">Pasa tu enlace por WhatsApp o cuelga tu cartel en el portal, la facultad o el colegio. Las familias van directas a tu ficha.</p>
      <div class="df-fila">${qr ? `<a class="df-qr-a" href="${esc(cartelUrl(p.id))}" target="_blank" rel="noopener" title="Abrir el cartel para imprimir">${qr}</a>` : ''}
        <div class="df-enlace"><code title="${esc(url)}">${esc(url.replace(/^https?:\/\//, ''))}</code>
          <div class="df-botones">
            <button type="button" class="boton peq" data-df="whatsapp">WhatsApp</button>
            <button type="button" class="boton sec peq" data-df="copiar">Copiar enlace</button>
            ${navigator.share ? '<button type="button" class="boton sec peq" data-df="compartir">Compartir…</button>' : ''}
          </div></div></div>
      <p class="df-botones df-abajo"><a class="boton sec peq" href="${esc(cartelUrl(p.id))}" target="_blank" rel="noopener">🖨️ Cartel para imprimir</a>${qr ? '<button type="button" class="enlace-sec" data-df="png">Descargar el QR</button>' : ''}</p>
    </section>`;
  }
  // Los botones de la tarjeta (se engancha una vez al contenedor; vale aunque la tarjeta se vuelva a pintar)
  function enganchar(raiz, perfil) {
    if (!raiz || raiz.__df) return; raiz.__df = true;
    const aviso = t => (window.U && U.tostada ? U.tostada(t) : alert(t));
    const marcar = () => { try { localStorage.setItem('clasuno-difundio', '1'); } catch (e) {} };
    raiz.addEventListener('click', async e => {
      const b = e.target.closest('[data-df]'); if (!b) return;
      const p = perfil(); if (!p) return;
      const que = b.dataset.df, url = enlace(p.id, 'enlace');
      if (que === 'whatsapp') { marcar(); window.open('https://wa.me/?text=' + encodeURIComponent(textoWhatsApp(p)), '_blank', 'noopener'); }
      else if (que === 'copiar') { marcar(); try { await navigator.clipboard.writeText(url); aviso('Enlace copiado. Pégalo donde quieras.'); } catch (x) { prompt('Copia tu enlace:', url); } }
      else if (que === 'compartir') { marcar(); try { await navigator.share({ title: 'Mi ficha en ClasUno', text: textoWhatsApp(p).replace(/\n.*$/, ''), url }); } catch (x) {} }
      else if (que === 'png') { marcar(); if (!descargarPNG(enlace(p.id, 'qr'), 'qr-clasuno-' + datos(p).nom)) aviso('No se ha podido crear el QR. Prueba otra vez con conexión.'); }
    });
  }

  window.DIFUNDIR = { enlace, cartelUrl, qrSVG, descargarPNG, datos, textoWhatsApp, tarjeta, enganchar, esc };
})();
