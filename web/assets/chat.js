/* Fotos y documentos del chat (panel.html → Mensajes): lo que no depende de la cuenta.
   - CHAT.preparar(archivo): lo deja listo para mandar. Las fotos se reducen y pierden los datos de la cámara (también dónde se hicieron)
   - CHAT.previa(archivos, con): enseña lo que se va a mandar y deja escribir algo. Devuelve { lista, texto } o null
   - CHAT.ver({ url, nombre, guardar }): una foto a pantalla completa */
window.CHAT = (() => {
  const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const ICO = {
    clip: svg('<path d="M12 5v14M5 12h14"/>'),
    camara: svg('<path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.5-2h6l1.500 2h2A1.5 1.5 0 0 1 20 8.500v9a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 17.500z"/><circle cx="12" cy="12.500" r="3.300"/>'),
    foto: svg('<rect x="3.500" y="4.500" width="17" height="15" rx="2.500"/><circle cx="8.700" cy="9.500" r="1.500"/><path d="m4 17 5-4.500 3.500 3 3-2.500 4.500 4"/>'),
    doc: svg('<path d="M6.500 3.500h7l4.500 4.500v11a1.500 1.500 0 0 1-1.500 1.500h-10A1.500 1.500 0 0 1 5 19V5a1.500 1.500 0 0 1 1.500-1.500z"/><path d="M13.500 3.500V8H18M8.500 12.500h6M8.500 16h4"/>'),
    enviar: svg('<path d="M12 19V5.500M6 11l6-6 6 6"/>'),
    volver: svg('<path d="m14.500 5-7 7 7 7"/>'),
    cerrar: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
    bajar: svg('<path d="M12 4v11M7.500 11l4.500 4.500 4.500-4.500M5 19.500h14"/>'),
    puntos: svg('<circle cx="12" cy="5.500" r=".9" fill="currentColor"/><circle cx="12" cy="12" r=".9" fill="currentColor"/><circle cx="12" cy="18.500" r=".9" fill="currentColor"/>'),
    lupa: svg('<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4 4"/>'),
    fijar: svg('<path d="M9 3.500h6l-1 6 3 3.500H7l3-3.500zM12 13v7.500"/>'),
    archivar: svg('<rect x="3.500" y="4.500" width="17" height="4.500" rx="1"/><path d="M5 9v9a1.500 1.500 0 0 0 1.500 1.500h11A1.500 1.500 0 0 0 19 18V9M10 12.500h4"/>'),
    sinLeer: svg('<path d="M20 11.500V6.500A2 2 0 0 0 18 4.500H6a2 2 0 0 0-2 2V20l4-3.500h5"/><circle cx="18.500" cy="16.500" r="2.500" fill="currentColor"/>'),
    // Estados de un mensaje: enviándose, enviado, entregado o leído (dos tics; leído, en otro color) y no enviado
    va: '<svg viewBox="0 0 16 12" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.400" stroke-linecap="round"><circle cx="8" cy="6" r="4.500"/><path d="M8 3.500V6l1.700 1"/></svg>',
    uno: '<svg viewBox="0 0 16 12" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.600" stroke-linecap="round" stroke-linejoin="round"><path d="m4 6.500 3 3 6-7"/></svg>',
    dos: '<svg viewBox="0 0 16 12" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.600" stroke-linecap="round" stroke-linejoin="round"><path d="m1 6.500 3 3 6-7M7.500 8.800l.8.700 6-7"/></svg>',
    mal: '<svg viewBox="0 0 16 12" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.600" stroke-linecap="round"><path d="M8 2v4.500M8 9.300v.1"/></svg>'
  };
  const MAX = 10 * 1024 * 1024;
  // Extensión → tipo: el que da el móvil a veces viene vacío o con otro nombre. Los mismos que admite el almacén (supabase/30-mensajes.sql)
  const OFI = 'application/vnd.openxmlformats-officedocument.';
  const TIPOS = { pdf: 'application/pdf', txt: 'text/plain', doc: 'application/msword', docx: OFI + 'wordprocessingml.document', xls: 'application/vnd.ms-excel', xlsx: OFI + 'spreadsheetml.sheet',
    ppt: 'application/vnd.ms-powerpoint', pptx: OFI + 'presentationml.presentation', odt: 'application/vnd.oasis.opendocument.text' };
  const ACEPTA_DOC = Object.keys(TIPOS).map(e => '.' + e).join(',');
  const extDe = n => (/\.([a-z0-9]{1,5})$/i.exec(n || '') || [])[1]?.toLowerCase() || '';
  const peso = b => b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1048576).toLocaleString('es-ES', { maximumFractionDigits: 1 })} MB`;
  const esFoto = a => /^image\//.test((a && a.tipo) || '');
  const detalle = a => [(extDe(a.nombre) || 'archivo').toUpperCase(), a.peso ? peso(+a.peso) : ''].filter(Boolean).join(', ');

  async function preparar(f) {
    const ext = extDe(f.name);
    if (/^image\//.test(f.type) || ['jpg', 'jpeg', 'png', 'webp', 'heic', 'heif'].includes(ext)) {
      const url = URL.createObjectURL(f), img = new Image();
      try {
        await new Promise((si, no) => { img.onload = si; img.onerror = () => no(new Error('No se puede leer esa foto. Prueba con otra o haz una captura.')); img.src = url; });
        const k = Math.min(1, 1800 / Math.max(img.naturalWidth, img.naturalHeight)), w = Math.max(1, Math.round(img.naturalWidth * k)), h = Math.max(1, Math.round(img.naturalHeight * k));
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0, w, h);
        const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .84)); if (!blob) throw new Error('No se ha podido preparar la foto');
        return { blob, ext: 'jpg', nombre: 'foto.jpg', tipo: 'image/jpeg', peso: blob.size, w, h, url: URL.createObjectURL(blob) };
      } finally { URL.revokeObjectURL(url); }
    }
    if (!TIPOS[ext]) throw new Error('Se pueden mandar fotos, PDF, Word, Excel, PowerPoint y texto');
    if (f.size > MAX) throw new Error(`«${f.name}» pesa ${peso(f.size)}. El máximo son 10 MB.`);
    if (!f.size) throw new Error(`«${f.name}» está vacío`);
    const nombre = f.name.length > 120 ? f.name.slice(0, 110) + '.' + ext : f.name;
    return { blob: new Blob([f], { type: TIPOS[ext] }), ext, nombre, tipo: TIPOS[ext], peso: f.size, url: '' };
  }

  // Lo que se va a mandar, con sitio para una frase
  async function previa(archivos, con) {
    const lista = [];
    for (const f of archivos.slice(0, 6)) { try { lista.push(await preparar(f)); } catch (e) { U.tostada(e.message); } }
    if (!lista.length) return null;
    if (archivos.length > 6) U.tostada('Se pueden mandar 6 archivos a la vez: van los 6 primeros');
    const d = document.createElement('dialog'); d.className = 'cx-chat ch-previa'; d.setAttribute('aria-label', 'Enviar a ' + con); document.body.append(d);
    const pinta = () => { d.querySelector('.ch-previa-z').innerHTML = lista.map((a, i) => `<figure class="${esFoto(a) ? '' : 'doc'}">${esFoto(a) ? `<img src="${a.url}" alt="Foto que vas a mandar">` : `<span class="adj-ico">${ICO.doc}</span><figcaption><b>${esc(a.nombre)}</b><small>${detalle(a)}</small></figcaption>`}${lista.length > 1 ? `<button type="button" data-quita="${i}" aria-label="Quitar">${ICO.cerrar}</button>` : ''}</figure>`).join(''); };
    d.innerHTML = `<div class="ch-previa-cab"><button type="button" class="ch-ico" data-cierra aria-label="Cancelar">${ICO.cerrar}</button><b>Enviar a ${esc(con)}</b></div><div class="ch-previa-z"></div>
      <form class="escribe"><textarea class="entrada" rows="1" maxlength="1000" placeholder="Añade un mensaje" aria-label="Mensaje"></textarea><button class="escribe-enviar" aria-label="Enviar">${ICO.enviar}</button></form>`;
    pinta(); d.showModal(); if (document.activeElement) document.activeElement.blur();
    return new Promise(res => {
      let r = null;
      d.addEventListener('click', e => { const q = e.target.closest('[data-quita]'); if (q) { lista.splice(+q.dataset.quita, 1); return pinta(); } if (e.target.closest('[data-cierra]')) d.close(); });
      d.querySelector('form').onsubmit = e => { e.preventDefault(); r = { lista, texto: d.querySelector('textarea').value.trim() }; d.close(); };
      d.addEventListener('close', () => { d.remove(); res(r); }, { once: true });
    });
  }
  function ver({ url, nombre, guardar }) {
    const d = document.createElement('dialog'); d.className = 'cx-chat ch-visor'; d.setAttribute('aria-label', 'Foto'); document.body.append(d);
    d.innerHTML = `<div class="ch-previa-cab"><button type="button" class="ch-ico" data-cierra aria-label="Cerrar">${ICO.volver}</button><b></b><button type="button" class="ch-ico" data-guarda aria-label="Guardar la foto">${ICO.bajar}</button></div><img src="${esc(url)}" alt="${esc(nombre || 'Foto')}">`;
    d.addEventListener('click', e => { if (e.target.closest('[data-guarda]')) return guardar(); if (e.target.closest('[data-cierra]') || e.target === d) return d.close(); if (e.target.tagName === 'IMG') d.classList.toggle('cerca'); });
    d.addEventListener('close', () => d.remove(), { once: true }); d.showModal();
  }
  return { ICO, preparar, previa, ver, esFoto, detalle, peso, extDe, ACEPTA_DOC };
})();
