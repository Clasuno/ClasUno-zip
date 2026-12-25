/* Datos de ejemplo para la maqueta. En la versión real salen de Supabase
   (vista public_teachers, tablas zones, subjects, levels…). */
// Las ventanas <dialog> no existen en los iPhone con iOS anterior al 15.4: lo mínimo para que se abran y se cierren igual
if (typeof HTMLDialogElement === 'undefined' && typeof HTMLElement !== 'undefined') {
  document.documentElement.classList.add('sin-dialog');
  const P = HTMLElement.prototype, abre = function () { this.setAttribute('open', ''); const f = this.querySelector('[autofocus],input,button'); if (f) f.focus({ preventScroll: true }); };
  P.showModal = P.show = abre;
  P.close = function () { if (!this.hasAttribute('open')) return; this.removeAttribute('open'); this.dispatchEvent(new Event('close')); };
  Object.defineProperty(P, 'open', { configurable: true, get() { return this.hasAttribute('open'); }, set(v) { this.toggleAttribute('open', !!v); } });
  document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; const d = [...document.querySelectorAll('dialog[open]')].pop(); if (d && d.dispatchEvent(new Event('cancel', { cancelable: true }))) d.close(); });
  document.addEventListener('submit', e => { if (e.target.getAttribute('method') === 'dialog') { e.preventDefault(); const d = e.target.closest('dialog'); if (d) d.close(); } });
}
window.D = (() => {
  const ASIG = [
    { id: 'mat', nombre: 'Matemáticas', c: '#C94A20' },
    { id: 'ing', nombre: 'Inglés', c: '#1E4C8A' },
    { id: 'fyq', nombre: 'Física y Química', c: '#7A4BC2' },
    { id: 'len', nombre: 'Lengua', c: '#94620F' },
    { id: 'pro', nombre: 'Programación', c: '#13857B' },
    { id: 'mus', nombre: 'Música', c: '#C2417A' },
    { id: 'bio', nombre: 'Biología', c: '#3F7D3A' },
    { id: 'his', nombre: 'Historia', c: '#7C5A3A' },
    { id: 'eco', nombre: 'Economía y contabilidad', c: '#4A5F6E' },
    { id: 'fra', nombre: 'Francés', c: '#2D6FB0' }
  ];
  const NIVELES = ['Primaria', 'ESO', 'Bachillerato', 'FP', 'Universidad', 'Adultos'];

  // Ciudades de España y sus zonas (barrios, distritos o municipios de al lado), con coordenadas aproximadas
  // del centro de cada una: sirven para el plano y para los kilómetros aproximados.
  // Primero se elige la ciudad y luego la zona (U.enlazarCiudad, en comun.js).
  // Las zonas de Madrid conservan sus identificadores de siempre (ya están guardados en cuentas y fichas).
  // En las demás ciudades el identificador es «ciudad-zona» (por ejemplo «valencia-ruzafa»), y en la base de datos
  // se guardan como «Zona, Ciudad» («Centro, Valencia»), porque hay muchas zonas que se llaman igual.
  // Ciudades pequeñas sin barrios en la lista: Centro, Norte, Sur, Este y Oeste (a ~1,3 km del centro).
  // Si se añade una zona aquí, también tiene que estar en la base de datos (public.zones): supabase/zonas-sql.ps1 saca el SQL.
  const G = (lat, lng) => [['Centro', lat, lng], ['Norte', lat + .012, lng], ['Sur', lat - .012, lng], ['Este', lat, lng + .016], ['Oeste', lat, lng - .016]];
  const CIUDADES_LISTA = [
    ['madrid', 'Madrid', 40.4168, -3.7038, [
      ['centro', 'Centro', 40.4168, -3.7038], ['chamberi', 'Chamberí', 40.4365, -3.7038], ['salamanca', 'Salamanca', 40.4292, -3.6797],
      ['chamartin', 'Chamartín', 40.4587, -3.6771], ['retiro', 'Retiro', 40.4097, -3.6768], ['moncloa', 'Moncloa-Aravaca', 40.4392, -3.7385],
      ['arganzuela', 'Arganzuela', 40.3986, -3.6977], ['carabanchel', 'Carabanchel', 40.3833, -3.7310], ['usera', 'Usera', 40.3836, -3.7067],
      ['vallecas', 'Vallecas', 40.3889, -3.6585], ['hortaleza', 'Hortaleza', 40.4722, -3.6417], ['alcobendas', 'Alcobendas', 40.5373, -3.6372],
      ['rozas', 'Las Rozas', 40.4929, -3.8737], ['pozuelo', 'Pozuelo', 40.4350, -3.8137], ['majadahonda', 'Majadahonda', 40.4731, -3.8722],
      ['boadilla', 'Boadilla', 40.4052, -3.8781], ['alcorcon', 'Alcorcón', 40.3457, -3.8243], ['leganes', 'Leganés', 40.3281, -3.7645],
      ['getafe', 'Getafe', 40.3057, -3.7329], ['alcala', 'Alcalá de Henares', 40.4818, -3.3644],
      ['tetuan', 'Tetuán', 40.4600, -3.6980], ['latina', 'Latina', 40.4030, -3.7450], ['ciudad-lineal', 'Ciudad Lineal', 40.4450, -3.6500],
      ['fuencarral', 'Fuencarral-El Pardo', 40.4980, -3.7100], ['moratalaz', 'Moratalaz', 40.4080, -3.6440], ['san-blas', 'San Blas-Canillejas', 40.4300, -3.6100],
      ['barajas', 'Barajas', 40.4730, -3.5800], ['villaverde', 'Villaverde', 40.3460, -3.7000], ['vicalvaro', 'Vicálvaro', 40.3990, -3.6080],
      ['mostoles', 'Móstoles', 40.3223, -3.8650], ['fuenlabrada', 'Fuenlabrada', 40.2842, -3.7942], ['torrejon', 'Torrejón de Ardoz', 40.4590, -3.4800],
      ['parla', 'Parla', 40.2360, -3.7670], ['coslada', 'Coslada', 40.4260, -3.5610], ['sanse', 'San Sebastián de los Reyes', 40.5560, -3.6250],
      ['rivas', 'Rivas-Vaciamadrid', 40.3580, -3.5250], ['tres-cantos', 'Tres Cantos', 40.6000, -3.7080], ['villalba', 'Collado Villalba', 40.6350, -4.0050],
      ['valdemoro', 'Valdemoro', 40.1900, -3.6740], ['torrelodones', 'Torrelodones', 40.5770, -3.9290], ['arganda', 'Arganda del Rey', 40.3010, -3.4380],
      ['pinto', 'Pinto', 40.2410, -3.6990], ['aranjuez', 'Aranjuez', 40.0330, -3.6030], ['colmenar', 'Colmenar Viejo', 40.6590, -3.7670],
      ['villaviciosa', 'Villaviciosa de Odón', 40.3560, -3.9000]]],
    ['barcelona', 'Barcelona', 41.3874, 2.1686, [
      ['Ciutat Vella', 41.3820, 2.1770], ['Eixample', 41.3910, 2.1630], ['Sants-Montjuïc', 41.3750, 2.1450], ['Les Corts', 41.3850, 2.1290],
      ['Sarrià-Sant Gervasi', 41.4010, 2.1300], ['Gràcia', 41.4030, 2.1560], ['Horta-Guinardó', 41.4180, 2.1680], ['Nou Barris', 41.4400, 2.1770],
      ['Sant Andreu', 41.4350, 2.1900], ['Sant Martí', 41.4100, 2.2000], ["L'Hospitalet", 41.3596, 2.0997], ['Badalona', 41.4500, 2.2474],
      ['Santa Coloma de Gramenet', 41.4515, 2.2081], ['Sant Cugat', 41.4720, 2.0860], ['Cornellà', 41.3550, 2.0700], ['Esplugues', 41.3770, 2.0880],
      ['El Prat', 41.3260, 2.0950], ['Castelldefels', 41.2800, 1.9770], ['Sabadell', 41.5463, 2.1086], ['Terrassa', 41.5632, 2.0089], ['Mataró', 41.5381, 2.4447]]],
    ['valencia', 'Valencia', 39.4699, -0.3763, [
      ['Ciutat Vella', 39.4750, -0.3760], ['Eixample (Ruzafa)', 39.4640, -0.3700], ['Extramurs', 39.4700, -0.3880], ['Campanar', 39.4840, -0.3980],
      ['La Saïdia', 39.4860, -0.3790], ['Pla del Real', 39.4800, -0.3620], ["L'Olivereta", 39.4700, -0.4000], ['Patraix', 39.4590, -0.3960],
      ['Jesús', 39.4530, -0.3850], ['Quatre Carreres', 39.4500, -0.3650], ['Poblats Marítims', 39.4650, -0.3300], ['Camins al Grau', 39.4650, -0.3500],
      ['Algirós', 39.4750, -0.3500], ['Benimaclet', 39.4860, -0.3590], ['Rascanya', 39.4960, -0.3710], ['Benicalap', 39.4970, -0.3960],
      ['Paterna', 39.5030, -0.4400], ['Torrent', 39.4370, -0.4650], ['Burjassot', 39.5090, -0.4130], ['Mislata', 39.4750, -0.4180]]],
    ['sevilla', 'Sevilla', 37.3891, -5.9845, [
      ['Casco Antiguo', 37.3910, -5.9930], ['Triana', 37.3830, -6.0050], ['Los Remedios', 37.3740, -6.0000], ['Nervión', 37.3830, -5.9700],
      ['Macarena', 37.4040, -5.9860], ['Bellavista-La Palmera', 37.3470, -5.9800], ['Sur', 37.3700, -5.9800], ['Este-Alcosa', 37.4060, -5.9200],
      ['Cerro-Amate', 37.3780, -5.9500], ['Norte', 37.4200, -5.9750], ['San Pablo-Santa Justa', 37.3940, -5.9600],
      ['Dos Hermanas', 37.2830, -5.9200], ['Mairena del Aljarafe', 37.3450, -6.0640], ['Tomares', 37.3730, -6.0450]]],
    ['zaragoza', 'Zaragoza', 41.6488, -0.8891, [
      ['Casco Histórico', 41.6560, -0.8790], ['Centro', 41.6480, -0.8820], ['Delicias', 41.6450, -0.9100], ['Universidad', 41.6400, -0.9000],
      ['San José', 41.6400, -0.8650], ['Las Fuentes', 41.6460, -0.8550], ['Actur', 41.6700, -0.8900], ['El Rabal', 41.6650, -0.8700],
      ['Torrero', 41.6250, -0.8800], ['Oliver-Valdefierro', 41.6400, -0.9300], ['Casablanca', 41.6250, -0.9050], ['Miralbueno', 41.6500, -0.9350]]],
    ['malaga', 'Málaga', 36.7213, -4.4214, [
      ['Centro', 36.7200, -4.4200], ['Este', 36.7230, -4.3900], ['Ciudad Jardín', 36.7400, -4.4300], ['Bailén-Miraflores', 36.7330, -4.4380],
      ['Palma-Palmilla', 36.7450, -4.4400], ['Cruz de Humilladero', 36.7150, -4.4450], ['Carretera de Cádiz', 36.7000, -4.4500], ['Churriana', 36.6680, -4.5050],
      ['Campanillas', 36.7270, -4.5300], ['Puerto de la Torre', 36.7400, -4.4800], ['Teatinos', 36.7200, -4.4750],
      ['Torremolinos', 36.6200, -4.5000], ['Benalmádena', 36.5990, -4.5160], ['Rincón de la Victoria', 36.7170, -4.2770]]],
    ['murcia', 'Murcia', 37.9922, -1.1307, [
      ['Centro', 37.9850, -1.1300], ['El Carmen', 37.9780, -1.1300], ['Santa María de Gracia', 37.9980, -1.1350], ['Vistalegre', 37.9950, -1.1180],
      ['Juan Carlos I', 38.0060, -1.1400], ['Espinardo', 38.0100, -1.1530], ['El Palmar', 37.9400, -1.1600], ['Molina de Segura', 38.0540, -1.2070]]],
    ['palma', 'Palma', 39.5696, 2.6502, [
      ['Centre', 39.5710, 2.6500], ['Santa Catalina', 39.5720, 2.6370], ['Son Armadans', 39.5700, 2.6250], ['Nord', 39.5900, 2.6550],
      ['Portixol', 39.5600, 2.6750], ['Son Ferriol', 39.5900, 2.7200], ['Platja de Palma', 39.5200, 2.7400], ['Marratxí', 39.6230, 2.7470]]],
    ['las-palmas', 'Las Palmas de Gran Canaria', 28.1235, -15.4363, [
      ['Vegueta-Triana', 28.1020, -15.4140], ['Ciudad Jardín', 28.1150, -15.4220], ['Isleta-Guanarteme', 28.1400, -15.4300],
      ['Ciudad Alta', 28.1050, -15.4370], ['Tamaraceite', 28.0900, -15.4600], ['Telde', 27.9950, -15.4170]]],
    ['bilbao', 'Bilbao', 43.2630, -2.9350, [
      ['Abando', 43.2630, -2.9350], ['Casco Viejo', 43.2590, -2.9230], ['Indautxu', 43.2610, -2.9440], ['Deusto', 43.2710, -2.9470],
      ['Uribarri', 43.2690, -2.9230], ['Begoña', 43.2620, -2.9100], ['Basurto-Zorroza', 43.2590, -2.9600], ['Rekalde', 43.2500, -2.9400],
      ['Ibaiondo', 43.2550, -2.9250], ['Otxarkoaga', 43.2650, -2.9000], ['Getxo', 43.3560, -3.0110], ['Barakaldo', 43.2960, -2.9890],
      ['Leioa', 43.3280, -2.9870], ['Basauri', 43.2370, -2.8850]]],
    ['alicante', 'Alicante', 38.3452, -0.4810, [
      ['Centro', 38.3450, -0.4840], ['Benalúa', 38.3410, -0.4950], ['Carolinas', 38.3550, -0.4800], ['San Blas', 38.3480, -0.5000],
      ['Florida-Babel', 38.3340, -0.5050], ['Albufereta', 38.3620, -0.4450], ['Playa de San Juan', 38.3700, -0.4100], ['San Vicente del Raspeig', 38.3960, -0.5260]]],
    ['elche', 'Elche', 38.2669, -0.6984, [['Centro', 38.2670, -0.6980], ['Altabix', 38.2710, -0.6880], ['Carrús', 38.2780, -0.7050], ['El Pla', 38.2600, -0.6880], ['Sur', 38.2550, -0.7000]]],
    ['cordoba', 'Córdoba', 37.8882, -4.7794, [
      ['Centro', 37.8850, -4.7790], ['Judería', 37.8790, -4.7800], ['Ciudad Jardín', 37.8840, -4.7950], ['El Brillante', 37.9030, -4.7850],
      ['Levante', 37.8920, -4.7650], ['Fuensanta', 37.8810, -4.7650], ['Poniente', 37.8800, -4.8050], ['Campo de la Verdad', 37.8710, -4.7800]]],
    ['valladolid', 'Valladolid', 41.6523, -4.7245, [
      ['Centro', 41.6520, -4.7250], ['Delicias', 41.6390, -4.7090], ['Parquesol', 41.6480, -4.7600], ['La Rondilla', 41.6640, -4.7200],
      ['Huerta del Rey', 41.6620, -4.7400], ['Pajarillos', 41.6470, -4.7050], ['Covaresa', 41.6100, -4.7350], ['Arroyo de la Encomienda', 41.6230, -4.7930]]],
    ['vigo', 'Vigo', 42.2406, -8.7207, [
      ['Centro', 42.2370, -8.7200], ['Casco Vello', 42.2390, -8.7270], ['Bouzas', 42.2400, -8.7500], ['Teis', 42.2550, -8.6950],
      ['Coia', 42.2250, -8.7400], ['Navia', 42.2200, -8.7600], ['Calvario', 42.2250, -8.7100]]],
    ['gijon', 'Gijón', 43.5322, -5.6611, [
      ['Centro', 43.5400, -5.6600], ['Cimadevilla', 43.5450, -5.6650], ['La Arena', 43.5370, -5.6500], ['El Llano', 43.5300, -5.6650],
      ['Pumarín', 43.5260, -5.6720], ['La Calzada', 43.5450, -5.6950], ['Somió', 43.5380, -5.6250]]],
    ['coruna', 'A Coruña', 43.3623, -8.4115, [
      ['Ensanche', 43.3660, -8.4060], ['Ciudad Vieja', 43.3700, -8.3960], ['Monte Alto', 43.3770, -8.4050], ['Riazor', 43.3640, -8.4170],
      ['Os Mallos', 43.3540, -8.4150], ['Matogrande', 43.3430, -8.4050], ['Elviña', 43.3360, -8.4130], ['Oleiros', 43.3330, -8.3150]]],
    ['granada', 'Granada', 37.1773, -3.5986, [
      ['Centro', 37.1760, -3.5990], ['Albaicín', 37.1810, -3.5930], ['Realejo', 37.1720, -3.5930], ['Zaidín', 37.1600, -3.5950],
      ['Ronda', 37.1730, -3.6100], ['Beiro', 37.1900, -3.6050], ['Chana', 37.1880, -3.6250], ['Norte', 37.2000, -3.6100], ['Armilla', 37.1440, -3.6250]]],
    ['vitoria', 'Vitoria-Gasteiz', 42.8467, -2.6716, [
      ['Centro', 42.8470, -2.6720], ['Casco Viejo', 42.8500, -2.6720], ['Lakua', 42.8650, -2.6850], ['Salburua', 42.8550, -2.6350],
      ['Zabalgana', 42.8450, -2.7100], ['Judimendi', 42.8460, -2.6600], ['Mendizorrotza', 42.8350, -2.6850]]],
    ['oviedo', 'Oviedo', 43.3614, -5.8494, [
      ['Centro', 43.3610, -5.8490], ['Casco Antiguo', 43.3620, -5.8430], ['La Florida', 43.3610, -5.8750], ['Ventanielles', 43.3700, -5.8300],
      ['Montecerrao', 43.3500, -5.8550], ['La Corredoria', 43.3820, -5.8250]]],
    ['santa-cruz', 'Santa Cruz de Tenerife', 28.4636, -16.2518, [
      ['Centro', 28.4680, -16.2500], ['El Toscal', 28.4720, -16.2470], ['La Salle', 28.4600, -16.2620], ['Ofra', 28.4570, -16.2800], ['La Laguna', 28.4874, -16.3159]]],
    ['pamplona', 'Pamplona', 42.8125, -1.6458, [
      ['Casco Antiguo', 42.8180, -1.6430], ['Ensanche', 42.8130, -1.6450], ['San Juan', 42.8130, -1.6600], ['Iturrama', 42.8050, -1.6550],
      ['Milagrosa', 42.8030, -1.6400], ['Rochapea', 42.8270, -1.6500], ['Txantrea', 42.8260, -1.6300], ['Mendillorri', 42.8130, -1.6100], ['Barañáin', 42.8060, -1.6780]]],
    ['almeria', 'Almería', 36.8340, -2.4637, [
      ['Centro', 36.8400, -2.4650], ['Zapillo', 36.8300, -2.4450], ['Vega de Acá', 36.8350, -2.4400], ['Los Ángeles', 36.8500, -2.4500], ['Nueva Andalucía', 36.8420, -2.4300]]],
    ['san-sebastian', 'San Sebastián', 43.3183, -1.9812, [
      ['Centro', 43.3180, -1.9840], ['Parte Vieja', 43.3230, -1.9850], ['Gros', 43.3230, -1.9730], ['Amara', 43.3080, -1.9780],
      ['Antiguo', 43.3110, -2.0050], ['Egia', 43.3170, -1.9700], ['Altza', 43.3170, -1.9300], ['Ibaeta', 43.3030, -2.0130]]],
    ['santander', 'Santander', 43.4623, -3.8099, [
      ['Centro', 43.4620, -3.8090], ['El Sardinero', 43.4740, -3.7900], ['Cuatro Caminos', 43.4560, -3.8250], ['Castilla-Hermida', 43.4530, -3.8150],
      ['General Dávila', 43.4650, -3.8250], ['Monte', 43.4800, -3.8150], ['Peñacastillo', 43.4500, -3.8500]]],
    ['burgos', 'Burgos', 42.3439, -3.6969, [
      ['Centro', 42.3410, -3.7000], ['Gamonal', 42.3510, -3.6700], ['San Pedro y San Felices', 42.3440, -3.7150], ['Fuentecillas', 42.3440, -3.7250],
      ['G-3', 42.3580, -3.6830], ['Villímar', 42.3600, -3.6650], ['San Agustín', 42.3350, -3.6950]]],
    ['salamanca', 'Salamanca', 40.9701, -5.6635, [
      ['Centro', 40.9650, -5.6640], ['Garrido', 40.9750, -5.6500], ['El Rollo', 40.9560, -5.6670], ['Pizarrales', 40.9700, -5.6800],
      ['San José', 40.9800, -5.6750], ['Prosperidad', 40.9750, -5.6620], ['Santa Marta de Tormes', 40.9520, -5.6280]]],
    ['logrono', 'Logroño', 42.4627, -2.4450, [
      ['Centro', 42.4650, -2.4450], ['Casco Antiguo', 42.4680, -2.4450], ['Yagüe', 42.4580, -2.4650], ['Cascajos', 42.4520, -2.4500],
      ['Lobete', 42.4550, -2.4300], ['Valdegastea', 42.4720, -2.4750]]],
    ['cadiz', 'Cádiz', 36.5271, -6.2886, [
      ['Casco Antiguo', 36.5310, -6.2960], ['Extramuros', 36.5150, -6.2780], ['San Fernando', 36.4660, -6.1980],
      ['El Puerto de Santa María', 36.5940, -6.2330], ['Chiclana', 36.4190, -6.1490]]],
    ['jerez', 'Jerez de la Frontera', 36.6866, -6.1361, G(36.6866, -6.1361)],
    ['huelva', 'Huelva', 37.2614, -6.9447, [
      ['Centro', 37.2580, -6.9500], ['Pescadería', 37.2550, -6.9550], ['Isla Chica', 37.2650, -6.9400], ['Los Rosales', 37.2700, -6.9300],
      ['El Molino de la Vega', 37.2730, -6.9350], ['La Orden', 37.2770, -6.9300]]],
    ['jaen', 'Jaén', 37.7796, -3.7849, G(37.7796, -3.7849)],
    ['leon', 'León', 42.5987, -5.5671, [
      ['Centro', 42.5990, -5.5700], ['Casco Antiguo', 42.6000, -5.5680], ['Eras de Renueva', 42.6100, -5.5800], ['El Ejido', 42.6020, -5.5550],
      ['La Chantría', 42.6070, -5.5630], ['San Andrés del Rabanedo', 42.6100, -5.6100], ['Trobajo del Camino', 42.5950, -5.6000]]],
    ['badajoz', 'Badajoz', 38.8794, -6.9707, [['Centro', 38.8790, -6.9710], ['Valdepasillas', 38.8650, -6.9750], ['San Roque', 38.8760, -6.9500], ['Margen derecha', 38.8930, -6.9800]]],
    ['caceres', 'Cáceres', 39.4753, -6.3724, [['Centro', 39.4740, -6.3710], ['Cánovas', 39.4700, -6.3770], ['Nuevo Cáceres', 39.4610, -6.3750], ['R-66', 39.4800, -6.3900], ['Mejostilla', 39.4870, -6.3720]]],
    ['toledo', 'Toledo', 39.8628, -4.0273, [['Casco Histórico', 39.8580, -4.0240], ['Santa Teresa', 39.8670, -4.0300], ['Palomarejos', 39.8650, -4.0400], ['Buenavista', 39.8730, -4.0400], ['Santa María de Benquerencia', 39.8640, -3.9750]]],
    ['castellon', 'Castellón de la Plana', 39.9864, -0.0513, [['Centro', 39.9860, -0.0510], ['Norte', 39.9980, -0.0450], ['Sur', 39.9750, -0.0450], ['Oeste', 39.9850, -0.0650], ['El Grao', 39.9720, 0.0130]]],
    ['tarragona', 'Tarragona', 41.1189, 1.2445, [
      ['Part Alta', 41.1180, 1.2580], ['Eixample', 41.1150, 1.2500], ['El Serrallo', 41.1080, 1.2390], ['Sant Pere i Sant Pau', 41.1330, 1.2550],
      ['Bonavista', 41.1300, 1.2050], ['Reus', 41.1561, 1.1069], ['Salou', 41.0760, 1.1400]]],
    ['lleida', 'Lleida', 41.6176, 0.6200, [['Centre Històric', 41.6170, 0.6260], ['Cappont', 41.6080, 0.6230], ['Pardinyes', 41.6250, 0.6350], ['Balàfia', 41.6280, 0.6150], ['Universitat', 41.6180, 0.6150]]],
    ['girona', 'Girona', 41.9794, 2.8214, [['Barri Vell', 41.9870, 2.8250], ['Eixample', 41.9790, 2.8170], ['Sant Narcís', 41.9740, 2.8130], ['Santa Eugènia', 41.9800, 2.8000], ['Montilivi', 41.9700, 2.8250], ['Pont Major', 42.0000, 2.8300]]],
    ['albacete', 'Albacete', 38.9943, -1.8585, G(38.9943, -1.8585)],
    ['ciudad-real', 'Ciudad Real', 38.9848, -3.9274, G(38.9848, -3.9274)],
    ['guadalajara', 'Guadalajara', 40.6326, -3.1666, G(40.6326, -3.1666)],
    ['cuenca', 'Cuenca', 40.0704, -2.1374, G(40.0704, -2.1374)],
    ['segovia', 'Segovia', 40.9429, -4.1088, G(40.9429, -4.1088)],
    ['avila', 'Ávila', 40.6566, -4.6818, G(40.6566, -4.6818)],
    ['soria', 'Soria', 41.7636, -2.4649, G(41.7636, -2.4649)],
    ['zamora', 'Zamora', 41.5035, -5.7446, G(41.5035, -5.7446)],
    ['palencia', 'Palencia', 42.0095, -4.5288, G(42.0095, -4.5288)],
    ['lugo', 'Lugo', 43.0097, -7.5568, G(43.0097, -7.5568)],
    ['ourense', 'Ourense', 42.3358, -7.8639, G(42.3358, -7.8639)],
    ['pontevedra', 'Pontevedra', 42.4310, -8.6444, G(42.4310, -8.6444)],
    ['santiago', 'Santiago de Compostela', 42.8782, -8.5448, [['Casco Histórico', 42.8800, -8.5440], ['Ensanche', 42.8730, -8.5500], ['Conxo', 42.8650, -8.5600], ['Vite', 42.8850, -8.5300], ['Sar', 42.8720, -8.5370]]],
    ['huesca', 'Huesca', 42.1401, -0.4089, G(42.1401, -0.4089)],
    ['teruel', 'Teruel', 40.3456, -1.1065, G(40.3456, -1.1065)],
    ['cartagena', 'Cartagena', 37.6057, -0.9866, [['Centro', 37.6010, -0.9840], ['Ensanche', 37.6090, -0.9770], ['Barrio Peral', 37.6170, -0.9930], ['Los Dolores', 37.6250, -0.9750]]],
    ['marbella', 'Marbella', 36.5101, -4.8825, [['Centro', 36.5100, -4.8850], ['Nueva Andalucía', 36.4950, -4.9550], ['San Pedro Alcántara', 36.4880, -4.9910], ['Las Chapas', 36.5000, -4.7950]]],
    ['algeciras', 'Algeciras', 36.1408, -5.4562, G(36.1408, -5.4562).filter(z => z[0] !== 'Este')], // al este está la bahía
    ['ceuta', 'Ceuta', 35.8894, -5.3213, [['Centro', 35.8890, -5.3160], ['Hadú', 35.8850, -5.3300], ['Príncipe', 35.8800, -5.3450]]],
    ['melilla', 'Melilla', 35.2923, -2.9381, [['Centro', 35.2930, -2.9390], ['Real', 35.2820, -2.9450], ['Cabrerizas', 35.2970, -2.9550]]]
  ];
  const sinTildes = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const CIUDADES = CIUDADES_LISTA.map(([id, nombre, lat, lng]) => ({ id, nombre, lat, lng }));
  const ZONAS = CIUDADES_LISTA.flatMap(([cid, cnom, , , zs]) => zs.map(z => {
    const [id, nombre, lat, lng] = z.length === 4 ? z : [cid + '-' + sinTildes(z[0]), ...z];
    // bd: cómo se guarda en la base de datos (supa.js). Madrid, como siempre; las demás, con su ciudad.
    return { id, nombre, lat, lng, ciudad: cid, bd: cid === 'madrid' ? nombre : nombre + ', ' + cnom };
  }));
  const PORID = new Map(ZONAS.map(z => [z.id, z]));
  const zona = id => PORID.get(id);
  const ciudad = id => CIUDADES.find(c => c.id === id);
  const ciudadDe = id => { const z = zona(id); return z ? ciudad(z.ciudad) : null; };
  const zonasDe = cid => ZONAS.filter(z => z.ciudad === cid);
  // «Chamberí» si es de la ciudad que ya se sabe; si no, «Centro, Valencia»
  const lugar = (id, ciudadRef) => { const z = zona(id); if (!z) return ''; const c = ciudad(z.ciudad); return z.ciudad === ciudadRef || z.nombre === c.nombre ? z.nombre : z.nombre + ', ' + c.nombre; };
  // La zona más cercana a un punto (para «Usar mi ubicación»)
  const zonaCercana = (lat, lng) => ZONAS.reduce((m, z) => { const d = kmEntre({ lat, lng }, z); return d < m.d ? { z, d } : m; }, { z: null, d: Infinity }).z;
  // Distancia en línea recta, en km. Vale con identificadores de zona o con puntos { lat, lng } (la ubicación de la familia).
  const punto = x => typeof x === 'string' ? zona(x) : x && typeof x.lat === 'number' ? x : null;
  function kmEntre(a, b) {
    const A = punto(a), B = punto(b); if (!A || !B) return 99;
    const r = Math.PI / 180, dLat = (B.lat - A.lat) * r, dLng = (B.lng - A.lng) * r;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(A.lat * r) * Math.cos(B.lat * r) * Math.sin(dLng / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(h));
  }
  const distancia = (a, b) => kmEntre(a, b) / 0.075; // misma escala que antes (120 ≈ 9 km)
  // «0,8», «2,4», «12», «350»: con decimal solo cerca
  const km = (a, b) => { const k = kmEntre(a, b); return k < 10 ? k.toFixed(1).replace('.', ',') : String(Math.round(k)); };

  const P = (id, nombre, estudios, asig, niveles, modo, zonaId, precio, nota, clases, extra = {}) =>
    ({ id, nombre, estudios, asig, niveles, modo, zona: zonaId, precio, nota, clases, verificado: true, certificado: true,
       grupos: false, responde: '1 h', idiomas: ['Español'], ...extra });

  const PROFES = [
    P('laura', 'Laura Martín', 'Grado en Matemáticas · UAM', ['mat', 'fyq'], ['ESO', 'Bachillerato'], 'ambas', 'chamberi', 18, 4.9, 240,
      { grupos: true, corta: 'Matemáticas y física con ejercicios graduados y seguimiento tema a tema.',
        bio: 'Graduada en Matemáticas, llevo seis años dando refuerzo de ESO y Bachillerato. Empiezo cada tema desde lo básico, resolvemos ejercicios juntos y dejo tareas cortas para el día siguiente. También preparo la PAU (antes EBAU) con exámenes de años anteriores.',
        resenas: [['Marta G.', 5, 'Mi hijo ha pasado de suspender a sacar notable en un trimestre.'], ['Javier P.', 5, 'Puntual, clara y muy paciente.'], ['Lucía R.', 4, 'Muy buena, echo en falta más horas por la tarde.']] }),
    P('daniel', 'Daniel Ortiz', 'Filología Inglesa · C2 Cambridge', ['ing', 'len'], ['Primaria', 'ESO', 'Bachillerato', 'Adultos'], 'online', null, 15, 4.8, 180,
      { primera: 'gratis', idiomas: ['Español', 'Inglés'], corta: 'Inglés con conversación desde el primer día y preparación de B1, B2 y C1.',
        bio: 'Graduado en Filología Inglesa con C2 de Cambridge. Mezclo gramática y conversación desde la primera clase y preparo exámenes oficiales. En lengua trabajo comentario de texto y expresión escrita.',
        resenas: [['Carmen S.', 5, 'Mi hija aprobó el B2 a la primera.'], ['Andrés M.', 5, 'Muy flexible con los horarios.']] }),
    P('sara', 'Sara Iglesias', 'Ingeniería Informática · UPM', ['pro', 'mat'], ['FP', 'Universidad'], 'online', null, 25, 4.9, 120,
      { primera: 'descuento', primeraPct: 25, corta: 'Programación con proyectos reales para FP y universidad.',
        bio: 'Ingeniera informática y desarrolladora web. Enseño con proyectos de verdad, de las bases a una aplicación completa, y reviso tu código entre clases por mensaje.',
        resenas: [['Pablo D.', 5, 'Me ayudó a sacar Programación del ciclo.'], ['Irene L.', 5, 'Clases prácticas y con ejemplos reales.']] }),
    P('marcos', 'Marcos Vidal', 'Grado en Biología · UCM', ['bio', 'fyq'], ['ESO', 'Bachillerato', 'Universidad'], 'presencial', 'carabanchel', 20, 4.7, 95,
      { grupos: true, corta: 'Biología y química con esquemas y exámenes de otros años.',
        bio: 'Graduado en Biología por la Complutense. Preparo esquemas de cada tema y repasamos exámenes anteriores. Clases en persona, también en grupos de hasta tres alumnos del barrio.',
        resenas: [['Rosa T.', 5, 'Mi hijo por fin entiende la genética.'], ['Damián C.', 4, 'Las clases en grupo funcionan muy bien.']] }),
    P('elena', 'Elena Cano', 'Conservatorio · Piano y lenguaje musical', ['mus'], ['Primaria', 'ESO', 'Adultos'], 'ambas', 'rozas', 22, 5.0, 310,
      { corta: 'Piano y lenguaje musical adaptados a cada edad.',
        bio: 'Formada en el conservatorio. Adapto cada clase a la edad: juegos para los pequeños y repertorio a elegir para adolescentes. Preparo pruebas de acceso al conservatorio.',
        resenas: [['Sonia V.', 5, 'Mi hija de siete años está encantada.'], ['Raúl E.', 5, 'Mi hijo superó la prueba de acceso.']] }),
    P('pablo', 'Pablo Ruiz', 'Grado en Historia · UAH', ['his', 'len'], ['ESO', 'Bachillerato'], 'ambas', 'alcala', 14, 4.6, 70,
      { grupos: true, corta: 'Historia y lengua con líneas del tiempo y técnicas de estudio.',
        bio: 'Graduado en Historia por la Universidad de Alcalá. Ordeno la materia con líneas del tiempo y resúmenes y enseño técnicas de estudio. En lengua, comentario y ortografía.',
        resenas: [['Elena F.', 5, 'Con sus resúmenes mi hijo estudia mucho mejor.'], ['Hugo B.', 4, 'Explica claro y es muy puntual.']] }),
    P('nuria', 'Nuria Sanz', 'Máster en Profesorado · Matemáticas', ['mat'], ['Primaria', 'ESO'], 'presencial', 'salamanca', 19, 4.8, 150,
      { grupos: true, corta: 'Matemáticas de primaria y ESO sin miedo, paso a paso.',
        bio: 'Profesora de matemáticas con el máster de profesorado. Me especializo en alumnos que han cogido manía a la asignatura: empezamos por lo que sí saben.',
        resenas: [['Óscar L.', 5, 'Mi hija ya no llora con los deberes.'], ['Beatriz M.', 5, 'Muy cercana y con método.']] }),
    P('ivan', 'Iván Rojas', 'Grado en Física · UCM', ['fyq', 'mat'], ['Bachillerato', 'Universidad'], 'ambas', 'moncloa', 24, 4.9, 205,
      { corta: 'Física de bachillerato y primeros cursos de carrera.',
        bio: 'Físico de la Complutense. Preparo la PAU de física y asignaturas de primero de ingeniería. Mucho problema resuelto y explicado en pizarra.',
        resenas: [['Clara N.', 5, 'Saqué un 9 en física de la PAU.'], ['Tomás R.', 5, 'Explica lo que en clase no se entiende.']] }),
    P('ana', 'Ana Lorenzo', 'Traducción e Interpretación · francés C1', ['fra', 'ing'], ['ESO', 'Bachillerato', 'Adultos'], 'ambas', 'chamartin', 17, 4.7, 88,
      { idiomas: ['Español', 'Francés', 'Inglés'], corta: 'Francés e inglés con conversación y exámenes DELF.',
        bio: 'Traductora con francés C1. Preparo DELF A2–B2 y refuerzo de francés de ESO. Las clases son en francés desde el primer día, a tu ritmo.',
        resenas: [['Lola P.', 5, 'Aprobé el DELF B1.'], ['Iker S.', 4, 'Muy dinámica.']] }),
    P('jorge', 'Jorge Martín', 'Técnico Superior en Administración y Finanzas', ['eco'], ['FP', 'Bachillerato'], 'ambas', 'getafe', 16, 4.8, 64,
      { primera: 'normal', grupos: true, corta: 'Contabilidad, economía y módulos de FP de administración.',
        bio: 'Trabajo en una asesoría y doy clase de contabilidad, gestión financiera y economía de la empresa. Ideal para módulos de grado medio y superior de administración.',
        resenas: [['Sofía T.', 5, 'Por fin entiendo el plan contable.'], ['Rubén A.', 5, 'Muy práctico, con casos reales.']] }),
    P('carmen', 'Carmen Gil', 'Grado en Filología Hispánica · UCM', ['len', 'his'], ['ESO', 'Bachillerato'], 'presencial', 'retiro', 18, 4.9, 175,
      { grupos: true, corta: 'Lengua y literatura: comentario de texto y redacción.',
        bio: 'Filóloga. Comentario de texto, sintaxis y literatura para la PAU. Trabajamos con textos reales y corrijo redacciones entre clases.',
        resenas: [['Paula R.', 5, 'Mi nota de lengua subió dos puntos.'], ['Diego V.', 5, 'La sintaxis ya no es un problema.']] }),
    P('hugo', 'Hugo Navarro', 'Estudiante de 4º de Matemáticas · UC3M', ['mat', 'pro'], ['Primaria', 'ESO'], 'presencial', 'leganes', 12, 4.6, 40,
      { primera: 'descuento', primeraPct: 50, grupos: true, corta: 'Refuerzo de matemáticas y primeros pasos en programación.',
        bio: 'Estudio el último curso de Matemáticas. Doy refuerzo de primaria y ESO y talleres de programación con Scratch y Python para chavales.',
        resenas: [['Eva M.', 5, 'Mi hijo está encantado con Scratch.']] }),
    P('lucia', 'Lucía Prieto', 'Grado en Biotecnología · UAM', ['bio', 'fyq', 'mat'], ['ESO', 'Bachillerato'], 'ambas', 'alcobendas', 19, 4.8, 132,
      { corta: 'Ciencias de ESO y bachillerato con mapas mentales.',
        bio: 'Biotecnóloga. Doy biología, química y matemáticas con mapas mentales y muchos ejemplos de laboratorio.',
        resenas: [['Alba C.', 5, 'Explica la química como nadie.'], ['Marco D.', 5, 'Muy organizada.']] }),
    P('sergio', 'Sergio Blanco', 'Grado en Música · Guitarra', ['mus'], ['Primaria', 'ESO', 'Adultos'], 'presencial', 'vallecas', 15, 4.7, 98,
      { grupos: true, corta: 'Guitarra y lenguaje musical para todas las edades.',
        bio: 'Guitarrista titulado. Clases de guitarra española y eléctrica, lenguaje musical y grupos pequeños para tocar juntos.',
        resenas: [['Nerea G.', 5, 'En tres meses toco mis canciones favoritas.']] }),
    P('marta', 'Marta Ibáñez', 'Grado en Economía · Carlos III', ['eco', 'mat'], ['Bachillerato', 'Universidad'], 'online', null, 20, 4.8, 110,
      { corta: 'Economía, estadística y matemáticas aplicadas.',
        bio: 'Economista. Doy economía de bachillerato, estadística y matemáticas aplicadas a las ciencias sociales.',
        resenas: [['Jaime O.', 5, 'Aprobé estadística gracias a ella.']] }),
    P('alberto', 'Alberto Peña', 'Grado en Ingeniería de Telecomunicación', ['pro', 'fyq'], ['Bachillerato', 'FP', 'Universidad'], 'ambas', 'pozuelo', 23, 4.9, 140,
      { corta: 'Programación, electrónica y física para técnicos.',
        bio: 'Ingeniero de telecomunicación. Programación (Python, Java, C), electrónica y física para FP y universidad.',
        resenas: [['Lara B.', 5, 'Me salvó Sistemas en el ciclo.']] }),
    P('irene', 'Irene Castro', 'Grado en Educación Primaria · mención inglés', ['ing', 'mat', 'len'], ['Primaria'], 'presencial', 'majadahonda', 15, 4.9, 220,
      { grupos: true, corta: 'Deberes, técnicas de estudio e inglés para primaria.',
        bio: 'Maestra de primaria con mención en inglés. Ayudo con deberes, lectura, cálculo e inglés, y enseño a organizarse.',
        resenas: [['Gema F.', 5, 'Mi hijo ahora se organiza solo.'], ['Luis K.', 5, 'Una maestra de las de antes.']] }),
    P('raul', 'Raúl Herrero', 'Grado en Historia del Arte · UCM', ['his'], ['Bachillerato'], 'ambas', 'arganzuela', 17, 4.6, 52,
      { corta: 'Historia e historia del arte para la PAU.',
        bio: 'Historiador del arte. Preparo historia de España e historia del arte de la PAU con láminas y fichas.',
        resenas: [['Elsa P.', 5, 'Me sé todas las láminas.']] }),
    P('beatriz', 'Beatriz Molina', 'Grado en Química · UAH', ['fyq', 'mat'], ['ESO', 'Bachillerato'], 'presencial', 'usera', 16, 4.7, 77,
      { grupos: true, corta: 'Química y matemáticas con problemas tipo examen.',
        bio: 'Química de formación. Formulación, estequiometría y matemáticas de ESO con muchos problemas tipo examen.',
        resenas: [['Iván T.', 4, 'La formulación ya no me asusta.']] }),
    P('tomas', 'Tomás Reyes', 'Grado en Estudios Ingleses · CAE C1', ['ing'], ['ESO', 'Bachillerato'], 'presencial', 'centro', 18, 4.8, 160,
      { grupos: true, idiomas: ['Español', 'Inglés'], corta: 'Inglés de instituto y Cambridge B2 First.',
        bio: 'Profesor de inglés. Refuerzo de instituto y preparación del B2 First con exámenes reales y speaking cada semana.',
        resenas: [['Noa R.', 5, 'Saqué el First con A.']] }),
    P('celia', 'Celia Vega', 'Grado en Pedagogía · UCM', ['len', 'mat'], ['Primaria', 'ESO'], 'presencial', 'hortaleza', 16, 4.9, 190,
      { grupos: true, corta: 'Técnicas de estudio y refuerzo para alumnos con dificultades.',
        bio: 'Pedagoga. Trabajo con chavales con TDAH y dislexia: rutinas, técnicas de estudio y refuerzo de lengua y matemáticas.',
        resenas: [['Rocío A.', 5, 'Ha cambiado la forma de estudiar de mi hijo.']] }),
    P('dario', 'Darío Fuentes', 'Grado en Ingeniería Informática · URJC', ['pro'], ['FP', 'Universidad', 'Adultos'], 'presencial', 'alcorcon', 21, 4.7, 58,
      { corta: 'Programación web y bases de datos para DAM y DAW.',
        bio: 'Desarrollador. Preparo módulos de DAM y DAW: programación, bases de datos y lenguajes de marcas.',
        resenas: [['Kevin L.', 5, 'Aprobé Bases de Datos a la primera.']] }),
    P('paula', 'Paula Romero', 'Grado en Matemáticas · UCM', ['mat'], ['Bachillerato', 'Universidad'], 'presencial', 'boadilla', 22, 4.8, 101,
      { corta: 'Matemáticas II, cálculo y álgebra.',
        bio: 'Matemática. Matemáticas II de la PAU, cálculo y álgebra de primero de carrera.',
        resenas: [['Adrián V.', 5, 'Me explicó integrales en dos clases.']] })
  ];

  // Disponibilidad determinista (L–S, 16 h–21 h) a partir del id
  const DIAS = ['L', 'M', 'X', 'J', 'V', 'S'];
  const HORAS = [16, 17, 18, 19, 20];
  const semilla = s => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  PROFES.forEach(p => {
    let s = semilla(p.id);
    p.libre = [];
    DIAS.forEach(d => HORAS.forEach(h => { s = (s * 1103515245 + 12345) >>> 0; if (s % 100 < 38) p.libre.push(d + h); }));
    p.resenas = (p.resenas || []).map(([autor, estrellas, texto]) => ({ autor, estrellas, texto }));
    // Maqueta: unas reseñas por cada seis clases (solo se enseñan las últimas)
    p.nResenas = p.nota ? Math.max(p.resenas.length, Math.round(p.clases / 6)) : 0;
    p.precioGrupo = Math.round(p.precio * 0.6);
  });
  // Maqueta: mejora en los exámenes de sus alumnos y un profe con el horario completo
  Object.assign(PROFES.find(p => p.id === 'laura') || {}, { mejora: { media: 1.6, alumnos: 9 } });
  Object.assign(PROFES.find(p => p.id === 'daniel') || {}, { mejora: { media: 1.1, alumnos: 4 } });
  Object.assign(PROFES.find(p => p.id === 'marcos') || {}, { completo: true });
  // Profes sin ficha publicada (en pausa o en revisión) con los que ya tienes clases, grupo o chat: no salen en el buscador ni en
  // PROFES, pero tus clases con ellos siguen saliendo. «sinFicha» marca que no se puede ver su ficha ni reservar.
  const sueltos = new Map();
  const sinFicha = (id, datos = {}) => {
    if (!id || PROFES.some(p => p.id === id)) return;
    const n = datos.nombre || 'Tu profe', asig = (datos.asig || []).filter(Boolean);
    sueltos.set(id, { id, real: true, sinFicha: true, nombre: n, avatar: datos.avatar || null, estudios: '', asig: asig.length ? asig : ['mat'], niveles: [], modo: 'ambas', zona: null, precio: 0, precioGrupo: 0,
      nota: 0, nResenas: 0, reparto: null, clases: 0, responde: null, mejora: null, idiomas: [], corta: '', bio: '', resenas: [], libre: [], experiencia: null, primera: 'prueba', primeraPct: 0 });
  };
  const profe = id => PROFES.find(p => p.id === id) || sueltos.get(id);

  // Ranking del barrio: los 3 profes mejor valorados de cada barrio en los últimos 30 días (p.ranking = { puesto, nota, n }).
  // Con datos de verdad lo pone supa.js desde ranking_barrios() (supabase/13-ranking-pizarras.sql); aquí, el de ejemplo.
  const porZona = {};
  PROFES.filter(p => p.zona && p.nota >= 4.5).forEach(p => (porZona[p.zona] = porZona[p.zona] || []).push(p));
  Object.values(porZona).forEach(l => l.sort((a, b) => b.nota - a.nota || b.clases - a.clases).slice(0, 3)
    .forEach((p, i) => { p.ranking = { puesto: i + 1, nota: p.nota, n: Math.max(3, Math.round(p.clases / 25)) }; }));
  const ranking = zonaId => PROFES.filter(p => p.ranking && p.zona === zonaId).sort((a, b) => a.ranking.puesto - b.ranking.puesto);
  const mesRanking = () => new Date().toLocaleDateString('es-ES', { month: 'long' });

  const GRUPOS = [
    { id: 'g1', profe: 'laura', asig: 'mat', curso: '4º ESO', zona: 'chamberi', dia: 'Martes', hora: '18:00', plazas: 3, ocupadas: 2 },
    { id: 'g2', profe: 'marcos', asig: 'bio', curso: '2º Bachillerato', zona: 'carabanchel', dia: 'Jueves', hora: '17:00', plazas: 3, ocupadas: 1 },
    { id: 'g3', profe: 'carmen', asig: 'len', curso: '2º Bachillerato', zona: 'retiro', dia: 'Lunes', hora: '19:00', plazas: 4, ocupadas: 3 },
    { id: 'g4', profe: 'nuria', asig: 'mat', curso: '1º ESO', zona: 'salamanca', dia: 'Miércoles', hora: '17:00', plazas: 3, ocupadas: 1 },
    { id: 'g5', profe: 'tomas', asig: 'ing', curso: '3º ESO', zona: 'centro', dia: 'Viernes', hora: '16:00', plazas: 4, ocupadas: 2 },
    { id: 'g6', profe: 'jorge', asig: 'eco', curso: 'FP Grado superior', zona: 'getafe', dia: 'Martes', hora: '19:00', plazas: 4, ocupadas: 2 },
    { id: 'g7', profe: 'irene', asig: 'ing', curso: '5º Primaria', zona: 'majadahonda', dia: 'Jueves', hora: '16:00', plazas: 3, ocupadas: 2 },
    { id: 'g8', profe: 'beatriz', asig: 'fyq', curso: '3º ESO', zona: 'usera', dia: 'Lunes', hora: '18:00', plazas: 3, ocupadas: 1 },
    { id: 'g9', profe: 'celia', asig: 'len', curso: '6º Primaria', zona: 'hortaleza', dia: 'Miércoles', hora: '17:00', plazas: 3, ocupadas: 2 },
    { id: 'g10', profe: 'sergio', asig: 'mus', curso: 'Iniciación', zona: 'vallecas', dia: 'Sábado', hora: '11:00', plazas: 4, ocupadas: 1 },
    { id: 'g11', profe: 'pablo', asig: 'his', curso: '2º Bachillerato', zona: 'alcala', dia: 'Jueves', hora: '19:00', plazas: 4, ocupadas: 3 },
    { id: 'g12', profe: 'hugo', asig: 'pro', curso: 'Scratch · 10–12 años', zona: 'leganes', dia: 'Sábado', hora: '10:00', plazas: 4, ocupadas: 2 }
  ];

  // Modelo de negocio: la comisión baja cuanto más tiempo siguen juntos profe y familia
  const TRAMOS = [{ hasta: 5, pct: 15 }, { hasta: 20, pct: 10 }, { hasta: Infinity, pct: 5 }];
  const comision = n => TRAMOS.find(t => n <= t.hasta).pct;
  // Cupón para la familia que invita a otra, cuando la invitada hace su primera clase (lo da la base de datos: supabase/12-invitaciones-cupones.sql)
  const CUPON_INVITAR = 5;
  // Precio por alumno en grupo: el profe cobra más por hora y cada familia paga menos
  const precioGrupo = (base, alumnos) => alumnos <= 1 ? base : Math.round(base * (alumnos === 2 ? 70 : alumnos === 3 ? 58 : 50)) / 100; // con céntimos, igual que lo guarda la base de datos

  const TITULACIONES = [
    'Grado en Matemáticas', 'Grado en Física', 'Grado en Química', 'Grado en Biología', 'Grado en Biotecnología', 'Grado en Bioquímica',
    'Grado en Ingeniería Informática', 'Grado en Ingeniería de Telecomunicación', 'Grado en Ingeniería Industrial', 'Grado en Arquitectura',
    'Grado en Economía', 'Grado en ADE', 'Grado en Derecho', 'Grado en Psicología', 'Grado en Pedagogía', 'Grado en Educación Primaria',
    'Grado en Educación Infantil', 'Grado en Filología Hispánica', 'Grado en Estudios Ingleses', 'Grado en Filología Inglesa',
    'Grado en Traducción e Interpretación', 'Grado en Historia', 'Grado en Historia del Arte', 'Grado en Filosofía', 'Grado en Geografía',
    'Grado en Periodismo', 'Grado en Medicina', 'Grado en Enfermería', 'Grado en Farmacia', 'Grado en Música', 'Título superior de Música (conservatorio)',
    'Máster en Formación del Profesorado', 'Máster en Enseñanza del Español', 'Máster en Ciencia de Datos', 'Doctorado',
    'Técnico Superior en Administración y Finanzas', 'Técnico Superior en DAM', 'Técnico Superior en DAW', 'Técnico Superior en ASIR',
    'Técnico Superior en Educación Infantil', 'Técnico Superior en Integración Social', 'Técnico en Gestión Administrativa',
    'Técnico en Sistemas Microinformáticos y Redes', 'Graduado en ESO', 'Bachillerato', 'Ciclo de Grado Medio (FP)', 'Ciclo de Grado Superior (FP)', 'Bachillerato (estudiante universitario)', 'Certificado C1 de inglés', 'Certificado C2 de inglés',
    'DELF/DALF de francés', 'Estudiante de grado (indica cuál en «centro»)'
  ];

  // Cursos que puede dar un profe según sus estudios: nunca por encima de lo que tiene (alta y Mi perfil).
  //   · ESO, Bachillerato, Grado Medio o «Técnico en…»: solo Primaria (ClasUno Kids).
  //   · Grado Superior (Técnico Superior): hasta FP y Adultos; si aún lo está cursando, solo Primaria.
  //   · Carrera: todo; si aún la está cursando, todo menos Universidad.  · Máster o doctorado: todo.
  //   · Lo demás (certificados de idiomas, texto libre que no se reconoce): sin límite; se comprueba en la videollamada.
  // Devuelve { niveles, motivo } con los cursos permitidos, o null si no hay límite.
  const nivelesPorTitulo = (titulo, cursando) => {
    const t = String(titulo || '').trim(); if (!t) return null;
    const enCurso = !!cursando || /estudiante|cursando/i.test(t);
    const basico = /^\s*(graduado en (la )?e\.?s\.?o|(t[ií]tulo de (la )?)?e\.?s\.?o\b|educaci[oó]n secundaria|bachillerato|(ciclo de )?grado medio|t[eé]cnico en )/i.test(t) && !/universitari|superior|grado en/i.test(t);
    const sin = (...fuera) => NIVELES.filter(n => !fuera.includes(n));
    if (/m[aá]ster|doctor/i.test(t)) return null;
    if (/grado en|t[ií]tulo superior|licenciad|licenciatura|ingenier|diplomad|diplomatura|arquitect|universi|carrera|estudiante de grado/i.test(t))
      return enCurso ? { niveles: sin('Universidad'), motivo: 'Mientras estudias la carrera puedes dar clase hasta Bachillerato y FP, y a adultos. Universidad, cuando la termines.' } : null;
    if (/t[eé]cnico superior|grado superior/i.test(t))
      return enCurso ? { niveles: ['Primaria'], motivo: 'Mientras estudias el Grado Superior puedes dar clases de Primaria (ClasUno Kids). Al terminarlo podrás dar también ESO, Bachillerato, FP y Adultos.' }
        : { niveles: sin('Universidad'), motivo: 'Con un Grado Superior puedes dar clase hasta Bachillerato y FP, y a adultos. Universidad queda por encima de tus estudios.' };
    if (basico) return { niveles: ['Primaria'], motivo: 'Con el título de la ESO, Bachillerato o Grado Medio puedes dar clases de Primaria (ClasUno Kids). Para ESO o más hace falta un Grado Superior o una carrera (terminada o en curso).' };
    return null;
  };

  // Primera clase con cada familia nueva: la elige cada profe (alta y Mi perfil → «Tu primera clase»). Por defecto, a prueba.
  // Siempre de 60 minutos y una sola vez por profe y familia. En la base de datos: supabase/14-primera-clase.sql
  const PCT_PRIMERA = [10, 20, 25, 30, 50];
  const PRIMERA = {
    prueba: { nombre: 'A prueba', ayuda: 'Precio normal. Si no encaja y la familia avisa en 24 h, no la paga y nosotros te pagamos la mitad.' },
    descuento: { nombre: 'Con descuento', ayuda: 'La primera clase sale más barata. Se paga siempre.' },
    gratis: { nombre: 'Gratis', ayuda: 'La primera clase no se cobra: para que te conozcan sin compromiso.' },
    normal: { nombre: 'Precio normal', ayuda: 'Sin clase de prueba: la primera es una clase suelta a tu precio.' }
  };
  const primera = p => {
    let tipo = p && PRIMERA[p.primera] ? p.primera : 'prueba';
    const pct = PCT_PRIMERA.includes(+(p && p.primeraPct)) ? +p.primeraPct : 0;
    if (tipo === 'descuento' && !pct) tipo = 'prueba';
    return Object.assign({ tipo, pct }, {
      prueba: { titulo: 'Primera clase a prueba', corto: 'Si no encaja, no la pagas', etiqueta: '', frase: 'La primera clase es a prueba', factor: 1 },
      descuento: { titulo: `Primera clase con un ${pct} % menos`, corto: `${pct} % menos`, etiqueta: `1ª clase −${pct} %`, frase: `La primera clase tiene un ${pct} % de descuento`, factor: (100 - pct) / 100 },
      gratis: { titulo: 'Primera clase gratis', corto: 'No se paga', etiqueta: '1ª clase gratis', frase: 'La primera clase es gratis', factor: 0 },
      normal: { titulo: '', corto: '', etiqueta: '', frase: '', factor: 1 }
    }[tipo]);
  };

  const FAQ = [
    ['¿Cuánto cuesta usar la web?', 'Buscar, escribir a profes y tener perfil es gratis, sin cuotas. Solo pagas la clase, al precio del profe. Nuestra comisión sale de ese precio (no se suma) y baja cuanto más seguís juntos.'],
    ['¿Cómo es la primera clase con un profe?', 'Dura 60 minutos y la elige cada profe: a prueba (si en 24 horas nos dices que no encaja, te devolvemos todo y al profe le pagamos nosotros la mitad), gratis o con descuento. Lo ves en su ficha. No se cobra hasta que el profe acepta.'],
    ['¿Cómo funcionan los grupos de estudio?', 'De 2 a 4 alumnos de la misma zona y curso comparten profe. Cada familia paga bastante menos y el profe gana más por hora. Únete a un grupo abierto o crea el tuyo: público para tu zona o privado, solo con tu enlace. Cuando seáis dos, os proponemos profe y hora.'],
    ['¿Cómo sé que el profe es de fiar?', 'Antes de publicarlo, hacemos una videollamada, comprobamos su titulación y su certificado negativo del Registro Central de Delitos Sexuales (obligatorio con menores). Solo guardamos que está comprobado, nunca el documento ni el DNI.'],
    ['¿Se ve la dirección del profe o la mía?', 'Nunca. En el mapa solo sale el barrio aproximado. El sitio de la clase se acuerda por mensaje cuando hay reserva.'],
    ['Mi hijo es menor, ¿quién habla con el profe?', 'La cuenta es de la madre, el padre o el tutor, y los mensajes llegan ahí. El alumno ve sus clases e informes, pero el chat con el profe es de la familia.'],
    ['¿Y si hay que cancelar?', 'Gratis hasta 24 horas antes. Después se paga la mitad, para el profe. Si cancela el profe, te devolvemos todo y te proponemos otra hora.'],
    ['¿Qué es el informe después de cada clase?', 'Lo rellena el profe en dos minutos: qué se ha trabajado, qué cuesta y qué toca. La familia lo ve en su panel, con la evolución de cada asignatura.'],
    ['¿Cuándo abrís?', 'Los profes ya se dan de alta. Las reservas abren el día del lanzamiento (la fecha está en la franja de arriba y en «Lanzamiento»); las familias con cuenta, tres días antes. El corrector de deberes y el plan de estudio ya funcionan.'],
    ['¿Cuándo cobra el profe?', 'A las 48 horas de cada clase, en su cuenta bancaria. Los bonos se le pagan clase a clase.'],
    ['¿Cuánto es exactamente la comisión?', '15 % en las 5 primeras clases con el mismo profe, 10 % de la 6.ª a la 20.ª y 5 % desde la 21.ª. Sale del precio del profe: la familia no paga nada de más. Los profes fundadores tienen el 5 % desde la primera clase hasta el 30 de junio de 2027.']
  ];

  return { listo: Promise.resolve(), ASIG, NIVELES, ZONAS, zona, CIUDADES, ciudad, ciudadDe, zonasDe, lugar, zonaCercana, kmEntre, distancia, km, PROFES, profe, sinFicha, ranking, mesRanking, GRUPOS, TRAMOS, comision, CUPON_INVITAR, precioGrupo, nivelesPorTitulo, PRIMERA, PCT_PRIMERA, primera, TITULACIONES, FAQ, DIAS, HORAS,
    asig: id => ASIG.find(a => a.id === id) };
})();
