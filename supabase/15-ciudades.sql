-- =====================================================================
--  15 · Toda España: ciudades y zonas (6-dic-2026)
--  Para Bruno: ejecutar entero en Supabase → SQL Editor, después del 11 (correos). Se puede ejecutar más de una vez.
--
--  La web ya no es solo Madrid: primero se elige la ciudad y luego la zona (web/assets/datos.js).
--  1) Mete en public.zones todas las zonas nuevas, con su ciudad. Sin esto, un profe de Valencia
--     (o de un barrio nuevo de Madrid, como Tetuán) no podría guardar su ficha ni crear un grupo,
--     porque teacher_profiles.zone y los grupos apuntan a public.zones.
--     Las de Madrid se llaman como siempre («Chamberí»); las de otras ciudades, «Zona, Ciudad» («Centro, Valencia»).
--  2) Aviso de «grupo nuevo en tu zona»: ahora vale en cualquier ciudad. La web guarda en la cuenta
--     el nombre de la zona (zona_bd); las cuentas antiguas, sin ese dato, siguen funcionando como antes.
--
--  Si se añaden zonas en datos.js: abrir supabase/zonas-sql.html (o ejecutar supabase/zonas-sql.ps1)
--  y ejecutar el insert que sale.
-- =====================================================================

-- ---------- 1. Zonas de toda España ----------
alter table public.zones add column if not exists ciudad text;

-- 60 ciudades, 447 zonas (sacado de web/assets/datos.js con supabase/zonas-sql.html)
insert into public.zones (name, lat, lng, ciudad) values
  ('Centro', 40.4168, -3.7038, 'Madrid'), ('Chamberí', 40.4365, -3.7038, 'Madrid'), ('Salamanca', 40.4292, -3.6797, 'Madrid'),
  ('Chamartín', 40.4587, -3.6771, 'Madrid'), ('Retiro', 40.4097, -3.6768, 'Madrid'), ('Moncloa-Aravaca', 40.4392, -3.7385, 'Madrid'),
  ('Arganzuela', 40.3986, -3.6977, 'Madrid'), ('Carabanchel', 40.3833, -3.7310, 'Madrid'), ('Usera', 40.3836, -3.7067, 'Madrid'),
  ('Vallecas', 40.3889, -3.6585, 'Madrid'), ('Hortaleza', 40.4722, -3.6417, 'Madrid'), ('Alcobendas', 40.5373, -3.6372, 'Madrid'),
  ('Las Rozas de Madrid', 40.4929, -3.8737, 'Madrid'), ('Pozuelo de Alarcón', 40.4350, -3.8137, 'Madrid'), ('Majadahonda', 40.4731, -3.8722, 'Madrid'),
  ('Boadilla del Monte', 40.4052, -3.8781, 'Madrid'), ('Alcorcón', 40.3457, -3.8243, 'Madrid'), ('Leganés', 40.3281, -3.7645, 'Madrid'),
  ('Getafe', 40.3057, -3.7329, 'Madrid'), ('Alcalá de Henares', 40.4818, -3.3644, 'Madrid'), ('Tetuán', 40.4600, -3.6980, 'Madrid'),
  ('Latina', 40.4030, -3.7450, 'Madrid'), ('Ciudad Lineal', 40.4450, -3.6500, 'Madrid'), ('Fuencarral-El Pardo', 40.4980, -3.7100, 'Madrid'),
  ('Moratalaz', 40.4080, -3.6440, 'Madrid'), ('San Blas-Canillejas', 40.4300, -3.6100, 'Madrid'), ('Barajas', 40.4730, -3.5800, 'Madrid'),
  ('Villaverde', 40.3460, -3.7000, 'Madrid'), ('Vicálvaro', 40.3990, -3.6080, 'Madrid'), ('Móstoles', 40.3223, -3.8650, 'Madrid'),
  ('Fuenlabrada', 40.2842, -3.7942, 'Madrid'), ('Torrejón de Ardoz', 40.4590, -3.4800, 'Madrid'), ('Parla', 40.2360, -3.7670, 'Madrid'),
  ('Coslada', 40.4260, -3.5610, 'Madrid'), ('San Sebastián de los Reyes', 40.5560, -3.6250, 'Madrid'), ('Rivas-Vaciamadrid', 40.3580, -3.5250, 'Madrid'),
  ('Tres Cantos', 40.6000, -3.7080, 'Madrid'), ('Collado Villalba', 40.6350, -4.0050, 'Madrid'), ('Valdemoro', 40.1900, -3.6740, 'Madrid'),
  ('Torrelodones', 40.5770, -3.9290, 'Madrid'), ('Arganda del Rey', 40.3010, -3.4380, 'Madrid'), ('Pinto', 40.2410, -3.6990, 'Madrid'),
  ('Aranjuez', 40.0330, -3.6030, 'Madrid'), ('Colmenar Viejo', 40.6590, -3.7670, 'Madrid'), ('Villaviciosa de Odón', 40.3560, -3.9000, 'Madrid'),
  ('Ciutat Vella, Barcelona', 41.3820, 2.1770, 'Barcelona'), ('Eixample, Barcelona', 41.3910, 2.1630, 'Barcelona'), ('Sants-Montjuïc, Barcelona', 41.3750, 2.1450, 'Barcelona'),
  ('Les Corts, Barcelona', 41.3850, 2.1290, 'Barcelona'), ('Sarrià-Sant Gervasi, Barcelona', 41.4010, 2.1300, 'Barcelona'), ('Gràcia, Barcelona', 41.4030, 2.1560, 'Barcelona'),
  ('Horta-Guinardó, Barcelona', 41.4180, 2.1680, 'Barcelona'), ('Nou Barris, Barcelona', 41.4400, 2.1770, 'Barcelona'), ('Sant Andreu, Barcelona', 41.4350, 2.1900, 'Barcelona'),
  ('Sant Martí, Barcelona', 41.4100, 2.2000, 'Barcelona'), ('L''Hospitalet, Barcelona', 41.3596, 2.0997, 'Barcelona'), ('Badalona, Barcelona', 41.4500, 2.2474, 'Barcelona'),
  ('Santa Coloma de Gramenet, Barcelona', 41.4515, 2.2081, 'Barcelona'), ('Sant Cugat, Barcelona', 41.4720, 2.0860, 'Barcelona'), ('Cornellà, Barcelona', 41.3550, 2.0700, 'Barcelona'),
  ('Esplugues, Barcelona', 41.3770, 2.0880, 'Barcelona'), ('El Prat, Barcelona', 41.3260, 2.0950, 'Barcelona'), ('Castelldefels, Barcelona', 41.2800, 1.9770, 'Barcelona'),
  ('Sabadell, Barcelona', 41.5463, 2.1086, 'Barcelona'), ('Terrassa, Barcelona', 41.5632, 2.0089, 'Barcelona'), ('Mataró, Barcelona', 41.5381, 2.4447, 'Barcelona'),
  ('Ciutat Vella, Valencia', 39.4750, -0.3760, 'Valencia'), ('Eixample (Ruzafa), Valencia', 39.4640, -0.3700, 'Valencia'), ('Extramurs, Valencia', 39.4700, -0.3880, 'Valencia'),
  ('Campanar, Valencia', 39.4840, -0.3980, 'Valencia'), ('La Saïdia, Valencia', 39.4860, -0.3790, 'Valencia'), ('Pla del Real, Valencia', 39.4800, -0.3620, 'Valencia'),
  ('L''Olivereta, Valencia', 39.4700, -0.4000, 'Valencia'), ('Patraix, Valencia', 39.4590, -0.3960, 'Valencia'), ('Jesús, Valencia', 39.4530, -0.3850, 'Valencia'),
  ('Quatre Carreres, Valencia', 39.4500, -0.3650, 'Valencia'), ('Poblats Marítims, Valencia', 39.4650, -0.3300, 'Valencia'), ('Camins al Grau, Valencia', 39.4650, -0.3500, 'Valencia'),
  ('Algirós, Valencia', 39.4750, -0.3500, 'Valencia'), ('Benimaclet, Valencia', 39.4860, -0.3590, 'Valencia'), ('Rascanya, Valencia', 39.4960, -0.3710, 'Valencia'),
  ('Benicalap, Valencia', 39.4970, -0.3960, 'Valencia'), ('Paterna, Valencia', 39.5030, -0.4400, 'Valencia'), ('Torrent, Valencia', 39.4370, -0.4650, 'Valencia'),
  ('Burjassot, Valencia', 39.5090, -0.4130, 'Valencia'), ('Mislata, Valencia', 39.4750, -0.4180, 'Valencia'), ('Casco Antiguo, Sevilla', 37.3910, -5.9930, 'Sevilla'),
  ('Triana, Sevilla', 37.3830, -6.0050, 'Sevilla'), ('Los Remedios, Sevilla', 37.3740, -6.0000, 'Sevilla'), ('Nervión, Sevilla', 37.3830, -5.9700, 'Sevilla'),
  ('Macarena, Sevilla', 37.4040, -5.9860, 'Sevilla'), ('Bellavista-La Palmera, Sevilla', 37.3470, -5.9800, 'Sevilla'), ('Sur, Sevilla', 37.3700, -5.9800, 'Sevilla'),
  ('Este-Alcosa, Sevilla', 37.4060, -5.9200, 'Sevilla'), ('Cerro-Amate, Sevilla', 37.3780, -5.9500, 'Sevilla'), ('Norte, Sevilla', 37.4200, -5.9750, 'Sevilla'),
  ('San Pablo-Santa Justa, Sevilla', 37.3940, -5.9600, 'Sevilla'), ('Dos Hermanas, Sevilla', 37.2830, -5.9200, 'Sevilla'), ('Mairena del Aljarafe, Sevilla', 37.3450, -6.0640, 'Sevilla'),
  ('Tomares, Sevilla', 37.3730, -6.0450, 'Sevilla'), ('Casco Histórico, Zaragoza', 41.6560, -0.8790, 'Zaragoza'), ('Centro, Zaragoza', 41.6480, -0.8820, 'Zaragoza'),
  ('Delicias, Zaragoza', 41.6450, -0.9100, 'Zaragoza'), ('Universidad, Zaragoza', 41.6400, -0.9000, 'Zaragoza'), ('San José, Zaragoza', 41.6400, -0.8650, 'Zaragoza'),
  ('Las Fuentes, Zaragoza', 41.6460, -0.8550, 'Zaragoza'), ('Actur, Zaragoza', 41.6700, -0.8900, 'Zaragoza'), ('El Rabal, Zaragoza', 41.6650, -0.8700, 'Zaragoza'),
  ('Torrero, Zaragoza', 41.6250, -0.8800, 'Zaragoza'), ('Oliver-Valdefierro, Zaragoza', 41.6400, -0.9300, 'Zaragoza'), ('Casablanca, Zaragoza', 41.6250, -0.9050, 'Zaragoza'),
  ('Miralbueno, Zaragoza', 41.6500, -0.9350, 'Zaragoza'), ('Centro, Málaga', 36.7200, -4.4200, 'Málaga'), ('Este, Málaga', 36.7230, -4.3900, 'Málaga'),
  ('Ciudad Jardín, Málaga', 36.7400, -4.4300, 'Málaga'), ('Bailén-Miraflores, Málaga', 36.7330, -4.4380, 'Málaga'), ('Palma-Palmilla, Málaga', 36.7450, -4.4400, 'Málaga'),
  ('Cruz de Humilladero, Málaga', 36.7150, -4.4450, 'Málaga'), ('Carretera de Cádiz, Málaga', 36.7000, -4.4500, 'Málaga'), ('Churriana, Málaga', 36.6680, -4.5050, 'Málaga'),
  ('Campanillas, Málaga', 36.7270, -4.5300, 'Málaga'), ('Puerto de la Torre, Málaga', 36.7400, -4.4800, 'Málaga'), ('Teatinos, Málaga', 36.7200, -4.4750, 'Málaga'),
  ('Torremolinos, Málaga', 36.6200, -4.5000, 'Málaga'), ('Benalmádena, Málaga', 36.5990, -4.5160, 'Málaga'), ('Rincón de la Victoria, Málaga', 36.7170, -4.2770, 'Málaga'),
  ('Centro, Murcia', 37.9850, -1.1300, 'Murcia'), ('El Carmen, Murcia', 37.9780, -1.1300, 'Murcia'), ('Santa María de Gracia, Murcia', 37.9980, -1.1350, 'Murcia'),
  ('Vistalegre, Murcia', 37.9950, -1.1180, 'Murcia'), ('Juan Carlos I, Murcia', 38.0060, -1.1400, 'Murcia'), ('Espinardo, Murcia', 38.0100, -1.1530, 'Murcia'),
  ('El Palmar, Murcia', 37.9400, -1.1600, 'Murcia'), ('Molina de Segura, Murcia', 38.0540, -1.2070, 'Murcia'), ('Centre, Palma', 39.5710, 2.6500, 'Palma'),
  ('Santa Catalina, Palma', 39.5720, 2.6370, 'Palma'), ('Son Armadans, Palma', 39.5700, 2.6250, 'Palma'), ('Nord, Palma', 39.5900, 2.6550, 'Palma'),
  ('Portixol, Palma', 39.5600, 2.6750, 'Palma'), ('Son Ferriol, Palma', 39.5900, 2.7200, 'Palma'), ('Platja de Palma, Palma', 39.5200, 2.7400, 'Palma'),
  ('Marratxí, Palma', 39.6230, 2.7470, 'Palma'), ('Vegueta-Triana, Las Palmas de Gran Canaria', 28.1020, -15.4140, 'Las Palmas de Gran Canaria'), ('Ciudad Jardín, Las Palmas de Gran Canaria', 28.1150, -15.4220, 'Las Palmas de Gran Canaria'),
  ('Isleta-Guanarteme, Las Palmas de Gran Canaria', 28.1400, -15.4300, 'Las Palmas de Gran Canaria'), ('Ciudad Alta, Las Palmas de Gran Canaria', 28.1050, -15.4370, 'Las Palmas de Gran Canaria'), ('Tamaraceite, Las Palmas de Gran Canaria', 28.0900, -15.4600, 'Las Palmas de Gran Canaria'),
  ('Telde, Las Palmas de Gran Canaria', 27.9950, -15.4170, 'Las Palmas de Gran Canaria'), ('Abando, Bilbao', 43.2630, -2.9350, 'Bilbao'), ('Casco Viejo, Bilbao', 43.2590, -2.9230, 'Bilbao'),
  ('Indautxu, Bilbao', 43.2610, -2.9440, 'Bilbao'), ('Deusto, Bilbao', 43.2710, -2.9470, 'Bilbao'), ('Uribarri, Bilbao', 43.2690, -2.9230, 'Bilbao'),
  ('Begoña, Bilbao', 43.2620, -2.9100, 'Bilbao'), ('Basurto-Zorroza, Bilbao', 43.2590, -2.9600, 'Bilbao'), ('Rekalde, Bilbao', 43.2500, -2.9400, 'Bilbao'),
  ('Ibaiondo, Bilbao', 43.2550, -2.9250, 'Bilbao'), ('Otxarkoaga, Bilbao', 43.2650, -2.9000, 'Bilbao'), ('Getxo, Bilbao', 43.3560, -3.0110, 'Bilbao'),
  ('Barakaldo, Bilbao', 43.2960, -2.9890, 'Bilbao'), ('Leioa, Bilbao', 43.3280, -2.9870, 'Bilbao'), ('Basauri, Bilbao', 43.2370, -2.8850, 'Bilbao'),
  ('Centro, Alicante', 38.3450, -0.4840, 'Alicante'), ('Benalúa, Alicante', 38.3410, -0.4950, 'Alicante'), ('Carolinas, Alicante', 38.3550, -0.4800, 'Alicante'),
  ('San Blas, Alicante', 38.3480, -0.5000, 'Alicante'), ('Florida-Babel, Alicante', 38.3340, -0.5050, 'Alicante'), ('Albufereta, Alicante', 38.3620, -0.4450, 'Alicante'),
  ('Playa de San Juan, Alicante', 38.3700, -0.4100, 'Alicante'), ('San Vicente del Raspeig, Alicante', 38.3960, -0.5260, 'Alicante'), ('Centro, Elche', 38.2670, -0.6980, 'Elche'),
  ('Altabix, Elche', 38.2710, -0.6880, 'Elche'), ('Carrús, Elche', 38.2780, -0.7050, 'Elche'), ('El Pla, Elche', 38.2600, -0.6880, 'Elche'),
  ('Sur, Elche', 38.2550, -0.7000, 'Elche'), ('Centro, Córdoba', 37.8850, -4.7790, 'Córdoba'), ('Judería, Córdoba', 37.8790, -4.7800, 'Córdoba'),
  ('Ciudad Jardín, Córdoba', 37.8840, -4.7950, 'Córdoba'), ('El Brillante, Córdoba', 37.9030, -4.7850, 'Córdoba'), ('Levante, Córdoba', 37.8920, -4.7650, 'Córdoba'),
  ('Fuensanta, Córdoba', 37.8810, -4.7650, 'Córdoba'), ('Poniente, Córdoba', 37.8800, -4.8050, 'Córdoba'), ('Campo de la Verdad, Córdoba', 37.8710, -4.7800, 'Córdoba'),
  ('Centro, Valladolid', 41.6520, -4.7250, 'Valladolid'), ('Delicias, Valladolid', 41.6390, -4.7090, 'Valladolid'), ('Parquesol, Valladolid', 41.6480, -4.7600, 'Valladolid'),
  ('La Rondilla, Valladolid', 41.6640, -4.7200, 'Valladolid'), ('Huerta del Rey, Valladolid', 41.6620, -4.7400, 'Valladolid'), ('Pajarillos, Valladolid', 41.6470, -4.7050, 'Valladolid'),
  ('Covaresa, Valladolid', 41.6100, -4.7350, 'Valladolid'), ('Arroyo de la Encomienda, Valladolid', 41.6230, -4.7930, 'Valladolid'), ('Centro, Vigo', 42.2370, -8.7200, 'Vigo'),
  ('Casco Vello, Vigo', 42.2390, -8.7270, 'Vigo'), ('Bouzas, Vigo', 42.2400, -8.7500, 'Vigo'), ('Teis, Vigo', 42.2550, -8.6950, 'Vigo'),
  ('Coia, Vigo', 42.2250, -8.7400, 'Vigo'), ('Navia, Vigo', 42.2200, -8.7600, 'Vigo'), ('Calvario, Vigo', 42.2250, -8.7100, 'Vigo'),
  ('Centro, Gijón', 43.5400, -5.6600, 'Gijón'), ('Cimadevilla, Gijón', 43.5450, -5.6650, 'Gijón'), ('La Arena, Gijón', 43.5370, -5.6500, 'Gijón'),
  ('El Llano, Gijón', 43.5300, -5.6650, 'Gijón'), ('Pumarín, Gijón', 43.5260, -5.6720, 'Gijón'), ('La Calzada, Gijón', 43.5450, -5.6950, 'Gijón'),
  ('Somió, Gijón', 43.5380, -5.6250, 'Gijón'), ('Ensanche, A Coruña', 43.3660, -8.4060, 'A Coruña'), ('Ciudad Vieja, A Coruña', 43.3700, -8.3960, 'A Coruña'),
  ('Monte Alto, A Coruña', 43.3770, -8.4050, 'A Coruña'), ('Riazor, A Coruña', 43.3640, -8.4170, 'A Coruña'), ('Os Mallos, A Coruña', 43.3540, -8.4150, 'A Coruña'),
  ('Matogrande, A Coruña', 43.3430, -8.4050, 'A Coruña'), ('Elviña, A Coruña', 43.3360, -8.4130, 'A Coruña'), ('Oleiros, A Coruña', 43.3330, -8.3150, 'A Coruña'),
  ('Centro, Granada', 37.1760, -3.5990, 'Granada'), ('Albaicín, Granada', 37.1810, -3.5930, 'Granada'), ('Realejo, Granada', 37.1720, -3.5930, 'Granada'),
  ('Zaidín, Granada', 37.1600, -3.5950, 'Granada'), ('Ronda, Granada', 37.1730, -3.6100, 'Granada'), ('Beiro, Granada', 37.1900, -3.6050, 'Granada'),
  ('Chana, Granada', 37.1880, -3.6250, 'Granada'), ('Norte, Granada', 37.2000, -3.6100, 'Granada'), ('Armilla, Granada', 37.1440, -3.6250, 'Granada'),
  ('Centro, Vitoria-Gasteiz', 42.8470, -2.6720, 'Vitoria-Gasteiz'), ('Casco Viejo, Vitoria-Gasteiz', 42.8500, -2.6720, 'Vitoria-Gasteiz'), ('Lakua, Vitoria-Gasteiz', 42.8650, -2.6850, 'Vitoria-Gasteiz'),
  ('Salburua, Vitoria-Gasteiz', 42.8550, -2.6350, 'Vitoria-Gasteiz'), ('Zabalgana, Vitoria-Gasteiz', 42.8450, -2.7100, 'Vitoria-Gasteiz'), ('Judimendi, Vitoria-Gasteiz', 42.8460, -2.6600, 'Vitoria-Gasteiz'),
  ('Mendizorrotza, Vitoria-Gasteiz', 42.8350, -2.6850, 'Vitoria-Gasteiz'), ('Centro, Oviedo', 43.3610, -5.8490, 'Oviedo'), ('Casco Antiguo, Oviedo', 43.3620, -5.8430, 'Oviedo'),
  ('La Florida, Oviedo', 43.3610, -5.8750, 'Oviedo'), ('Ventanielles, Oviedo', 43.3700, -5.8300, 'Oviedo'), ('Montecerrao, Oviedo', 43.3500, -5.8550, 'Oviedo'),
  ('La Corredoria, Oviedo', 43.3820, -5.8250, 'Oviedo'), ('Centro, Santa Cruz de Tenerife', 28.4680, -16.2500, 'Santa Cruz de Tenerife'), ('El Toscal, Santa Cruz de Tenerife', 28.4720, -16.2470, 'Santa Cruz de Tenerife'),
  ('La Salle, Santa Cruz de Tenerife', 28.4600, -16.2620, 'Santa Cruz de Tenerife'), ('Ofra, Santa Cruz de Tenerife', 28.4570, -16.2800, 'Santa Cruz de Tenerife'), ('La Laguna, Santa Cruz de Tenerife', 28.4874, -16.3159, 'Santa Cruz de Tenerife'),
  ('Casco Antiguo, Pamplona', 42.8180, -1.6430, 'Pamplona'), ('Ensanche, Pamplona', 42.8130, -1.6450, 'Pamplona'), ('San Juan, Pamplona', 42.8130, -1.6600, 'Pamplona'),
  ('Iturrama, Pamplona', 42.8050, -1.6550, 'Pamplona'), ('Milagrosa, Pamplona', 42.8030, -1.6400, 'Pamplona'), ('Rochapea, Pamplona', 42.8270, -1.6500, 'Pamplona'),
  ('Txantrea, Pamplona', 42.8260, -1.6300, 'Pamplona'), ('Mendillorri, Pamplona', 42.8130, -1.6100, 'Pamplona'), ('Barañáin, Pamplona', 42.8060, -1.6780, 'Pamplona'),
  ('Centro, Almería', 36.8400, -2.4650, 'Almería'), ('Zapillo, Almería', 36.8300, -2.4450, 'Almería'), ('Vega de Acá, Almería', 36.8350, -2.4400, 'Almería'),
  ('Los Ángeles, Almería', 36.8500, -2.4500, 'Almería'), ('Nueva Andalucía, Almería', 36.8420, -2.4300, 'Almería'), ('Centro, San Sebastián', 43.3180, -1.9840, 'San Sebastián'),
  ('Parte Vieja, San Sebastián', 43.3230, -1.9850, 'San Sebastián'), ('Gros, San Sebastián', 43.3230, -1.9730, 'San Sebastián'), ('Amara, San Sebastián', 43.3080, -1.9780, 'San Sebastián'),
  ('Antiguo, San Sebastián', 43.3110, -2.0050, 'San Sebastián'), ('Egia, San Sebastián', 43.3170, -1.9700, 'San Sebastián'), ('Altza, San Sebastián', 43.3170, -1.9300, 'San Sebastián'),
  ('Ibaeta, San Sebastián', 43.3030, -2.0130, 'San Sebastián'), ('Centro, Santander', 43.4620, -3.8090, 'Santander'), ('El Sardinero, Santander', 43.4740, -3.7900, 'Santander'),
  ('Cuatro Caminos, Santander', 43.4560, -3.8250, 'Santander'), ('Castilla-Hermida, Santander', 43.4530, -3.8150, 'Santander'), ('General Dávila, Santander', 43.4650, -3.8250, 'Santander'),
  ('Monte, Santander', 43.4800, -3.8150, 'Santander'), ('Peñacastillo, Santander', 43.4500, -3.8500, 'Santander'), ('Centro, Burgos', 42.3410, -3.7000, 'Burgos'),
  ('Gamonal, Burgos', 42.3510, -3.6700, 'Burgos'), ('San Pedro y San Felices, Burgos', 42.3440, -3.7150, 'Burgos'), ('Fuentecillas, Burgos', 42.3440, -3.7250, 'Burgos'),
  ('G-3, Burgos', 42.3580, -3.6830, 'Burgos'), ('Villímar, Burgos', 42.3600, -3.6650, 'Burgos'), ('San Agustín, Burgos', 42.3350, -3.6950, 'Burgos'),
  ('Centro, Salamanca', 40.9650, -5.6640, 'Salamanca'), ('Garrido, Salamanca', 40.9750, -5.6500, 'Salamanca'), ('El Rollo, Salamanca', 40.9560, -5.6670, 'Salamanca'),
  ('Pizarrales, Salamanca', 40.9700, -5.6800, 'Salamanca'), ('San José, Salamanca', 40.9800, -5.6750, 'Salamanca'), ('Prosperidad, Salamanca', 40.9750, -5.6620, 'Salamanca'),
  ('Santa Marta de Tormes, Salamanca', 40.9520, -5.6280, 'Salamanca'), ('Centro, Logroño', 42.4650, -2.4450, 'Logroño'), ('Casco Antiguo, Logroño', 42.4680, -2.4450, 'Logroño'),
  ('Yagüe, Logroño', 42.4580, -2.4650, 'Logroño'), ('Cascajos, Logroño', 42.4520, -2.4500, 'Logroño'), ('Lobete, Logroño', 42.4550, -2.4300, 'Logroño'),
  ('Valdegastea, Logroño', 42.4720, -2.4750, 'Logroño'), ('Casco Antiguo, Cádiz', 36.5310, -6.2960, 'Cádiz'), ('Extramuros, Cádiz', 36.5150, -6.2780, 'Cádiz'),
  ('San Fernando, Cádiz', 36.4660, -6.1980, 'Cádiz'), ('El Puerto de Santa María, Cádiz', 36.5940, -6.2330, 'Cádiz'), ('Chiclana, Cádiz', 36.4190, -6.1490, 'Cádiz'),
  ('Centro, Jerez de la Frontera', 36.6866, -6.1361, 'Jerez de la Frontera'), ('Norte, Jerez de la Frontera', 36.6986, -6.1361, 'Jerez de la Frontera'), ('Sur, Jerez de la Frontera', 36.6746, -6.1361, 'Jerez de la Frontera'),
  ('Este, Jerez de la Frontera', 36.6866, -6.1201, 'Jerez de la Frontera'), ('Oeste, Jerez de la Frontera', 36.6866, -6.1521, 'Jerez de la Frontera'), ('Centro, Huelva', 37.2580, -6.9500, 'Huelva'),
  ('Pescadería, Huelva', 37.2550, -6.9550, 'Huelva'), ('Isla Chica, Huelva', 37.2650, -6.9400, 'Huelva'), ('Los Rosales, Huelva', 37.2700, -6.9300, 'Huelva'),
  ('El Molino de la Vega, Huelva', 37.2730, -6.9350, 'Huelva'), ('La Orden, Huelva', 37.2770, -6.9300, 'Huelva'), ('Centro, Jaén', 37.7796, -3.7849, 'Jaén'),
  ('Norte, Jaén', 37.7916, -3.7849, 'Jaén'), ('Sur, Jaén', 37.7676, -3.7849, 'Jaén'), ('Este, Jaén', 37.7796, -3.7689, 'Jaén'),
  ('Oeste, Jaén', 37.7796, -3.8009, 'Jaén'), ('Centro, León', 42.5990, -5.5700, 'León'), ('Casco Antiguo, León', 42.6000, -5.5680, 'León'),
  ('Eras de Renueva, León', 42.6100, -5.5800, 'León'), ('El Ejido, León', 42.6020, -5.5550, 'León'), ('La Chantría, León', 42.6070, -5.5630, 'León'),
  ('San Andrés del Rabanedo, León', 42.6100, -5.6100, 'León'), ('Trobajo del Camino, León', 42.5950, -5.6000, 'León'), ('Centro, Badajoz', 38.8790, -6.9710, 'Badajoz'),
  ('Valdepasillas, Badajoz', 38.8650, -6.9750, 'Badajoz'), ('San Roque, Badajoz', 38.8760, -6.9500, 'Badajoz'), ('Margen derecha, Badajoz', 38.8930, -6.9800, 'Badajoz'),
  ('Centro, Cáceres', 39.4740, -6.3710, 'Cáceres'), ('Cánovas, Cáceres', 39.4700, -6.3770, 'Cáceres'), ('Nuevo Cáceres, Cáceres', 39.4610, -6.3750, 'Cáceres'),
  ('R-66, Cáceres', 39.4800, -6.3900, 'Cáceres'), ('Mejostilla, Cáceres', 39.4870, -6.3720, 'Cáceres'), ('Casco Histórico, Toledo', 39.8580, -4.0240, 'Toledo'),
  ('Santa Teresa, Toledo', 39.8670, -4.0300, 'Toledo'), ('Palomarejos, Toledo', 39.8650, -4.0400, 'Toledo'), ('Buenavista, Toledo', 39.8730, -4.0400, 'Toledo'),
  ('Santa María de Benquerencia, Toledo', 39.8640, -3.9750, 'Toledo'), ('Centro, Castellón de la Plana', 39.9860, -0.0510, 'Castellón de la Plana'), ('Norte, Castellón de la Plana', 39.9980, -0.0450, 'Castellón de la Plana'),
  ('Sur, Castellón de la Plana', 39.9750, -0.0450, 'Castellón de la Plana'), ('Oeste, Castellón de la Plana', 39.9850, -0.0650, 'Castellón de la Plana'), ('El Grao, Castellón de la Plana', 39.9720, 0.0130, 'Castellón de la Plana'),
  ('Part Alta, Tarragona', 41.1180, 1.2580, 'Tarragona'), ('Eixample, Tarragona', 41.1150, 1.2500, 'Tarragona'), ('El Serrallo, Tarragona', 41.1080, 1.2390, 'Tarragona'),
  ('Sant Pere i Sant Pau, Tarragona', 41.1330, 1.2550, 'Tarragona'), ('Bonavista, Tarragona', 41.1300, 1.2050, 'Tarragona'), ('Reus, Tarragona', 41.1561, 1.1069, 'Tarragona'),
  ('Salou, Tarragona', 41.0760, 1.1400, 'Tarragona'), ('Centre Històric, Lleida', 41.6170, 0.6260, 'Lleida'), ('Cappont, Lleida', 41.6080, 0.6230, 'Lleida'),
  ('Pardinyes, Lleida', 41.6250, 0.6350, 'Lleida'), ('Balàfia, Lleida', 41.6280, 0.6150, 'Lleida'), ('Universitat, Lleida', 41.6180, 0.6150, 'Lleida'),
  ('Barri Vell, Girona', 41.9870, 2.8250, 'Girona'), ('Eixample, Girona', 41.9790, 2.8170, 'Girona'), ('Sant Narcís, Girona', 41.9740, 2.8130, 'Girona'),
  ('Santa Eugènia, Girona', 41.9800, 2.8000, 'Girona'), ('Montilivi, Girona', 41.9700, 2.8250, 'Girona'), ('Pont Major, Girona', 42.0000, 2.8300, 'Girona'),
  ('Centro, Albacete', 38.9943, -1.8585, 'Albacete'), ('Norte, Albacete', 39.0063, -1.8585, 'Albacete'), ('Sur, Albacete', 38.9823, -1.8585, 'Albacete'),
  ('Este, Albacete', 38.9943, -1.8425, 'Albacete'), ('Oeste, Albacete', 38.9943, -1.8745, 'Albacete'), ('Centro, Ciudad Real', 38.9848, -3.9274, 'Ciudad Real'),
  ('Norte, Ciudad Real', 38.9968, -3.9274, 'Ciudad Real'), ('Sur, Ciudad Real', 38.9728, -3.9274, 'Ciudad Real'), ('Este, Ciudad Real', 38.9848, -3.9114, 'Ciudad Real'),
  ('Oeste, Ciudad Real', 38.9848, -3.9434, 'Ciudad Real'), ('Centro, Guadalajara', 40.6326, -3.1666, 'Guadalajara'), ('Norte, Guadalajara', 40.6446, -3.1666, 'Guadalajara'),
  ('Sur, Guadalajara', 40.6206, -3.1666, 'Guadalajara'), ('Este, Guadalajara', 40.6326, -3.1506, 'Guadalajara'), ('Oeste, Guadalajara', 40.6326, -3.1826, 'Guadalajara'),
  ('Centro, Cuenca', 40.0704, -2.1374, 'Cuenca'), ('Norte, Cuenca', 40.0824, -2.1374, 'Cuenca'), ('Sur, Cuenca', 40.0584, -2.1374, 'Cuenca'),
  ('Este, Cuenca', 40.0704, -2.1214, 'Cuenca'), ('Oeste, Cuenca', 40.0704, -2.1534, 'Cuenca'), ('Centro, Segovia', 40.9429, -4.1088, 'Segovia'),
  ('Norte, Segovia', 40.9549, -4.1088, 'Segovia'), ('Sur, Segovia', 40.9309, -4.1088, 'Segovia'), ('Este, Segovia', 40.9429, -4.0928, 'Segovia'),
  ('Oeste, Segovia', 40.9429, -4.1248, 'Segovia'), ('Centro, Ávila', 40.6566, -4.6818, 'Ávila'), ('Norte, Ávila', 40.6686, -4.6818, 'Ávila'),
  ('Sur, Ávila', 40.6446, -4.6818, 'Ávila'), ('Este, Ávila', 40.6566, -4.6658, 'Ávila'), ('Oeste, Ávila', 40.6566, -4.6978, 'Ávila'),
  ('Centro, Soria', 41.7636, -2.4649, 'Soria'), ('Norte, Soria', 41.7756, -2.4649, 'Soria'), ('Sur, Soria', 41.7516, -2.4649, 'Soria'),
  ('Este, Soria', 41.7636, -2.4489, 'Soria'), ('Oeste, Soria', 41.7636, -2.4809, 'Soria'), ('Centro, Zamora', 41.5035, -5.7446, 'Zamora'),
  ('Norte, Zamora', 41.5155, -5.7446, 'Zamora'), ('Sur, Zamora', 41.4915, -5.7446, 'Zamora'), ('Este, Zamora', 41.5035, -5.7286, 'Zamora'),
  ('Oeste, Zamora', 41.5035, -5.7606, 'Zamora'), ('Centro, Palencia', 42.0095, -4.5288, 'Palencia'), ('Norte, Palencia', 42.0215, -4.5288, 'Palencia'),
  ('Sur, Palencia', 41.9975, -4.5288, 'Palencia'), ('Este, Palencia', 42.0095, -4.5128, 'Palencia'), ('Oeste, Palencia', 42.0095, -4.5448, 'Palencia'),
  ('Centro, Lugo', 43.0097, -7.5568, 'Lugo'), ('Norte, Lugo', 43.0217, -7.5568, 'Lugo'), ('Sur, Lugo', 42.9977, -7.5568, 'Lugo'),
  ('Este, Lugo', 43.0097, -7.5408, 'Lugo'), ('Oeste, Lugo', 43.0097, -7.5728, 'Lugo'), ('Centro, Ourense', 42.3358, -7.8639, 'Ourense'),
  ('Norte, Ourense', 42.3478, -7.8639, 'Ourense'), ('Sur, Ourense', 42.3238, -7.8639, 'Ourense'), ('Este, Ourense', 42.3358, -7.8479, 'Ourense'),
  ('Oeste, Ourense', 42.3358, -7.8799, 'Ourense'), ('Centro, Pontevedra', 42.4310, -8.6444, 'Pontevedra'), ('Norte, Pontevedra', 42.4430, -8.6444, 'Pontevedra'),
  ('Sur, Pontevedra', 42.4190, -8.6444, 'Pontevedra'), ('Este, Pontevedra', 42.4310, -8.6284, 'Pontevedra'), ('Oeste, Pontevedra', 42.4310, -8.6604, 'Pontevedra'),
  ('Casco Histórico, Santiago de Compostela', 42.8800, -8.5440, 'Santiago de Compostela'), ('Ensanche, Santiago de Compostela', 42.8730, -8.5500, 'Santiago de Compostela'), ('Conxo, Santiago de Compostela', 42.8650, -8.5600, 'Santiago de Compostela'),
  ('Vite, Santiago de Compostela', 42.8850, -8.5300, 'Santiago de Compostela'), ('Sar, Santiago de Compostela', 42.8720, -8.5370, 'Santiago de Compostela'), ('Centro, Huesca', 42.1401, -0.4089, 'Huesca'),
  ('Norte, Huesca', 42.1521, -0.4089, 'Huesca'), ('Sur, Huesca', 42.1281, -0.4089, 'Huesca'), ('Este, Huesca', 42.1401, -0.3929, 'Huesca'),
  ('Oeste, Huesca', 42.1401, -0.4249, 'Huesca'), ('Centro, Teruel', 40.3456, -1.1065, 'Teruel'), ('Norte, Teruel', 40.3576, -1.1065, 'Teruel'),
  ('Sur, Teruel', 40.3336, -1.1065, 'Teruel'), ('Este, Teruel', 40.3456, -1.0905, 'Teruel'), ('Oeste, Teruel', 40.3456, -1.1225, 'Teruel'),
  ('Centro, Cartagena', 37.6010, -0.9840, 'Cartagena'), ('Ensanche, Cartagena', 37.6090, -0.9770, 'Cartagena'), ('Barrio Peral, Cartagena', 37.6170, -0.9930, 'Cartagena'),
  ('Los Dolores, Cartagena', 37.6250, -0.9750, 'Cartagena'), ('Centro, Marbella', 36.5100, -4.8850, 'Marbella'), ('Nueva Andalucía, Marbella', 36.4950, -4.9550, 'Marbella'),
  ('San Pedro Alcántara, Marbella', 36.4880, -4.9910, 'Marbella'), ('Las Chapas, Marbella', 36.5000, -4.7950, 'Marbella'), ('Centro, Algeciras', 36.1408, -5.4562, 'Algeciras'),
  ('Norte, Algeciras', 36.1528, -5.4562, 'Algeciras'), ('Sur, Algeciras', 36.1288, -5.4562, 'Algeciras'), ('Oeste, Algeciras', 36.1408, -5.4722, 'Algeciras'),
  ('Centro, Ceuta', 35.8890, -5.3160, 'Ceuta'), ('Hadú, Ceuta', 35.8850, -5.3300, 'Ceuta'), ('Príncipe, Ceuta', 35.8800, -5.3450, 'Ceuta'),
  ('Centro, Melilla', 35.2930, -2.9390, 'Melilla'), ('Real, Melilla', 35.2820, -2.9450, 'Melilla'), ('Cabrerizas, Melilla', 35.2970, -2.9550, 'Melilla')
on conflict (name) do update set lat = excluded.lat, lng = excluded.lng, ciudad = excluded.ciudad;

-- Las 20 de siempre son de Madrid
update public.zones set ciudad = 'Madrid' where ciudad is null;

-- ---------- 2. Aviso de grupo nuevo: familias de esa zona, en cualquier ciudad ----------
-- Grupo nuevo y público → familias de esa zona que quieren el aviso (desde el acceso anticipado; como mucho 300)
create or replace function private.correo_grupo_nuevo() returns trigger language plpgsql security definer set search_path = '' as $$
declare lote jsonb;
begin
  if new.privado or now() < (private.lanzamiento()->>'anticipado_ts')::timestamptz then return new; end if;
  with zonas(id, nombre) as (values ('centro', 'Centro'), ('chamberi', 'Chamberí'), ('salamanca', 'Salamanca'), ('chamartin', 'Chamartín'), ('retiro', 'Retiro'),
      ('moncloa', 'Moncloa-Aravaca'), ('arganzuela', 'Arganzuela'), ('carabanchel', 'Carabanchel'), ('usera', 'Usera'), ('vallecas', 'Vallecas'), ('hortaleza', 'Hortaleza'),
      ('alcobendas', 'Alcobendas'), ('rozas', 'Las Rozas de Madrid'), ('pozuelo', 'Pozuelo de Alarcón'), ('majadahonda', 'Majadahonda'), ('boadilla', 'Boadilla del Monte'),
      ('alcorcon', 'Alcorcón'), ('leganes', 'Leganés'), ('getafe', 'Getafe'), ('alcala', 'Alcalá de Henares')),
    destinos as (
      select u.id from auth.users u left join zonas z on z.id = u.raw_user_meta_data->>'zona'
      where coalesce(u.raw_user_meta_data->>'zona_bd', z.nombre) = new.zona and coalesce(u.raw_user_meta_data->>'role', 'student') <> 'teacher' and u.id is distinct from new.creado_por
        and u.email_confirmed_at is not null and private.quiere(u.id, 'grupos') limit 300)
  select jsonb_agg(jsonb_build_object('correo', 'grupo', 'para', private.persona(d.id), 'datos',
      jsonb_build_object('id', new.id, 'asignatura', new.asignatura, 'curso', new.curso, 'zona', new.zona, 'dia', new.dia, 'hora', new.hora, 'plazas', new.plazas)))
    into lote from destinos d;
  if lote is not null then perform private.llamar_correos(jsonb_build_object('correos', lote)); end if;
  insert into public.correos_enviados (clave, correo) values ('grupo:' || new.id, 'grupo');
  return new;
exception when others then raise warning 'correos (grupo nuevo): %', sqlerrm; return new;
end $$;
drop trigger if exists correo_grupo_nuevo on public.grupos;
create trigger correo_grupo_nuevo after insert on public.grupos for each row execute function private.correo_grupo_nuevo();

