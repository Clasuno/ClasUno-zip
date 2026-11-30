/* Plan de estudio hasta un examen.
   ClasUno lo reparte día a día: clases con el profe (en los huecos que tiene libres), ratos de estudio con un tema y una tarea
   concreta, un simulacro, el repaso de la víspera y días de descanso. Se usa en el panel de la familia y en la portada.
   Todo se calcula en el navegador con reglas; no hace falta la IA. */
window.Plan = (() => {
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
          clasesSemana (0–3), profe ({ id, nombre, libre: ['L17'…] } o null), reservadas [{ f, hora, titulo, detalle }], hoy } */
  function crear(o) {
    const hoy = cero(o.hoy || new Date()), fin = cero(deIso(o.examen));
    const n = entre(hoy, fin);
    if (!(n >= 0)) return null;
    const asigNombre = o.asigNombre || 'la asignatura';
    const dias = o.dias && o.dias.length ? o.dias : ['L', 'M', 'X', 'J', 'V'];
    const horas = Math.max(1, Math.min(14, +o.horas || 4));
    const clasesSemana = Math.max(0, Math.min(3, o.clasesSemana == null ? 1 : +o.clasesSemana));
    const temas = (o.temas || []).filter(Boolean);
    // Lo que más cuesta según los informes de los profes: se recuerda en las clases y al practicar
    const cuesta = (o.cuesta || []).filter(Boolean).map(c => c.charAt(0).toLowerCase() + c.slice(1));
    const lista = temas.length ? temas : ['Repaso general'];
    const profe = o.profe || null, nomProfe = profe ? profe.nombre.split(' ')[0] : null;
    const out = Array.from({ length: n + 1 }, (_, i) => { const d = mas(hoy, i); return { f: iso(d), d, letra: LETRA[d.getDay()], ses: [] }; });
    const ponId = (x, s) => { s.id = `${x.f}-${s.tipo}`; s.f = x.f; x.ses.push(s); return s; };
    const examen = out[n];
    ponId(examen, { tipo: 'examen', titulo: `Examen de ${asigNombre}`, tema: o.tema || '',
      detalle: 'Desayuna bien, llega con tiempo y lee todo el examen antes de empezar: primero lo que mejor sabes.' });
    // Las clases que ya están reservadas se pintan y cuentan como clases del plan
    (o.reservadas || []).forEach(r => { const x = out.find(y => y.f === r.f); if (x && x !== examen) ponId(x, { tipo: 'reservada', titulo: r.titulo, hora: r.hora, detalle: r.detalle || 'Ya está en tu calendario. Lleva apuntadas las dudas de tus ratos de estudio.' }); });
    const resumen = () => {
      const todas = out.flatMap(x => x.ses);
      const marcables = todas.filter(s => ['estudio', 'simulacro', 'repaso'].includes(s.tipo));
      return { dias: n, clases: todas.filter(s => s.tipo === 'clase' || s.tipo === 'reservada').length, recomendadas: todas.filter(s => s.tipo === 'clase').length,
        estudioMin: marcables.reduce((a, s) => a + (s.min || 0), 0), sesiones: marcables.length, simulacro: todas.some(s => s.tipo === 'simulacro'), ids: marcables.map(s => s.id) };
    };
    const plan = { dias: out, examen: examen.f, hoyF: iso(hoy), asig: o.asig, asigNombre, temas: lista, profe, horas, dias_estudio: dias, clasesSemana };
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
      detalle: `Un examen de práctica de ${asigNombre} con el reloj delante, como el día de verdad. Después, corrígelo con el asistente y apunta los fallos: son lo que toca repasar.` });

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
            : `${tema}.${c ? ` Que insista en lo que más cuesta: ${c}.` : ''} Lleva apuntadas las dudas de tus ratos de estudio.` });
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
        practicar: `Ejercicios tipo examen de ${tema}, sin mirar la solución hasta acabar. Corrígelos con el asistente.`,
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
    return Object.assign(plan, { resumen: resumen() });
  }

  /* ---------- Pintar ---------- */
  const corto = s => s.tipo === 'examen' ? 'Examen' : s.tipo === 'clase' || s.tipo === 'reservada' ? `Clase${s.hora ? ' ' + s.hora : ''}` : `${{ estudio: 'Estudio', simulacro: 'Simulacro', repaso: 'Repaso' }[s.tipo]} ${durTxt(s.min)}`;
  const ORDEN = { examen: 0, reservada: 1, clase: 2, simulacro: 3, estudio: 4, repaso: 5 };
  const ordenar = ses => ses.slice().sort((a, b) => ORDEN[a.tipo] - ORDEN[b.tipo]);

  // Calendario por semanas (lunes a domingo), desde hoy hasta el examen
  function rejilla(plan, { sel, hechas = {} } = {}) {
    const ini = lunesDe(plan.dias[0].d), finD = plan.dias[plan.dias.length - 1].d;
    const porF = Object.fromEntries(plan.dias.map(x => [x.f, x]));
    let celdas = '';
    for (let d = new Date(ini), i = 0; i < 400; d = mas(d, 1), i++) {
      if (d > finD && d.getDay() === 1) break;
      const f = iso(d), x = porF[f], mesTxt = d.getDate() === 1 || f === plan.dias[0].f ? `<small>${fmt(d, { month: 'short' }).replace('.', '')}</small>` : '';
      if (!x) { celdas += `<span class="pl-dia fuera" aria-hidden="true"><b>${d.getDate()}${mesTxt}</b></span>`; continue; }
      const ses = ordenar(x.ses);
      const pills = ses.map(s => `<span class="pl-p ${s.tipo}${hechas[s.id] ? ' hecha' : ''}"><i></i><em>${esc(corto(s))}</em></span>`).join('');
      const etiqueta = `${fmt(d, { weekday: 'long', day: 'numeric', month: 'long' })}: ${ses.length ? ses.map(corto).join(', ') : 'descanso'}`;
      celdas += `<button type="button" class="pl-dia${f === plan.hoyF ? ' hoy' : ''}${f === sel ? ' sel' : ''}${f === plan.examen ? ' ex' : ''}${!ses.length ? ' libre' : ''}" data-pl-dia="${f}" aria-pressed="${f === sel}" aria-label="${esc(etiqueta)}">
        <b>${d.getDate()}${mesTxt}</b>${pills || '<span class="pl-desc">Descanso</span>'}</button>`;
    }
    return `<div class="pl-rej" role="group" aria-label="Calendario del plan">${SEMANA.map(l => `<span class="pl-cab">${{ L: 'lun', M: 'mar', X: 'mié', J: 'jue', V: 'vie', S: 'sáb', D: 'dom' }[l]}</span>`).join('')}${celdas}</div>`;
  }

  const leyenda = () => `<div class="pl-leyenda">${[['clase', 'Clase con el profe'], ['estudio', 'Estudio'], ['simulacro', 'Simulacro'], ['repaso', 'Repaso final'], ['examen', 'Examen']]
    .map(([t, n]) => `<span><i class="pl-p ${t}"><i></i></i>${n}</span>`).join('')}</div>`;

  // Lo que toca un día, con la tarea explicada. accion(s) devuelve los botones de cada sesión (cambian entre panel y portada).
  function detalle(plan, f, { hechas = {}, accion } = {}) {
    const x = plan.dias.find(y => y.f === f) || plan.dias[0];
    const faltan = entre(x.d, deIso(plan.examen));
    const accionDef = s => ['estudio', 'simulacro', 'repaso'].includes(s.tipo)
      ? `<button type="button" class="pl-check" data-pl-hecha="${s.id}" aria-pressed="${!!hechas[s.id]}">${hechas[s.id] ? '✓ Hecho' : 'Marcar como hecho'}</button>` : '';
    const items = ordenar(x.ses).map(s => `<div class="pl-item ${s.tipo}${hechas[s.id] ? ' hecha' : ''}">
        <span class="pl-barra"></span>
        <div class="pl-item-txt"><b>${esc(s.titulo)}</b><small>${[s.hora ? 'a las ' + s.hora : '', s.min ? durTxt(s.min) : '', s.tema].filter(Boolean).map(esc).join(' · ')}</small><p>${esc(s.detalle)}</p></div>
        <div class="pl-acc">${(accion && accion(s, x)) || accionDef(s)}</div></div>`).join('');
    return `<h3 class="pl-dtit">${may(fmt(x.d, { weekday: 'long', day: 'numeric', month: 'long' }))}<small>${faltan === 0 ? 'Día del examen' : faltan === 1 ? 'Falta 1 día para el examen' : `Faltan ${faltan} días para el examen`}</small></h3>
      ${items || `<div class="pl-item libre"><span class="pl-barra"></span><div class="pl-item-txt"><b>Descanso</b><p>Descansar también cuenta: mientras tanto, la cabeza asienta lo que has estudiado.</p></div></div>`}`;
  }

  // Archivo .ics para pasar el plan a Google Calendar, Apple o Outlook
  function ics(plan, { quien = '' } = {}) {
    const linea = t => String(t).replace(/\\/g, '\\\\').replace(/[,;]/g, m => '\\' + m).replace(/\n/g, '\\n');
    const dt = (f, h) => f.replace(/-/g, '') + (h ? 'T' + h.replace(':', '') + '00' : '');
    const sello = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const ev = plan.dias.flatMap(x => x.ses.filter(s => s.tipo !== 'reservada').flatMap(s => {
      const sig = iso(mas(x.d, 1));
      const cuando = s.hora ? [`DTSTART:${dt(x.f, s.hora)}`, `DTEND:${dt(x.f, `${String(+s.hora.slice(0, 2) + Math.ceil((s.min || 60) / 60)).padStart(2, '0')}:${s.hora.slice(3)}`)}`]
        : [`DTSTART;VALUE=DATE:${dt(x.f)}`, `DTEND;VALUE=DATE:${dt(sig)}`];
      const tit = `${s.tipo === 'examen' ? '📝 ' : ''}${s.titulo}${s.min && !s.hora ? ' · ' + durTxt(s.min) : ''}${quien ? ' · ' + quien : ''}`;
      return ['BEGIN:VEVENT', `UID:${s.id}-${plan.asig || 'plan'}-${plan.examen}@clasuno`, `DTSTAMP:${sello}`, ...cuando, `SUMMARY:${linea(tit)}`, `DESCRIPTION:${linea([s.tema, s.detalle].filter(Boolean).join('. '))}`, 'END:VEVENT'];
    }));
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ClasUno//Plan de estudio//ES', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${linea('Plan de ' + plan.asigNombre)}`, ...ev, 'END:VCALENDAR'].join('\r\n');
  }
  function descargarIcs(plan, opciones) {
    const url = URL.createObjectURL(new Blob([ics(plan, opciones)], { type: 'text/calendar;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `plan-${(plan.asigNombre || 'estudio').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-')}.ics` });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  return { crear, rejilla, detalle, leyenda, ics, descargarIcs, durTxt, SEMANA, iso, deIso };
})();
