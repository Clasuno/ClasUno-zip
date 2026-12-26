/* Plan de estudio hasta un examen.
   ClasUno lo reparte día a día: clases con el profe (en los huecos que tiene libres), ratos de estudio con un tema y una tarea
   concreta, un simulacro, el repaso de la víspera y días de descanso. Se usa en el panel de la familia y en la portada.
   Todo se calcula en el navegador con reglas; no hace falta la IA. */
window.Plan = (() => {
  // Solo el movimiento que añade este archivo (el estilo del plan está en estilo.css → .pl-*):
  // el día elegido «salta», lo que toca ese día entra en cascada y «Hecho» se marca con un pequeño rebote
  if (!document.getElementById('pl-mov')) document.head.insertAdjacentHTML('beforeend', `<style id="pl-mov">
    .pl-dia{transition:border-color .2s,box-shadow .25s,transform .3s cubic-bezier(.16,1,.3,1),background .2s}
    @media (hover:hover){.pl-dia:not(.fuera):hover{transform:translateY(-2px);border-color:var(--linea-2)}}
    .pl-dia.sel{animation:plSel .45s cubic-bezier(.34,1.56,.64,1)}
    @keyframes plSel{40%{transform:scale(1.04)}}
    .pl-dia.hoy .pl-hoy-et{animation:plHoy 2.2s ease-out infinite}
    @keyframes plHoy{70%,100%{box-shadow:0 0 0 7px transparent}}
    .pl-item{animation:plEntra .5s cubic-bezier(.16,1,.3,1) both}
    .pl-item:nth-of-type(2){animation-delay:.06s}.pl-item:nth-of-type(3){animation-delay:.12s}.pl-item:nth-of-type(n+4){animation-delay:.18s}
    @keyframes plEntra{from{opacity:0;transform:translateY(10px)}}
    .pl-check[aria-pressed="true"] .pl-caja{animation:plOk .45s cubic-bezier(.34,1.56,.64,1)}
    @keyframes plOk{0%{transform:scale(.5)}60%{transform:scale(1.2)}}
    .pl-check{transition:background .2s,border-color .2s,transform .2s}
    .pl-check:active{transform:scale(.96)}
    @media (prefers-reduced-motion:reduce){.pl-dia.sel,.pl-dia.hoy .pl-hoy-et,.pl-item,.pl-check[aria-pressed="true"] .pl-caja{animation:none}}
  </style>`);
  const LETRA = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];          // getDay() → letra (la que usan los horarios de los profes)
  const SEMANA = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const deIso = t => { const [a, m, d] = String(t).slice(0, 10).split('-').map(Number); return new Date(a, m - 1, d); };
  const cero = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
  const mas = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const lunesDe = d => mas(cero(d), -((d.getDay() + 6) % 7));
  const entre = (a, b) => Math.round((cero(b) - cero(a)) / 864e5);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const may = t => t ? t.charAt(0).toUpperCase() + t.slice(1) : t;
  const durTxt = m => m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ' ' + (m % 60) : ''}` : `${m} min`;
  const fmt = (d, o) => d.toLocaleDateString('es-ES', o);

  /* o = { asig, asigNombre, examen (aaaa-mm-dd), tema, temas[], dias ['L','M'…] (cuándo puede estudiar), horas (a la semana),
          clasesSemana (0–3), profe ({ id, nombre, libre: ['L17'…] } o null), reservadas [{ f, hora, titulo, detalle }], hoy,
          inicio (aaaa-mm-dd: el día que se hizo el plan; sin él, hoy). Con inicio, el plan no cambia de un día para otro y lo hecho sigue ahí } */
  function crear(o) {
    const hoy = cero(o.hoy || new Date()), fin = cero(deIso(o.examen));
    if (!(entre(hoy, fin) >= 0)) return null;
    const ini = o.inicio && deIso(o.inicio) < hoy ? cero(deIso(o.inicio)) : hoy, n = entre(ini, fin), hoyF = iso(hoy);
    const asigNombre = o.asigNombre || 'la asignatura';
    const dias = o.dias && o.dias.length ? o.dias : ['L', 'M', 'X', 'J', 'V'];
    const horas = Math.max(1, Math.min(14, +o.horas || 4));
    const clasesSemana = Math.max(0, Math.min(3, o.clasesSemana == null ? 1 : +o.clasesSemana));
    const temas = (o.temas || []).filter(Boolean);
    // Lo que más cuesta según los informes de los profes: se recuerda en las clases y al practicar
    const cuesta = (o.cuesta || []).filter(Boolean).map(c => c.charAt(0).toLowerCase() + c.slice(1));
    const lista = temas.length ? temas : ['Repaso general'];
    const profe = o.profe || null, nomProfe = profe ? profe.nombre.split(' ')[0] : null;
    const out = Array.from({ length: n + 1 }, (_, i) => { const d = mas(ini, i); return { f: iso(d), d, letra: LETRA[d.getDay()], ses: [] }; });
    const ponId = (x, s) => { s.id = `${x.f}-${s.tipo}`; s.f = x.f; x.ses.push(s); return s; };
    const examen = out[n];
    ponId(examen, { tipo: 'examen', titulo: `Examen de ${asigNombre}`, tema: o.tema || '',
      detalle: 'Desayuna bien, llega con tiempo y lee todo el examen antes de empezar: primero lo que mejor sabes.' });
    // Las clases que ya están reservadas se pintan y cuentan como clases del plan
    (o.reservadas || []).forEach(r => { const x = out.find(y => y.f === r.f); if (x && x !== examen) ponId(x, { tipo: 'reservada', titulo: r.titulo, hora: r.hora, detalle: r.detalle || 'Ya está en tu calendario. Lleva apuntadas las dudas de tus ratos de estudio.' }); });
    const resumen = () => {
      const todas = out.flatMap(x => x.ses);
      const marcables = todas.filter(s => ['estudio', 'simulacro', 'repaso'].includes(s.tipo));
      return { dias: entre(hoy, fin), clases: todas.filter(s => s.tipo === 'clase' || s.tipo === 'reservada').length, recomendadas: todas.filter(s => s.tipo === 'clase').length,
        estudioMin: marcables.reduce((a, s) => a + (s.min || 0), 0), sesiones: marcables.length, simulacro: todas.some(s => s.tipo === 'simulacro'), ids: marcables.map(s => s.id) };
    };
    const plan = { dias: out, examen: examen.f, hoyF, asig: o.asig, asigNombre, temas: lista, profe, horas, dias_estudio: dias, clasesSemana };
    if (n === 0) return Object.assign(plan, { resumen: resumen() });

    const antes = out.slice(0, n);
    let libres = antes.filter(x => dias.includes(x.letra));
    if (!libres.length) libres = antes.slice();
    const vispera = out[n - 1];
    // Repaso de la víspera: corto y sin nada nuevo
    ponId(vispera, { tipo: 'repaso', titulo: 'Repaso final', min: 30, detalle: 'Solo los resúmenes y los fallos que has ido apuntando. Nada nuevo. Deja la mochila lista y a dormir pronto.' });
    // Simulacro: el último día libre antes de la víspera (si quedan 4 días o más)
    const simu = n >= 4 ? (libres.filter(x => x !== vispera && !x.ses.length).pop() || libres.filter(x => x !== vispera).pop()) : null;
    if (simu) ponId(simu, { tipo: 'simulacro', titulo: 'Simulacro de examen', min: horas >= 6 ? 90 : 60,
      detalle: `Un examen de práctica de ${asigNombre} con el reloj delante, como el día de verdad. Después, corrígelo con el corrector y apunta los fallos: son lo que toca repasar.` });

    // Clases con el profe: las que se pidan por semana, separadas entre sí y en días en que el profe tiene hueco
    const huecoDe = x => {
      if (!profe) return { hora: null };
      const h = (profe.libre || []).filter(l => l[0] === x.letra).map(l => +l.slice(1)).sort((a, b) => a - b);
      if (!(profe.libre || []).length) return { hora: null };
      return h.length ? { hora: `${String(h[0]).padStart(2, '0')}:00` } : null;
    };
    const semanas = {};
    antes.forEach(x => { const k = iso(lunesDe(x.d)); (semanas[k] = semanas[k] || []).push(x); });
    let nClase = 0;
    if (clasesSemana > 0) Object.values(semanas).forEach(sem => {
      const ya = sem.filter(x => x.ses.some(s => s.tipo === 'reservada')).length;
      let quedan = clasesSemana - ya; if (quedan <= 0) return;
      // Hoy no se recomienda clase: casi nunca da tiempo a reservarla
      const cand = sem.filter(x => x !== out[0] && x !== vispera && x !== simu && dias.includes(x.letra) && !x.ses.length && huecoDe(x));
      const elegidos = [];
      for (const x of cand) if (elegidos.length < quedan && elegidos.every(y => Math.abs(entre(y.d, x.d)) >= 2)) elegidos.push(x);
      for (const x of cand) if (elegidos.length < quedan && !elegidos.includes(x)) elegidos.push(x);
      elegidos.sort((a, b) => a.d - b.d).forEach(x => {
        const cerca = entre(x.d, fin) <= 4, tema = lista[nClase % lista.length], c = cuesta[nClase % Math.max(1, cuesta.length)]; nClase++;
        ponId(x, { tipo: 'clase', recomendada: true, titulo: profe ? `Clase con ${nomProfe}` : `Clase con un profe de ${asigNombre}`, hora: huecoDe(x).hora, min: 60, tema: cerca ? '' : tema, profe: profe && profe.id,
          detalle: cerca ? 'Clase de dudas antes del examen: lleva los ejercicios que no te salgan y haced un par tipo examen juntos.'
            : `${c ? `Que insista en lo que más cuesta: ${c}. ` : ''}Lleva apuntadas las dudas de tus ratos de estudio.` });
      });
    });

    // Estudio: cada día libre que queda, con un tema y una tarea. Antes de cada rato, 10 minutos para recordar el tema anterior.
    const porSesion = Math.max(30, Math.min(90, Math.round(horas * 60 / Math.max(1, dias.length) / 15) * 15));
    const normales = libres.filter(x => x !== vispera && x !== simu && !x.ses.some(s => s.tipo === 'examen'));
    const conClase = normales.filter(x => x.ses.some(s => s.tipo === 'clase' || s.tipo === 'reservada'));
    const solos = normales.filter(x => !conClase.includes(x));
    solos.forEach((x, i) => {
      const r = solos.length <= 2 ? .6 : i / solos.length;
      const fase = r < .4 ? 'entender' : r < .8 ? 'practicar' : 'repasar';
      const tema = lista[i % lista.length], antes1 = i > 0 ? lista[(i - 1) % lista.length] : null;
      const tarea = { entender: `Lee el resumen o los apuntes de ${tema} y haz 4 o 5 ejercicios fáciles. Apunta las dudas para la clase.`,
        practicar: `Ejercicios tipo examen de ${tema}, sin mirar la solución hasta acabar. Corrígelos con el corrector.`,
        repasar: `Vuelve a hacer los ejercicios que fallaste de ${tema}. Explícalo en voz alta, como si se lo contaras a alguien.` }[fase];
      ponId(x, { tipo: 'estudio', titulo: { entender: 'Estudio: entender', practicar: 'Estudio: practicar', repasar: 'Estudio: repasar fallos' }[fase], min: porSesion, tema, fase,
        detalle: tarea + (fase !== 'entender' && cuesta.length ? ` Ojo con lo que más cuesta: ${cuesta[i % cuesta.length]}.` : '')
          + (antes1 && antes1 !== tema ? ` Antes, 10 minutos sin apuntes: ¿qué recuerdas de ${antes1}?` : '') });
    });
    conClase.forEach(x => {
      const c = x.ses.find(s => s.tipo === 'clase' || s.tipo === 'reservada');
      ponId(x, { tipo: 'estudio', titulo: 'Después de la clase', min: 30, tema: c.tema || '', fase: 'clase',
        detalle: 'Repasa lo que habéis visto en la clase y haz los deberes que te deje. Es cuando mejor se queda.' });
    });
    // Una clase recomendada que no se reservó y ya ha pasado (o es para hoy, que no da tiempo) no se enseña
    antes.filter(x => x.f <= hoyF).forEach(x => {
      if (!x.ses.some(s => s.tipo === 'clase')) return;
      x.ses = x.ses.filter(s => s.tipo !== 'clase');
      x.ses.filter(s => s.fase === 'clase').forEach(s => { s.titulo = 'Estudio: repasar'; s.detalle = `Repasa ${s.tema || 'lo último que has estudiado'} sin mirar los apuntes y apunta las dudas.`; });
    });
    // Los días que ya pasaron se quedan como estaban cuando se cambiaron los días o las horas: lo hecho sigue contando
    if (o.pasado) antes.forEach(x => { if (x.f <= hoyF && Array.isArray(o.pasado[x.f])) x.ses = o.pasado[x.f]; });
    return Object.assign(plan, { resumen: resumen() });
  }

  /* ---------- Pintar ---------- */
  const corto = s => s.tipo === 'examen' ? 'Examen' : s.tipo === 'clase' || s.tipo === 'reservada' ? `Clase${s.hora ? ' ' + s.hora : ''}` : `${{ estudio: 'Estudio', simulacro: 'Simulacro', repaso: 'Repaso' }[s.tipo]} ${durTxt(s.min)}`;
  const nombre = s => s.tipo === 'examen' ? 'Examen' : s.tipo === 'clase' || s.tipo === 'reservada' ? 'Clase' : { estudio: 'Estudio', simulacro: 'Simulacro', repaso: 'Repaso' }[s.tipo];
  const ORDEN = { examen: 0, reservada: 1, clase: 2, simulacro: 3, estudio: 4, repaso: 5 };
  const ordenar = ses => ses.slice().sort((a, b) => ORDEN[a.tipo] - ORDEN[b.tipo]);
  const MARCABLE = ['estudio', 'simulacro', 'repaso'];

  // Un icono por tipo, para reconocer cada cosa de un vistazo (también en el móvil, donde no cabe el texto)
  const ICO = {
    clase: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c1.2-3.6 4-5.5 7-5.5s5.8 1.9 7 5.5"/>',
    estudio: '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5z"/><path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5z"/>',
    simulacro: '<circle cx="12" cy="13.5" r="7"/><path d="M12 10v3.5l2.5 1.5M10 3h4"/>',
    repaso: '<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 4v4.5h4.5"/>',
    examen: '<path d="M5 21V4M5 4h12l-2.5 4 2.5 4H5"/>',
    hecha: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    descanso: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
    reloj: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l2.5 1.5"/>',
    tema: '<path d="M4 6h16M4 12h10M4 18h13"/>'
  };
  ICO.reservada = ICO.clase;
  const ico = (t, cl = '') => `<svg class="pl-svg${cl ? ' ' + cl : ''}" viewBox="0 0 24 24" aria-hidden="true">${ICO[t] || ''}</svg>`;
  // Botón «Marcar como hecho» (casilla redonda). Lo usan también el panel y la portada.
  const checkTxt = h => `<span class="pl-caja">${ico('hecha')}</span>${h ? 'Hecho' : 'Marcar como hecho'}`;
  const check = (id, h, extra = '') => `<button type="button" class="pl-check" data-pl-hecha="${id}"${extra ? ' ' + extra : ''} aria-pressed="${!!h}">${checkTxt(h)}</button>`;
  // La tarea, en pasos cortos (una frase por paso)
  const pasos = t => {
    const p = String(t || '').replace(/([.?!])\s+(?=[¿¡A-ZÁÉÍÓÚÑ])/g, '$1\u0000').split('\u0000').filter(Boolean);
    return p.length > 1 ? `<ul class="pl-pasos">${p.map(y => `<li>${esc(y)}</li>`).join('')}</ul>` : p.length ? `<p>${esc(p[0])}</p>` : '';
  };

  // Calendario por semanas (lunes a domingo), desde hoy hasta el examen
  function rejilla(plan, { sel, hechas = {} } = {}) {
    const ini = lunesDe(plan.dias[0].d), finD = plan.dias[plan.dias.length - 1].d;
    const porF = Object.fromEntries(plan.dias.map(x => [x.f, x]));
    let celdas = '';
    for (let d = new Date(ini), i = 0; i < 400; d = mas(d, 1), i++) {
      if (d > finD && d.getDay() === 1) break;
      const f = iso(d), x = porF[f], mesTxt = d.getDate() === 1 || f === plan.dias[0].f ? `<small>${fmt(d, { month: 'short' }).replace('.', '')}</small>` : '';
      if (!x) { celdas += `<span class="pl-dia fuera" aria-hidden="true"><b>${d.getDate()}${mesTxt}</b></span>`; continue; }
      const ses = ordenar(x.ses), marc = ses.filter(s => MARCABLE.includes(s.tipo));
      const completo = marc.length > 0 && marc.every(s => hechas[s.id]);
      const pills = ses.map(s => {
        const h = hechas[s.id], extra = s.hora || (s.min ? durTxt(s.min) : '');
        return `<span class="pl-p ${s.tipo}${h ? ' hecha' : ''}">${ico(h ? 'hecha' : s.tipo)}<em>${nombre(s)}</em>${extra ? `<small>${esc(extra)}</small>` : ''}</span>`;
      }).join('');
      const etiqueta = `${f === plan.hoyF ? 'Hoy, ' : ''}${fmt(d, { weekday: 'long', day: 'numeric', month: 'long' })}: ${ses.length ? ses.map(corto).join(', ') : 'descanso'}${completo ? ' (hecho)' : ''}`;
      celdas += `<button type="button" class="pl-dia${f === plan.hoyF ? ' hoy' : ''}${f === sel ? ' sel' : ''}${f === plan.examen ? ' ex' : ''}${!ses.length ? ' libre' : ''}${completo ? ' completo' : ''}" data-pl-dia="${f}" aria-pressed="${f === sel}" aria-label="${esc(etiqueta)}">
        <b>${d.getDate()}${mesTxt}${f === plan.hoyF ? '<span class="pl-hoy-et">Hoy</span>' : ''}${completo ? ico('hecha', 'pl-ok') : ''}</b>${pills || `<span class="pl-desc">${ico('descanso')}Descanso</span>`}</button>`;
    }
    return `<div class="pl-rej" role="group" aria-label="Calendario del plan">${SEMANA.map(l => `<span class="pl-cab">${{ L: 'lun', M: 'mar', X: 'mié', J: 'jue', V: 'vie', S: 'sáb', D: 'dom' }[l]}</span>`).join('')}${celdas}</div>`;
  }

  const leyenda = () => `<div class="pl-leyenda">${[['clase', 'Clase con el profe'], ['estudio', 'Estudio'], ['simulacro', 'Simulacro'], ['repaso', 'Repaso final'], ['examen', 'Examen']]
    .map(([t, n]) => `<span class="pl-ley ${t}">${ico(t)}${n}</span>`).join('')}</div>`;

  // Lo que toca un día, con la tarea en pasos. accion(s) devuelve los botones de cada sesión (cambian entre panel y portada).
  // Las flechas pasan al día anterior o al siguiente sin volver al calendario.
  function detalle(plan, f, { hechas = {}, accion } = {}) {
    const x = plan.dias.find(y => y.f === f) || plan.dias[0];
    const i = plan.dias.indexOf(x), ant = plan.dias[i - 1], sig = plan.dias[i + 1];
    const faltan = entre(x.d, deIso(plan.examen));
    const accionDef = s => MARCABLE.includes(s.tipo) ? check(s.id, hechas[s.id]) : '';
    const meta = s => [s.hora ? ['reloj', 'a las ' + s.hora] : null, s.min ? ['reloj', durTxt(s.min)] : null, s.tema ? ['tema', s.tema] : null]
      .filter(Boolean).map(([t, v]) => `<span>${ico(t)}${esc(v)}</span>`).join('');
    const items = ordenar(x.ses).map(s => `<div class="pl-item ${s.tipo}${hechas[s.id] ? ' hecha' : ''}">
        <span class="pl-ico">${ico(hechas[s.id] ? 'hecha' : s.tipo)}</span>
        <div class="pl-item-txt"><b>${esc(s.titulo)}</b>${meta(s) ? `<div class="pl-meta">${meta(s)}</div>` : ''}${pasos(s.detalle)}</div>
        <div class="pl-acc">${(accion && accion(s, x)) || accionDef(s)}</div></div>`).join('');
    const flecha = (y, txt, sim) => `<button type="button" class="pl-flecha"${y ? ` data-pl-dia="${y.f}"` : ' disabled'} aria-label="${txt}">${sim}</button>`;
    const titulo = x.f === plan.hoyF ? `Hoy, ${fmt(x.d, { weekday: 'long', day: 'numeric' })}` : may(fmt(x.d, { weekday: 'long', day: 'numeric', month: 'long' }));
    return `<div class="pl-dcab"><h3 class="pl-dtit">${titulo}<small>${faltan === 0 ? 'Día del examen' : faltan === 1 ? 'Falta 1 día para el examen' : `Faltan ${faltan} días para el examen`}</small></h3>
      <div class="pl-nav">${flecha(ant, 'Día anterior', '‹')}${flecha(sig, 'Día siguiente', '›')}</div></div>
      ${items || `<div class="pl-item libre"><span class="pl-ico">${ico('descanso')}</span><div class="pl-item-txt"><b>Descanso</b><p>Descansar también cuenta: mientras tanto, la cabeza asienta lo que has estudiado.</p></div></div>`}`;
  }

  // Archivo .ics para pasar el plan a Google Calendar, Apple o Outlook
  function ics(plan, { quien = '' } = {}) {
    const linea = t => String(t).replace(/\\/g, '\\\\').replace(/[,;]/g, m => '\\' + m).replace(/\n/g, '\\n');
    const dt = (f, h) => f.replace(/-/g, '') + (h ? 'T' + h.replace(':', '') + '00' : '');
    const sello = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const ev = plan.dias.filter(x => x.f >= plan.hoyF).flatMap(x => x.ses.filter(s => s.tipo !== 'reservada' && s.tipo !== 'clase').flatMap(s => { // ni las reservadas (ya están) ni las recomendadas (aún no se han pedido)
      const sig = iso(mas(x.d, 1));
      const cuando = s.hora ? [`DTSTART:${dt(x.f, s.hora)}`, `DTEND:${dt(x.f, `${String(+s.hora.slice(0, 2) + Math.ceil((s.min || 60) / 60)).padStart(2, '0')}:${s.hora.slice(3)}`)}`]
        : [`DTSTART;VALUE=DATE:${dt(x.f)}`, `DTEND;VALUE=DATE:${dt(sig)}`];
      const tit = `${s.tipo === 'examen' ? '📝 ' : ''}${s.titulo}${s.min && !s.hora ? ' · ' + durTxt(s.min) : ''}${quien ? ' · ' + quien : ''}`;
      return ['BEGIN:VEVENT', `UID:${s.id}-${plan.asig || 'plan'}-${plan.examen}${quien ? '-' + encodeURIComponent(quien) : ''}@clasuno`, `DTSTAMP:${sello}`, ...cuando, `SUMMARY:${linea(tit)}`, `DESCRIPTION:${linea([s.tema, s.detalle].filter(Boolean).join('. '))}`, 'END:VEVENT'];
    }));
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ClasUno//Plan de estudio//ES', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${linea('Plan de ' + plan.asigNombre)}`, ...ev, 'END:VCALENDAR'].join('\r\n');
  }
  // Devuelve (promesa) si se ha guardado: dentro de la app se abre la hoja del sistema y se puede cancelar
  function descargarIcs(plan, opciones) {
    const nombre = `plan-${(plan.asigNombre || 'estudio').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-')}.ics`;
    return U.descargar(new Blob([ics(plan, opciones)], { type: 'text/calendar;charset=utf-8' }), nombre);
  }

  return { crear, rejilla, detalle, leyenda, ics, descargarIcs, durTxt, SEMANA, iso, deIso, ico, check, checkTxt };
})();
