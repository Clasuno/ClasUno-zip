/* Corrector de deberes: lo que se guarda en este dispositivo para ver el progreso y repasar los fallos.
   Nunca se guardan las fotos: solo el texto de la corrección (enunciados, respuestas y explicaciones), en el localStorage
   del navegador. No sale del dispositivo y se borra con «Borrar lo guardado».

   Repaso espaciado (como las fichas de estudio): cada ejercicio fallado vuelve al día siguiente; si sale bien a la primera,
   vuelve a los 3 días, luego a los 7, y después se da por dominado. Si falla (o mira la pista o la solución), vuelve a empezar.

   Lo usa assets/corrector.js:
     Repaso.guardar(res)            → id de la corrección (no guarda ejemplos ni hojas que no son deberes; no duplica)
     Repaso.correccion(id)          → res listo para Corrector.mostrar
     Repaso.lista()                 → correcciones guardadas, la más nueva primero
     Repaso.anadir(item)            → mete en el repaso un ejercicio (por ejemplo, uno de práctica que ha fallado)
     Repaso.pendientes()            → lo que toca repasar hoy
     Repaso.responder(id, bien)     → apunta el resultado y decide cuándo vuelve
     Repaso.resumen()               → cifras para «Tu progreso»
     Repaso.quitar(id) · Repaso.borrarTodo()
     Repaso.usar(clave) · Repaso.claveDe(nombre) · Repaso.cuantosDe(clave) → cada hijo de la cuenta, con lo suyo */
window.Repaso = (() => {
  const BASE = 'clasuno-corrector-v1';
  let CLAVE = BASE;
  // Con cuenta, cada hijo tiene lo suyo (v28): usar(clave) cambia de alumno. Lo guardado antes de separarlo pasa al primero que se elija
  const claveDe = nombre => { const s = window.U && U.sesion(); return s && nombre ? `${s.id || 'demo'}:${nombre}` : ''; };
  function usar(quien) {
    CLAVE = quien ? BASE + ':' + quien : BASE;
    try { if (quien && !localStorage.getItem(CLAVE)) { const v = localStorage.getItem(BASE); if (v) { localStorage.setItem(CLAVE, v); localStorage.removeItem(BASE); } } } catch (e) {}
  }
  // Cuántos fallos tiene para repasar hoy, sin cambiar de alumno
  const cuantosDe = quien => { try { const d = JSON.parse(localStorage.getItem(BASE + (quien ? ':' + quien : '')) || 'null'); return d && Array.isArray(d.rep) ? d.rep.filter(x => x.prox <= Date.now()).length : 0; } catch (e) { return 0; } };
  const MAX_CORR = 30, MAX_REP = 150, DIA = 864e5;
  const ESPERA = [1, 3, 7]; // días hasta que vuelve a salir, según cuántas veces seguidas ha salido bien
  const vacio = () => ({ corr: [], rep: [], dias: [], dominados: 0 });

  function leer() {
    try { const d = JSON.parse(localStorage.getItem(CLAVE) || 'null'); if (d && Array.isArray(d.corr) && Array.isArray(d.rep)) return { ...vacio(), ...d }; } catch (e) {}
    return vacio();
  }
  function escribir(d) {
    d.corr = d.corr.slice(0, MAX_CORR); d.rep = d.rep.slice(-MAX_REP); d.dias = (d.dias || []).slice(-120);
    // Si el navegador se queda sin sitio, se van quitando las correcciones más antiguas (el repaso se queda)
    for (let i = 0; i < 12; i++) {
      try { localStorage.setItem(CLAVE, JSON.stringify(d)); return true; }
      catch (e) { if (d.corr.length > 1) d.corr.pop(); else return false; }
    }
    return false;
  }
  const fecha = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const inicioDia = (t = Date.now()) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const dentroDe = dias => inicioDia(Date.now() + dias * DIA) + 4 * 36e5; // a las 4 de la mañana de ese día
  const marcarDia = d => { const h = fecha(); if (!d.dias.includes(h)) d.dias.push(h); };
  const finalDe = s => { const p = String(s ?? '').split(/→|=>/); return p[p.length - 1].trim(); };
  const comparable = sol => !!sol && finalDe(sol).length <= 60; // lo mismo que «Inténtalo otra vez» (deberes.js)
  // Huella de una corrección, para no guardarla dos veces (al recargar la página llega otra vez desde la portada)
  const huella = r => [r.asignatura, r.tema, r.resumen, ...(r.ejercicios || []).map(e => e.numero + e.respuesta_alumno)].join('|').slice(0, 2000);

  function guardar(res) {
    const r = res && res.resultado;
    if (!res || !res.ia || !r || !r.es_tarea || !Array.isArray(r.ejercicios) || !r.ejercicios.length) return null;
    const d = leer(), h = huella(r);
    const ya = d.corr.find(c => c.h === h); if (ya) return ya.id;
    const id = 'c' + Date.now().toString(36);
    d.corr.unshift({ id, t: Date.now(), h, r: JSON.parse(JSON.stringify(r)) });
    // Los que ha fallado entran en el repaso (con «Solo pistas» no hay solución para comprobarlo: aún los está haciendo)
    for (const e of r.ejercicios) {
      if (!['mal', 'incompleto'].includes(e.estado) || !comparable(e.solucion) || !e.enunciado) continue;
      meter(d, { id: `${id}:${e.numero}`, de: id, origen: 'ejercicio', numero: e.numero, enunciado: e.enunciado, solucion: e.solucion,
        pista: e.pista, pasos: e.pasos, tipo: e.tipo_error, por_que: e.por_que, asignatura: r.asignatura, curso: r.curso, tema: r.tema });
    }
    marcarDia(d); escribir(d);
    return id;
  }
  function meter(d, it) {
    if (d.rep.some(x => x.id === it.id)) return false;
    d.rep.push({ ...it, pasos: Array.isArray(it.pasos) ? it.pasos.slice(0, 8) : [], caja: 0, fallos: 1, t: Date.now(), prox: dentroDe(1) });
    return true;
  }
  function anadir(it) {
    if (!it || !it.id || !it.enunciado || !comparable(it.solucion)) return false;
    const d = leer(), ok = meter(d, it); if (ok) escribir(d); return ok;
  }
  function correccion(id) {
    const c = leer().corr.find(x => x.id === id);
    return c ? { ok: true, resultado: JSON.parse(JSON.stringify(c.r)), ia: true, idHistorial: c.id, fechaHistorial: c.t } : null;
  }
  const lista = () => leer().corr.map(c => ({ id: c.id, t: c.t, asignatura: c.r.asignatura, curso: c.r.curso, tema: c.r.tema,
    n: c.r.ejercicios.length, bien: c.r.ejercicios.filter(e => e.estado === 'bien').length, enfoque: c.r.enfoque }));

  const pendientes = () => leer().rep.filter(x => x.prox <= Date.now()).sort((a, b) => a.prox - b.prox);
  // bien = a la primera y sin ayuda. Si no, vuelve mañana y empieza de cero.
  function responder(id, bien) {
    const d = leer(), x = d.rep.find(y => y.id === id); if (!x) return null;
    if (bien) {
      x.caja++;
      if (x.caja >= ESPERA.length) { d.rep = d.rep.filter(y => y !== x); d.dominados = (d.dominados || 0) + 1; marcarDia(d); escribir(d); return { dominado: true }; }
      x.prox = dentroDe(ESPERA[x.caja]);
    } else { x.caja = 0; x.fallos++; x.prox = dentroDe(1); }
    marcarDia(d); escribir(d);
    return { dominado: false, vuelve: Math.round((inicioDia(x.prox) - inicioDia()) / DIA) };
  }

  function resumen() {
    const d = leer(), ahora = Date.now(), mes = d.corr.filter(c => ahora - c.t < 30 * DIA);
    const ejs = mes.flatMap(c => c.r.ejercicios.filter(e => e.estado !== 'ilegible' && e.estado !== 'sin_hacer'));
    const pct = l => l.length ? Math.round(100 * l.filter(e => e.estado === 'bien').length / l.length) : null;
    // ¿Mejora? Bien a la primera en las 3 últimas hojas frente a las anteriores (si hay suficientes)
    const ult = mes.slice(0, 3).flatMap(c => c.r.ejercicios), ant = mes.slice(3).flatMap(c => c.r.ejercicios);
    const cambio = ult.length >= 5 && ant.length >= 5 ? pct(ult) - pct(ant) : null;
    // El fallo que más se repite (por el nombre del tipo de error)
    const cuenta = {};
    for (const c of mes) for (const t of c.r.tipos_error || []) {
      const k = String(t.tipo || '').trim(); if (!k) continue;
      const kk = Object.keys(cuenta).find(x => x.toLowerCase() === k.toLowerCase()) || k;
      cuenta[kk] = (cuenta[kk] || 0) + Math.max(1, (t.ejercicios || []).length);
    }
    const top = Object.entries(cuenta).sort((a, b) => b[1] - a[1])[0];
    // Racha: días seguidos con algo hecho (corregir o repasar), contando hasta hoy o ayer
    const dias = new Set(d.dias); let racha = 0;
    for (let t = dias.has(fecha()) ? ahora : ahora - DIA; dias.has(fecha(t)); t -= DIA) racha++;
    const pend = d.rep.filter(x => x.prox <= ahora).length;
    const manana = d.rep.filter(x => x.prox > ahora && x.prox <= dentroDe(1)).length;
    return { hojas: mes.length, total: d.corr.length, ejercicios: ejs.length, pct: pct(ejs), cambio, fallo: top ? { tipo: top[0], veces: top[1] } : null,
      racha, pendientes: pend, manana, enRepaso: d.rep.length, dominados: d.dominados || 0 };
  }

  function quitar(id) { const d = leer(); d.corr = d.corr.filter(c => c.id !== id); d.rep = d.rep.filter(x => x.de !== id); escribir(d); }
  function borrarTodo() { try { localStorage.removeItem(CLAVE); } catch (e) {} }

  return { usar, claveDe, cuantosDe, guardar, correccion, lista, anadir, pendientes, responder, resumen, quitar, borrarTodo };
})();
