/* Estaciones de la simulación «Frente de voladura».
   Las preguntas NO se repiten aquí: cada estación apunta (useQ) a una pregunta del banco data.js,
   así hay una sola fuente de verdad, con su cita del reglamento.
   z = metros desde la bocamina · side: -1 pared izquierda, 1 pared derecha, 0 piso/centro. */
const SIM_FACE_Z = 84;
const SIM_STATIONS = [
  /* ---- Antes del disparo ---- */
  {id:'s1',  phase:'pre',  z:4,  side:1,  kind:'detector', label:'Detector de gases',        useQ:'Cuándo deben medirse los gases'},
  {id:'s2',  phase:'pre',  z:8,  side:-1, kind:'oxygen',   label:'Medidor de oxígeno',       useQ:'mínimo de oxígeno permitido'},
  {id:'s3',  phase:'pre',  z:12, side:-1, kind:'sign',     label:'Señal reflectiva',         useQ:'se señalizan las labores de interior mina'},
  {id:'s4',  phase:'pre',  z:16, side:1,  kind:'rescuer',  label:'Autorescatador',           useQ:'protección mínima que debe dar un respirador autorescatador'},
  {id:'s5',  phase:'pre',  z:20, side:-1, kind:'rack',     label:'Barretillas',              useQ:'cuántas barretillas debe haber'},
  {id:'s6',  phase:'pre',  z:24, side:1,  kind:'gauge',    label:'Caudal de aire',           useQ:'A 3 500 msnm'},
  {id:'s7',  phase:'pre',  z:28, side:-1, kind:'anemo',    label:'Velocidad del aire',       useQ:'rango de velocidad del aire'},
  {id:'s8',  phase:'pre',  z:32, side:-1, kind:'fan',      label:'Ventilador auxiliar',      useQ:'longitud de avance son obligatorios'},
  {id:'s9',  phase:'pre',  z:36, side:1,  kind:'panel',    label:'Tablero del ventilador',   useQ:'se detiene por falla'},
  {id:'s10', phase:'pre',  z:42, side:-1, kind:'refuge',   label:'Refugio peatonal',         useQ:'rampa con tangentes largas'},
  {id:'s11', phase:'pre',  z:48, side:1,  kind:'board',    label:'Plano de sostenimiento',   useQ:'labor avanzada, labor sostenida'},
  {id:'s12', phase:'pre',  z:53, side:-1, kind:'loose',    label:'Roca suelta',              useQ:'desatado manual'},
  {id:'s13', phase:'pre',  z:58, side:0,  kind:'support',  label:'Fin del sostenimiento',    useQ:'hasta dónde debe instalarse el sostenimiento'},
  {id:'s14', phase:'pre',  z:60, side:0,  kind:'duct',     label:'Extremo de la manga',      useQ:'mangas de ventilación'},
  {id:'s21', phase:'pre',  z:66, side:1,  kind:'guard',    label:'Vigía',                    useQ:'encendido de una tanda'},
  {id:'s15', phase:'pre',  z:71, side:-1, kind:'tacos',    label:'Taladros anteriores',      useQ:'taladros de una voladura anterior'},
  {id:'s16', phase:'pre',  z:74, side:1,  kind:'cartridge',label:'Cartucho cebado',          useQ:'se prepara el cebo'},
  {id:'s17', phase:'pre',  z:77, side:-1, kind:'rod',      label:'Atacador',                 useQ:'atacado (acomodo)'},
  {id:'s18', phase:'pre',  z:80, side:-1, kind:'fuse',     label:'Guía de mecha',            useQ:'longitud mínima de guía'},
  {id:'s19', phase:'pre',  z:80, side:1,  kind:'spool',    label:'Carrete de mecha',         useQ:'quemar 1 metro de mecha lenta'},
  {id:'s20', phase:'pre',  z:81, side:1,  kind:'conn',     label:'Conectores',               useQ:'usar conectores y mecha rápida'},
  {id:'s22', phase:'pre',  z:82, side:-1, kind:'clock',    label:'Cartel de disparos',       useQ:'disparos primarios'},
  /* ---- Después del disparo ---- */
  {id:'p1',  phase:'post', z:56, side:1,  kind:'monitor',  label:'Monitor de gases',         useQ:'volver a ingresar a la labor'},
  {id:'p2',  phase:'post', z:60, side:-1, kind:'wash',     label:'Lavado del frente',        useQ:'recién disparado, ¿qué debe hacerse'},
  {id:'p3',  phase:'post', z:64, side:1,  kind:'loose',    label:'Roca suelta tras el disparo', useQ:'Cuándo deben desatarse'},
  {id:'p4',  phase:'post', z:68, side:0,  kind:'arch',     label:'Arco de seguridad',        useQ:'arcos o bóvedas'},
  {id:'p5',  phase:'post', z:74, side:1,  kind:'misfire',  label:'Tiro fallado',             useQ:'Ante un tiro fallado'},
  {id:'p6',  phase:'post', z:78, side:-1, kind:'misfire2', label:'Carga del tiro fallado',   useQ:'Qué se hace con su carga'}
];
