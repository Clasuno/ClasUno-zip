// Objetos dibujados con volumen (mismas caras lisas que el barrio en relieve): accesos del Inicio y pantallas vacías.
// OBJ('calendario') devuelve el SVG; los colores salen de las variables --o-* de .obj, así valen en claro y en negro.
window.OBJ = (() => {
  // Una pieza con grosor: la silueta repetida hacia atrás (canto) y la cara delante, en perspectiva suave
  const pieza = (d, { x = 0, y = 0, fondo = 7, cara = 'a', canto = 'c', dentro = '', m = '.93 .2 0 1' } = {}) =>
    `<g transform="translate(${x} ${y})">${Array.from({ length: fondo }, (_, i) => fondo - i).map(i => `<path transform="matrix(${m} ${(i * .86).toFixed(2)} ${(-i * .5).toFixed(2)})" d="${d}" class="o-${canto}"/>`).join('')}<g transform="matrix(${m} 0 0)"><path d="${d}" class="o-${cara}"/>${dentro}</g></g>`;
  const caja = (w, h, r = 4) => `M${r} 0H${w - r}Q${w} 0 ${w} ${r}V${h - r}Q${w} ${h} ${w - r} ${h}H${r}Q0 ${h} 0 ${h - r}V${r}Q0 0 ${r} 0Z`;
  const suelo = (cx, cy, rx, ry) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" class="o-s"/>`;
  const casillas = (x0, y0, cols, filas, lado, paso, color) => Array.from({ length: cols * filas }, (_, i) => `<rect x="${x0 + (i % cols) * paso}" y="${y0 + Math.floor(i / cols) * paso}" width="${lado}" height="${lado}" rx="1.4" class="o-${color(i)}"/>`).join('');
  // Ficha de juego: cabeza y cuerpo, con el lado de la sombra más oscuro
  const persona = (x, y, e, c, s) => `<g transform="translate(${x} ${y}) scale(${e})"><path d="M-13 30C-13 14-8 8 0 8S13 14 13 30C13 36-13 36-13 30Z" class="o-${c}"/><path d="M0 8C8 8 13 14 13 30C13 33 6 34.6 2 34.5C7 26 6 14 0 8Z" class="o-${s}"/><circle cx="0" cy="0" r="9.4" class="o-${c}"/><path d="M2.6-9A9.4 9.4 0 0 1 2.6 9A13 13 0 0 0 2.6-9Z" class="o-${s}"/></g>`;
  const moneda = (y, x = 32) => `<path d="M${x - 17} ${y}v6a17 7.6 0 0 0 34 0v-6Z" class="o-c"/><ellipse cx="${x}" cy="${y}" rx="17" ry="7.6" class="o-b"/><ellipse cx="${x}" cy="${y}" rx="12.4" ry="5.2" class="o-a"/>`;
  const DIB = {
    calendario: () => suelo(35, 57, 24, 5) + pieza(caja(40, 38, 5), { x: 9, y: 12, dentro: `<path d="M5 0H35Q40 0 40 5V11H0V5Q0 0 5 0Z" class="o-c2"/>${casillas(6, 16, 4, 3, 5.6, 7.4, i => i === 6 ? 't' : i % 5 === 0 ? 'c2' : 'b')}<path d="M11-3.5V4M29-3.5V4" class="o-l"/>` }),
    mensajes: () => suelo(33, 57, 20, 4.4) + pieza('M8 0H36Q44 0 44 8V22Q44 30 36 30H19L10 39V30H8Q0 30 0 22V8Q0 0 8 0Z', { x: 7, y: 9, cara: 'c2', canto: 'd', dentro: '<path d="M10 11H34M10 19H25" class="o-lb"/>' }),
    profes: () => suelo(33, 55.5, 18, 4.6) + persona(32, 18, 1.12, 'c2', 'd') + '<circle cx="45.5" cy="45.5" r="8.6" class="o-a"/><path d="M41.6 45.7l2.8 2.8 5-5.6" class="o-v"/>',
    grupos: () => suelo(32, 56, 27, 4.8) + persona(17.5, 25, .84, 'b', 'b2') + persona(46.5, 25, .84, 'b', 'b2') + persona(32, 21, 1.02, 'c2', 'd'),
    informes: () => suelo(34, 58, 21, 4.4) + pieza(caja(34, 44, 4), { x: 12, y: 6, dentro: '<path d="M7 9H20M7 15H27" class="o-lg"/><rect x="7" y="29" width="5" height="8" rx="1.2" class="o-b"/><rect x="14.5" y="25" width="5" height="12" rx="1.2" class="o-b"/><rect x="22" y="20.500" width="5" height="16.500" rx="1.2" class="o-c2"/>' }),
    plan: () => suelo(34, 57, 25, 5) + pieza(caja(40, 10, 2.5), { x: 9, y: 40, fondo: 14, cara: 'c2', canto: 'd', dentro: '<path d="M6 5H15" class="o-lb"/>', m: '.95 .12 0 1' }) + pieza(caja(36, 10, 2.5), { x: 12, y: 28, fondo: 13, cara: 'a', canto: 'b', dentro: '<path d="M6 5H20" class="o-lg"/>', m: '.95 .12 0 1' }) + pieza(caja(38, 10, 2.5), { x: 9, y: 16, fondo: 14, cara: 'b', canto: 'b2', dentro: '<path d="M6 5H13" class="o-lb"/>', m: '.95 .12 0 1' }),
    pagos: () => suelo(34, 57, 23, 5) + [48, 41, 34, 27, 20].map(y => moneda(y - 1)).join('') + '<text x="32" y="22.600" text-anchor="middle" class="o-e" transform="translate(0 8.300) scale(1 .56)">€</text>',
    solicitudes: () => suelo(33, 57, 24, 4.8) + pieza(caja(46, 32, 4.5), { x: 6, y: 13, dentro: '<path d="M2 3.200L20.500 18Q23 20 25.500 18L44 3.200" class="o-lv"/>' }) + '<circle cx="52" cy="17" r="7" class="o-t"/><path d="M52 13.600v3.800M52 20.300v.1" class="o-lb"/>',
    cupones: () => suelo(33, 54, 24, 4.6) + pieza('M4 0H42Q46 0 46 4V9A5 5 0 0 0 46 19V24Q46 28 42 28H4Q0 28 0 24V19A5 5 0 0 0 0 9V4Q0 0 4 0Z', { x: 6, y: 14, cara: 'c2', canto: 'd', dentro: '<path d="M30 4V24" class="o-ld"/><path d="M9 14H22" class="o-lb"/>' }),
    camara: () => suelo(35, 57, 24, 5) + pieza('M4 6H12L15 1Q16 0 18 0H28Q30 0 31 1L34 6H42Q46 6 46 10V32Q46 36 42 36H4Q0 36 0 32V10Q0 6 4 6Z', { x: 6, y: 11, cara: 'c2', canto: 'd', dentro: '<circle cx="23" cy="20.5" r="11" class="o-a"/><circle cx="23" cy="20.5" r="6.6" class="o-d"/><circle cx="20.8" cy="18" r="1.9" class="o-a"/><circle cx="39.500" cy="12" r="2" class="o-b"/>' }),
    buscar: () => suelo(34, 57, 22, 4.6) + '<path d="M41 39L53 51" class="o-mango"/>' + pieza('M19 0A19 19 0 1 1 18.990 0Z', { x: 9, y: 7, fondo: 6, cara: 'c2', canto: 'd', dentro: '<circle cx="19" cy="19" r="12.800" class="o-a"/><path d="M12.500 17A7.500 7.500 0 0 1 19 11.500" class="o-lv"/>' })
  };
  DIB.persona = DIB.profes; DIB.informe = DIB.informes;
  return (n, cls = '') => DIB[n] ? `<svg class="obj ${cls}" viewBox="0 0 66 64" aria-hidden="true" focusable="false">${DIB[n]()}</svg>` : '';
})();
