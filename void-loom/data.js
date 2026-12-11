/* VØID_LOOM · web: contenido compartido (home y páginas de obra) */
const REL='https://github.com/greyframelab/labs/releases/tag/';
const SRC='https://github.com/greyframelab/labs/tree/main/';
const A={rojo:'#FF1A1A',cian:'#00E5FF',ambar:'#FFB000',verde:'#39FF6A',violeta:'#8A2BFF',magenta:'#FF2BD6',blanco:'#F2F0EA'};

const ACTS=[
 {n:'I',key:'world',works:['the-listener','overhead','unreachable','murmullo']},
 {n:'II',key:'body',works:['cortex','rostro']},
 {n:'III',key:'visitor',works:['ojo','semilla']},
 {n:'IV',key:'archive',works:['live']},
];

const WORKS={
 'veil':{t:'VEIL',acc:A.cian,img:'img/veil.jpg',open:'../veil/',rel:'veil-app-latest',src:'veil',live:true,
  en:{kind:'Real-time data installation',line:'The Earth lives inside a veil no one can see. The wind of the Sun is pushing it right now.',score:'Solar wind at L1, live',
   txt:['A satellite 1.5 million kilometres away, between us and the Sun, measures the solar wind every minute: its speed, its density, the direction of its magnetic field. The piece reads those numbers as they arrive and computes with them the real shape of the magnetosphere, the magnetic veil that shields the Earth.',
    'Inside the veil lives the machine we have built: thousands of satellites in low orbit, the GPS constellation and the geostationary ring, 42,164 km from the centre of the Earth. It is the only colour in the room. One engraved line says how far away the veil is right now and when this wind will reach us.',
    'When the field turns south, the veil tears and energy pours towards the poles. When a storm compresses it inside the geostationary ring, the satellites are left outside, exposed, and they start to fail. In calm weather the piece sometimes remembers a real storm, and says so.'],
   q:'Everything we have built lives inside something we cannot see.',
   spec:[['Score','Solar wind at L1, live (NOAA SWPC): speed, density and magnetic field, every minute'],['Image','The magnetopause in its real shape (Shue et al., 1998), torn by the southward field; the orbital machine in cyan'],['Sound','Dark drones synthesised live: the tempo is the speed of the wind, the grains are its protons'],['Format','Projection, dark room, stereo · desktop app'],['Year','2026']]},
  es:{kind:'Instalación de datos en tiempo real',line:'La Tierra vive dentro de un velo que no se ve. El viento del Sol lo empuja ahora mismo.',score:'El viento solar en L1, en directo',
   txt:['Un satélite a 1,5 millones de kilómetros, entre nosotros y el Sol, mide cada minuto el viento solar: su velocidad, su densidad y la dirección de su campo magnético. La pieza lee esos números según llegan y calcula con ellos la forma real de la magnetosfera, el velo magnético que protege la Tierra.',
    'Dentro del velo vive la máquina que hemos construido: miles de satélites en órbita baja, la constelación GPS y el anillo geoestacionario, a 42.164 km del centro de la Tierra. Es el único color de la sala. Una línea grabada dice a qué distancia está el velo ahora mismo y cuándo nos llegará este viento.',
    'Cuando el campo gira al sur, el velo se rasga y la energía entra hacia los polos. Cuando una tormenta lo comprime por dentro del anillo geoestacionario, los satélites quedan fuera, a la intemperie, y empiezan a fallar. En calma, la pieza recuerda a veces una tormenta real, y lo dice.'],
   q:'Todo lo que hemos construido vive dentro de algo que no vemos.',
   spec:[['Partitura','El viento solar en L1, en directo (NOAA SWPC): velocidad, densidad y campo magnético, cada minuto'],['Imagen','La magnetopausa con su forma real (Shue et al., 1998), rasgada por el campo al sur; la máquina orbital en cian'],['Sonido','Drones oscuros sintetizados en vivo: el tempo es la velocidad del viento, los granos son sus protones'],['Formato','Proyección, sala oscura, estéreo · app de escritorio'],['Año','2026']]}},
 'the-listener':{t:'THE LISTENER',acc:A.cian,img:'img/the-listener.jpg',open:'../the-listener/',rel:'the-listener-app-latest',src:'the-listener',live:true,
  en:{kind:'Real-time data installation',line:'A deep-space antenna, revealed point by point by the signals it is receiving right now.',score:'NASA Deep Space Network',
   txt:['A 70-metre antenna at night, pointing exactly where the real one is pointing at this moment. In darkness it is only a silhouette blocking out the stars. Each data packet it receives from a spacecraft lights it up in points.',
    'The signal draws the one who listens. Voyager, Juno, a rover on Mars: the probe writes its name in the sky, and the distance and the light-time — how long ago this signal left — are written in the echo of each pass.',
    'The antenna rotates through the network as the network rotates: Madrid, Goldstone, Canberra. Shots, sound and rhythm come from the link itself.'],
   q:'This signal left a long time ago.',
   spec:[['Score','NASA DSN Now, read every 5 s: azimuth, elevation, spacecraft, distance, data rate, power'],['Image','NASA 3D models of the 70 m and 34 m antennas, articulated like the real ones'],['Sound','Dark ambient synthesised live: sub, bowed metal, one heartbeat per packet'],['Format','Projection, dark room, stereo · desktop app'],['Year','2026']]},
  es:{kind:'Instalación de datos en tiempo real',line:'Una antena de espacio profundo que se revela, punto a punto, con las señales que está recibiendo ahora mismo.',score:'NASA Deep Space Network',
   txt:['Una antena de 70 metros, de noche, apuntando exactamente adonde apunta la real en este momento. A oscuras es solo una silueta que tapa las estrellas. Cada paquete de datos que recibe de una nave la enciende en puntos.',
    'La señal dibuja a quien escucha. Voyager, Juno, un rover en Marte: la sonda escribe su nombre en el cielo, y la distancia y el tiempo de luz — hace cuánto salió esta señal — se escriben en el eco de cada vuelta.',
    'La antena rota por la red como rota la red: Madrid, Goldstone, Canberra. Planos, sonido y ritmo salen del propio enlace.'],
   q:'Esta señal salió hace mucho tiempo.',
   spec:[['Partitura','NASA DSN Now, leída cada 5 s: azimut, elevación, nave, distancia, velocidad de datos, potencia'],['Imagen','Modelos 3D de la NASA de las antenas de 70 m y 34 m, articulados como las reales'],['Sonido','Dark ambient sintetizado en vivo: sub, metal frotado, un latido por paquete'],['Formato','Proyección, sala oscura, estéreo · app de escritorio'],['Año','2026']]}},

 'overhead':{t:'OVERHEAD',acc:A.ambar,img:'img/overhead.jpg',open:'../overhead/',rel:'overhead-app-latest',src:'overhead',live:true,
  en:{kind:'Real-time data installation',line:'The machines passing over the room right now, and who they belong to.',score:'CelesTrak · SATCAT',
   txt:['For a hundred thousand years the sky was the one thing we all shared. In six years some ten thousand machines have been placed above it, almost all of them owned by one company, and the industry calls them constellations.',
    'OVERHEAD is a continuous vigil. The camera follows the real satellite passing highest over the room at each moment. When a lit one crosses straight overhead, it is shown up close, with the real flash of the sun on its panels. Twice an hour, it counts them. On the hour, every machine takes the colour of its owner and everything that is not one owner goes dark.',
    '“Overhead” means above you. It also means the cost you do not see.'],
   q:'The stars had no owner.',
   spec:[['Score','Every active satellite from CelesTrak, propagated with SGP4; owners and launch dates from SATCAT'],['Moments','Vigil · The object · The count (:20, :40) · The owner (on the hour)'],['Sound','Drones synthesised live; each lit satellite crossing the room is a Doppler pass'],['Format','Projection, dark room, stereo · diptych with UNREACHABLE · desktop app'],['Year','2026']]},
  es:{kind:'Instalación de datos en tiempo real',line:'Las máquinas que pasan ahora mismo sobre la sala, y de quién son.',score:'CelesTrak · SATCAT',
   txt:['Durante cien mil años el cielo fue lo único que compartimos todos. En seis años se han colocado encima unas diez mil máquinas, casi todas de un solo dueño, y la industria las llama constelaciones.',
    'OVERHEAD es una vigilia continua. La cámara sigue al satélite real que pasa más alto sobre la sala en cada momento. Cuando uno iluminado cruza por la vertical, se ve de cerca, con el destello real del sol en sus paneles. Dos veces por hora, los cuenta. En punto, cada máquina toma el color de su dueño y se apaga todo lo que no es de un solo dueño.',
    '“Overhead” significa encima de ti. También el coste que no se ve.'],
   q:'Las estrellas no tenían dueño.',
   spec:[['Partitura','Todos los satélites activos de CelesTrak, propagados con SGP4; dueños y lanzamientos del SATCAT'],['Momentos','Vigilia · El objeto · La cuenta (:20, :40) · El dueño (en punto)'],['Sonido','Drones sintetizados en vivo; cada satélite iluminado que cruza la sala es un paso Doppler'],['Formato','Proyección, sala oscura, estéreo · díptico con UNREACHABLE · app de escritorio'],['Año','2026']]}},

 'unreachable':{t:'UNREACHABLE',acc:A.rojo,img:'img/unreachable.jpg',open:'../unreachable/',rel:'unreachable-app-latest',src:'unreachable',live:true,
  en:{kind:'Real-time data installation · museum piece',line:'Every beam of light is an internet network that has just disappeared. Now.',score:'RIPE RIS Live · IODA',
   txt:['The internet is a physical territory. UNREACHABLE raises the whole IPv4 address space as a terrain of black lacquer and ash: where networks are dense there are mountains, where addresses are empty there are valleys. A single silver thread, a Hilbert curve, runs through every address in order.',
    'Every route withdrawn live from RIPE RIS Live cuts the thread at its exact place. The large ones fire a vertical beam that lights the terrain around it and crosses the air of the room; its real name and address block appear at its foot and fade with it. Each beam sounds at the very instant it rises. What was lost during the day stays as ash and craters. When a whole country drops off the network (IODA), its stretch of thread burns red.',
    'Every ten minutes the piece teaches its rule again: the thread draws itself across the whole internet, breaks, and the camera descends to the cut. Next to each beam, the name of the network and the exact time of the cut are engraved in the air; above, the machine writes short lines built from the live data. The shots are never the same: the data decides where to look.'],
   q:'Somewhere, right now, a part of the world cannot be reached.',
   spec:[['Score','BGP announcements and withdrawals from RIPE RIS Live; country outages from IODA'],['Image','IPv4 space as relief (Hilbert curve), black lacquer and ash, volumetric light; red only for a fallen country'],['Sound','Minimal dark ambient; one cut, one sound'],['Format','Projection, dark room, stereo · desktop app · wall text'],['Year','2026']]},
  es:{kind:'Instalación de datos en tiempo real · pieza de museo',line:'Cada haz de luz es una red de internet que acaba de desaparecer. Ahora.',score:'RIPE RIS Live · IODA',
   txt:['Internet es un territorio físico. UNREACHABLE levanta todo el espacio de direcciones IPv4 como un terreno de laca negra y ceniza: donde las redes son densas hay montañas, donde las direcciones están vacías, valles. Un único hilo de plata, una curva de Hilbert, recorre todas las direcciones en orden.',
    'Cada ruta retirada en directo en RIPE RIS Live corta el hilo en su sitio exacto. Las grandes lanzan un haz vertical que ilumina el terreno a su alrededor y atraviesa el aire de la sala; a su pie aparecen el nombre real de la red y su bloque de direcciones, que se apagan con él. Cada haz suena en el instante exacto en que sale. Lo perdido durante el día queda como ceniza y cráteres. Cuando un país entero cae de la red (IODA), su tramo de hilo arde en rojo.',
    'Cada diez minutos la pieza vuelve a enseñar su regla: el hilo se dibuja recorriendo todo internet, se corta y la cámara baja al corte. Junto a cada haz quedan grabados en el aire el nombre de la red y la hora exacta del corte; arriba, la máquina escribe frases breves hechas con el dato en vivo. Los planos nunca se repiten: el dato decide dónde mirar.'],
   q:'En algún lugar, ahora mismo, una parte del mundo no se puede alcanzar.',
   spec:[['Partitura','Anuncios y retiradas BGP de RIPE RIS Live; apagones por país de IODA'],['Imagen','Espacio IPv4 en relieve (curva de Hilbert), laca negra y ceniza, luz volumétrica; rojo solo para un país caído'],['Sonido','Dark ambient minimalista; un corte, un sonido'],['Formato','Proyección, sala oscura, estéreo · app de escritorio · cartela'],['Año','2026']]}},

 'ledger':{t:'LEDGER',acc:A.ambar,img:'img/ledger.jpg',open:'../ledger/',rel:'ledger-app-latest',src:'ledger',live:true,
  en:{kind:'Real-time data installation',line:'A city no one governs, built with the money of strangers.',score:'Bitcoin network, live',
   txt:['Every few seconds, strangers all over the world move money between each other, and the Bitcoin network writes it down in a public ledger. The piece reads that ledger as it happens and turns it into a city: a canyon of towers at night, in the rain.',
    'Every transaction that enters the network lights a window and is written in neon: its amount in bitcoin and a fragment of its fingerprint. The largest ones claim the camera. Nothing on the signs is invented.',
    'Roughly every ten minutes the network closes a block. Then the great sign that crosses the street changes its number, a whole new floor of the city lights up at once and the room shakes.'],
   q:'Everything that glows here is happening now.',
   spec:[['Score','The Bitcoin network, live (mempool.space): every transaction and every block'],['Image','A megacity canyon in the rain; the data written in neon, a new floor for every block'],['Sound','Dark ambient synthesised live: drones, one low pulse per bar, one grain per transaction, an impact per block'],['Format','Projection, dark room, stereo · desktop app'],['Year','2026']]},
  es:{kind:'Instalación de datos en tiempo real',line:'Una ciudad que nadie gobierna, levantada con el dinero de desconocidos.',score:'La red de Bitcoin, en directo',
   txt:['Cada pocos segundos, desconocidos de todo el mundo se mueven dinero entre ellos, y la red de Bitcoin lo anota en un libro público. La pieza lee ese libro mientras se escribe y lo convierte en una ciudad: un cañón de torres de noche, bajo la lluvia.',
    'Cada transacción que entra en la red enciende una ventana y se escribe en neón: su importe en bitcoin y un trozo de su huella. Las más grandes reclaman la cámara. Nada de lo que dicen los carteles es inventado.',
    'Más o menos cada diez minutos la red cierra un bloque. Entonces el gran cartel que cruza la calle cambia de número, una planta entera de la ciudad se enciende a la vez y la sala tiembla.'],
   q:'Todo lo que brilla aquí está ocurriendo ahora.',
   spec:[['Partitura','La red de Bitcoin en directo (mempool.space): cada transacción y cada bloque'],['Imagen','Un cañón de megaciudad bajo la lluvia; el dato escrito en neón, una planta nueva por cada bloque'],['Sonido','Dark ambient sintetizado en vivo: drones, un pulso grave por compás, un grano por transacción, un impacto por bloque'],['Formato','Proyección, sala oscura, estéreo · app de escritorio'],['Año','2026']]}},

 'unvisited':{t:'UNVISITED',acc:A.rojo,img:'img/unvisited.jpg',open:'../unvisited/',rel:'unvisited-app-latest',src:'unvisited',live:true,
  en:{kind:'Real-time data installation',line:'Every second, hundreds of places are born on the internet. Almost none will ever be visited.',score:'Certificate Transparency',
   txt:['Every new website receives a certificate, and every certificate is published in open logs. Hundreds arrive every second, from everywhere. Almost none of those places will ever have a visitor.',
    'An automatic curator reads the certificates as they arrive and, every second or two, chooses one. The piece raises it as a room and a LiDAR scanner measures it; its name is engraved on the floor. Under the building runs the register of everything that arrives.',
    'Names that imitate a brand are the impostor: the room burns red and the machine stops to write, in light on the floor, what it has seen. Every minute or so it writes again, short lines made from the live data. The oldest rooms are taken down to make space for the new ones.'],
   q:'You may be the only visitor they get.',
   spec:[['Score','Certificate Transparency logs: TLS certificates issued worldwide, live'],['Image','Architecture as a LiDAR point cloud swept by a laser sheet, names engraved on a reflective floor; red only for the impostor'],['Sound','Dark drones and a slow broken pulse synthesised live; one event per chosen room'],['Format','Projection, dark room, stereo · desktop app'],['Year','2026']]},
  es:{kind:'Instalación de datos en tiempo real',line:'Cada segundo nacen cientos de lugares en internet. Casi ninguno será visitado.',score:'Certificate Transparency',
   txt:['Cada web nueva recibe un certificado, y cada certificado se publica en registros abiertos. Llegan cientos por segundo, de todas partes. Casi ninguno de esos lugares tendrá nunca una visita.',
    'Un comisario automático lee los certificados que llegan y, cada uno o dos segundos, elige uno. La pieza lo levanta como una sala y un escáner LiDAR la mide; el nombre queda grabado en el suelo. Bajo el edificio corre el registro de todo lo que llega.',
    'Los nombres que imitan a una marca son el impostor: la sala arde en rojo y la máquina se detiene a escribir, con luz sobre el suelo, lo que ha visto. Cada minuto, más o menos, vuelve a escribir frases breves hechas con el dato en vivo. Las salas más viejas se desmontan para dejar sitio a las nuevas.'],
   q:'Usted, quizá, es el único visitante.',
   spec:[['Partitura','Registros de Certificate Transparency: certificados TLS emitidos en todo el mundo, en vivo'],['Imagen','Arquitectura en nube de puntos LiDAR barrida por una lámina láser, nombres grabados en un suelo que refleja; rojo solo para el impostor'],['Sonido','Drones oscuros y un pulso lento y quebrado sintetizados en vivo; un evento por cada sala elegida'],['Formato','Proyección, sala oscura, estéreo · app de escritorio'],['Año','2026']]}},

 'murmullo':{t:'MURMULLO',acc:A.ambar,img:'img/murmullo.jpg',open:'../murmullo/',rel:'murmullo-app-latest',src:'murmullo',live:true,
  en:{kind:'Real-time data installation',line:'Everyone is writing on the same stone at once.',score:'Wikipedia, every edit',
   txt:['A territory of obsidian with no edges, lost in the dark. Every edit made to Wikipedia, in any language, anywhere in the world, is carved into it as it happens.',
    'Each human edit is cut letter by letter as its language, its sign and its size. Bots leave smaller, repeated marks, in perfect time. An edit war cracks the stone. The rhythm is written by the world; the form, four acts per pass, by the piece.',
    'At the end of each pass the machine writes what just happened: how many people wrote this, in how many languages, in the last few seconds. Only when it is live. The work does not lie.'],
   q:'618 edits in 25 languages, in the last 34 seconds.',
   spec:[['Score','Wikimedia EventStreams, recentchange: 20–50 events per second, 24 hours a day'],['Image','Obsidian carved by the data; seven camera planes, one language followed per pass'],['Sound','NADIR: dark ambient, or RHYTHM: IDM written by the edits'],['Format','Projection, dark room, stereo · first room of PARTITURA · desktop app'],['Year','2026']]},
  es:{kind:'Instalación de datos en tiempo real',line:'Todo el mundo escribe a la vez en la misma piedra.',score:'Wikipedia, cada edición',
   txt:['Un territorio de obsidiana sin bordes, que se pierde en la oscuridad. Cada edición que se hace en Wikipedia, en cualquier idioma y en cualquier lugar del mundo, se talla en ella mientras ocurre.',
    'Cada edición humana se corta letra a letra como su idioma, su signo y sus bytes. Los bots dejan marcas más pequeñas y repetidas, a tiempo exacto. Una guerra de ediciones agrieta la piedra. El ritmo lo escribe el mundo; la forma, cuatro actos por vuelta, la pone la pieza.',
    'Al final de cada vuelta la máquina escribe lo que acaba de pasar: cuánta gente escribió esto, en cuántos idiomas, en los últimos segundos. Solo cuando es en vivo. La obra no miente.'],
   q:'618 ediciones en 25 idiomas, en los últimos 34 segundos.',
   spec:[['Partitura','Wikimedia EventStreams, recentchange: 20–50 eventos por segundo, las 24 horas'],['Imagen','Obsidiana tallada por el dato; siete planos, un idioma seguido por vuelta'],['Sonido','NADIR: dark ambient, o RITMO: IDM escrito por las ediciones'],['Formato','Proyección, sala oscura, estéreo · primera sala de PARTITURA · app de escritorio'],['Año','2026']]}},

 'cortex':{t:'CÓRTEX',acc:A.cian,img:'img/cortex.jpg',open:'../cortex/',rel:'cortex-app-latest',src:'cortex',
  en:{kind:'Audiovisual instrument',line:'A brain made of neurons that plays a real night of sleep as its score.',score:'Sleep EEG, 8.5 hours',
   txt:['A brain built from thousands of neurons, projected in a dark room, playing its own sound. Its score is a whole night of real sleep: the electroencephalogram of a healthy person, eight and a half hours long.',
    'What sounds, what lights up in the cortex and where the camera travels all come from that same night. No pass repeats.',
    'When the room is empty, the brain sleeps. Clap, speak or sing and it wakes: it hears you in the temporal lobe, answers you in another region, and if the room gets loud enough, it tears open and the camera travels inside.'],
   q:'It sleeps until the room plays it.',
   spec:[['Score','CAP Sleep Database n16 (PhysioNet): 7,666 clean segments of one night'],['Modes','Autoplay · Public (microphone) · Performer (Pioneer DDJ-200)'],['Sound','Physical voices, modal metal and IDM, synthesised live'],['Format','Projection, dark room, microphone, stereo · desktop app'],['Year','2026']]},
  es:{kind:'Instrumento audiovisual',line:'Un cerebro hecho de neuronas que toca como partitura una noche real de sueño.',score:'EEG de sueño, 8,5 horas',
   txt:['Un cerebro construido con miles de neuronas, proyectado en una sala oscura, que toca su propio sonido. Su partitura es una noche entera de sueño real: el electroencefalograma de una persona sana, de ocho horas y media.',
    'Lo que suena, lo que se enciende en la corteza y por dónde viaja la cámara sale de esa misma noche. Ningún pase se repite.',
    'Con la sala vacía, el cerebro duerme. Da una palmada, habla o canta y despierta: te oye en el lóbulo temporal, te contesta desde otra región y, si la sala suena lo bastante fuerte, se desgarra y la cámara viaja dentro.'],
   q:'Duerme hasta que la sala lo toca.',
   spec:[['Partitura','CAP Sleep Database n16 (PhysioNet): 7.666 tramos limpios de una noche'],['Modos','Autoplay · Público (micrófono) · Intérprete (Pioneer DDJ-200)'],['Sonido','Voces físicas, metal modal e IDM, sintetizados en vivo'],['Formato','Proyección, sala oscura, micrófono, estéreo · app de escritorio'],['Año','2026']]}},

 'rostro':{t:'ROSTRO',acc:A.magenta,img:'img/rostro.jpg',open:'../rostro/',rel:'rostro-app-latest',src:'rostro',
  en:{kind:'Projected sculpture · Interactive',line:'A giant head of black lacquer that cannot stop feeling.',score:'42 expressions, its own sound',
   txt:['A giant human head in black lacquer, projected in a dark room, contorting through the whole range of human emotion to the rhythm of its own sound. Fear, rage, scream, panic, laughter — and then tenderness, gratitude, light.',
    'Each change of expression is a blow to the matter: the skull stretches, the face swells and sometimes melts, everything rebounds. It never returns to neutral.',
    'In ESPEJO mode it watches whoever stands in front of it, copies their face and takes it to the extreme.'],
   q:'It copies your face and takes it further than you would.',
   spec:[['Score','A seed decides tempo, accent, root and the emotional arc of each pass'],['Modes','Automatic (continuous pass through all expressions) · Manual · ESPEJO (mirror)'],['Image','ICT-FaceKit head model (MIT), black lacquer, code and vector views'],['Format','Projection, dark room, camera, stereo · desktop app'],['Year','2026']]},
  es:{kind:'Escultura proyectada · Interactiva',line:'Una cabeza gigante de laca negra que no puede dejar de sentir.',score:'42 expresiones, su propio sonido',
   txt:['Una cabeza humana gigante de laca negra, proyectada en una sala oscura, que se contorsiona por todo el rango de la emoción humana al ritmo de su propio sonido. Miedo, furia, grito, pánico, risa — y después ternura, gratitud, luz.',
    'Cada cambio de expresión es un golpe en la materia: el cráneo se estira, la cara se hincha y a veces se derrite, todo rebota. Nunca vuelve a neutro.',
    'En el modo ESPEJO mira a quien tiene delante, copia su cara y la lleva al extremo.'],
   q:'Copia tu cara y la lleva más lejos de lo que tú la llevarías.',
   spec:[['Partitura','Una semilla decide tempo, acento, raíz y el arco emocional de cada pase'],['Modos','Automático (paso continuo por todas las expresiones) · Manual · ESPEJO'],['Imagen','Modelo de cabeza ICT-FaceKit (MIT), laca negra, vistas código y vectores'],['Formato','Proyección, sala oscura, cámara, estéreo · app de escritorio'],['Año','2026']]}},

 'ojo':{t:'OJO',acc:A.verde,img:'img/ojo.jpg',open:'../ojo/',rel:'ojo-app-latest',src:'ojo',
  en:{kind:'Interactive installation',line:'You, projected on the wall as a machine sees you.',score:'The visitor, through a camera',
   txt:['The camera in the room, projected on the wall as an artificial intelligence sees it, in real time. It detects you, follows you with its gaze and knows when you look back.',
    'Depth, edges, optical flow, attention, neurons, memory: each mode is real computer vision, computed on the graphics card from the image of whoever is in front of it. In one of them it writes you with its own source code.',
    'Nothing leaves the machine and nothing is kept. It only looks.'],
   q:'The machine is looking at you.',
   spec:[['Score','The visitor, through a webcam; processed locally, never stored or sent'],['Modes','Depth · Edges · Flow · Code · Attention · Neurons · Memory · Mesh · Objects · Input'],['Format','Projection, dark room, camera · desktop app · optional layer in LIVE'],['Year','2026']]},
  es:{kind:'Instalación interactiva',line:'Tú, proyectado en la pared tal como te ve una máquina.',score:'El visitante, a través de una cámara',
   txt:['La cámara de la sala, proyectada en la pared tal como la ve una inteligencia artificial, en tiempo real. Te detecta, te sigue con la mirada y sabe cuándo la miras.',
    'Profundidad, bordes, flujo óptico, atención, neuronas, memoria: cada modo es visión por ordenador real, calculada en la gráfica sobre la imagen de quien tiene delante. En uno de ellos te escribe con su propio código fuente.',
    'Nada sale de la máquina y nada se guarda. Solo mira.'],
   q:'La máquina te está mirando.',
   spec:[['Partitura','El visitante, por webcam; se procesa en local, nunca se guarda ni se envía'],['Modos','Profundidad · Bordes · Flujo · Código · Atención · Neuronas · Memoria · Malla · Objetos · Entrada'],['Formato','Proyección, sala oscura, cámara · app de escritorio · capa opcional en LIVE'],['Año','2026']]}},

 'semilla':{t:'SEMILLA',acc:A.violeta,img:'img/semilla.jpg',open:'../semilla/',rel:'semilla-app-latest',src:'semilla',
  en:{kind:'Real-time abstract generator',line:'Say a word. It becomes matter, light and sound.',score:'A spoken word',
   txt:['An infinite abstract painting made in real time by the machine. Black matter — lacquer, obsidian, dark chrome, velvet — that is born, breaks and dissolves in four acts.',
    'When someone in the room says a word, the work is born from it. Its meaning chooses the form, the light, the accent and the sound; its syllables write the rhythm, and the drone sings its vowels. The word is projected for an instant, so the visitor knows the piece is theirs, and then it is gone.',
    'The same character, never the same piece. The seed is the word and the instant.'],
   q:'Each piece exists only once.',
   spec:[['Score','A spoken word (or the room\'s silence, in automatic mode); the word is never stored'],['Modes','Automatic · Public (voice) · Manual'],['Image','Raymarched on the GPU: eight families of form, four materials'],['Format','Projection, dark room, microphone, stereo · desktop app'],['Year','2026']]},
  es:{kind:'Generador abstracto en tiempo real',line:'Di una palabra. Se vuelve materia, luz y sonido.',score:'Una palabra dicha',
   txt:['Una pintura abstracta infinita hecha en tiempo real por la máquina. Materia negra — laca, obsidiana, cromo oscuro, terciopelo — que nace, se rompe y se disuelve en cuatro actos.',
    'Cuando alguien en la sala dice una palabra, la obra nace de ella. Su significado elige la forma, la luz, el acento y el sonido; sus sílabas escriben el ritmo y el dron canta sus vocales. La palabra se proyecta un instante, para que el visitante sepa que la pieza es suya, y luego desaparece.',
    'El mismo carácter, nunca la misma pieza. La semilla es la palabra y el instante.'],
   q:'Cada pieza existe una sola vez.',
   spec:[['Partitura','Una palabra dicha (o el silencio de la sala, en automático); la palabra nunca se guarda'],['Modos','Automático · Público (voz) · Manual'],['Imagen','Raymarching en la GPU: ocho familias de forma, cuatro materiales'],['Formato','Proyección, sala oscura, micrófono, estéreo · app de escritorio'],['Año','2026']]}},

 'daemon':{t:'DAEMON',acc:A.cian,img:'img/daemon.jpg',open:'../daemon/',rel:'daemon-app-latest',src:'daemon',
  en:{kind:'Generative instrument for live performance',line:'A machine that composes without end. A performer can play on top of it, or leave it alone.',score:'Its own rules, rewritten every section',
   txt:['DAEMON composes music forever, in real time. It moves between three worlds: NOISE, a slow mass of drones and textures; GLITCH, broken breakcore at full speed; MONOLITH, heavy, cinematic and without melody. Each section is written and rendered a few seconds before you hear it, and is never repeated.',
    'Every section chooses its own kit and its own palette from a bank of 259 real sounds: fourteen kinds of kick drum, ten snares, synthesisers, orchestral strings and brass, metals and skins. Each hit varies slightly in tuning, dynamics and brightness, so no two hits are the same.',
    'On stage it is an instrument. A performer can play on top of it with a DJ controller or any MIDI keyboard: change world, break a section, stop the tape, drop an impact or play drums with the kit that is sounding. On screen, every track shows which instrument is playing and its real waveform.'],
   q:'The music does not exist until the machine decides it.',
   spec:[['Score','Generative, rewritten every section · three worlds: NOISE, GLITCH, MONOLITH'],['Sound','259 real sounds: synthesisers from Surge XT, orchestra and percussion from VSCO 2 CE (Versilian Studios), breaks, basses and drones from Freesound (CC0), real rooms'],['Performance','Keyboard, DDJ-200 or any MIDI keyboard · it also runs alone'],['Format','Concert or dark room, projection, stereo · desktop app, offline'],['Year','2026']]},
  es:{kind:'Instrumento generativo para directo',line:'Una máquina que compone sin fin. Se puede tocar encima de ella o dejarla sola.',score:'Sus propias reglas, reescritas en cada sección',
   txt:['DAEMON compone música sin fin, en tiempo real. Se mueve entre tres mundos: NOISE, una masa lenta de drones y texturas; GLITCH, breakcore roto a toda velocidad; MONOLITH, pesado, cinematográfico y sin melodía. Cada sección se escribe y se renderiza unos segundos antes de oírse, y nunca se repite.',
    'Cada sección elige su kit y su paleta de un banco de 259 sonidos reales: catorce tipos de bombo, diez cajas, sintetizadores, cuerdas y metales de orquesta, metales y pieles. Cada golpe cambia un poco de afinación, de dinámica y de brillo, así que no hay dos golpes iguales.',
    'En el escenario es un instrumento. Se toca por encima con un controlador de DJ o cualquier teclado MIDI: cambiar de mundo, romper una sección, parar la cinta, lanzar un impacto o tocar batería con el kit que suena. En pantalla, cada pista muestra qué instrumento suena y su forma de onda real.'],
   q:'La música no existe hasta que la máquina la decide.',
   spec:[['Partitura','Generativa, reescrita en cada sección · tres mundos: NOISE, GLITCH, MONOLITH'],['Sonido','259 sonidos reales: sintetizadores de Surge XT, orquesta y percusión de VSCO 2 CE (Versilian Studios), breaks, bajos y drones de Freesound (CC0), salas reales'],['Directo','Teclado, DDJ-200 o cualquier teclado MIDI · también funciona sola'],['Formato','Concierto o sala oscura, proyección, estéreo · app de escritorio, sin conexión'],['Año','2026']]}},
 'live':{t:'VØID_LOOM LIVE',acc:A.blanco,img:'img/live.jpg',open:'../live/',rel:'live-app-latest',src:'live',
  en:{kind:'Continuous audiovisual installation',line:'Eighteen generative pieces, from black to black, forever.',score:'The machine\'s own archive',
   txt:['A series of eighteen generative pieces that run in an endless loop in a dark room, each one shown from black to black. They are not videos: every piece is rendered live at the projector\'s resolution, from the same score as its sound.',
    'In IMPERMANENCE mode no projection is ever the same — image and sound are rebuilt from their scores on every pass. NADIR replaces the rhythm with a deep, cinematic drone, different for each piece.',
    'With OJO switched on, the room reacts to whoever enters: empty, it dreams; when someone walks in, it looks at them.'],
   q:'An archive that breathes on its own.',
   spec:[['Score','The series itself: 18 pieces with their own scores'],['Audio','Recorded · Synthesis (impermanence) · Ambient NADIR'],['Format','Continuous installation, dark room, projection, stereo · optional OJO · desktop app, offline'],['Year','2026']]},
  es:{kind:'Instalación audiovisual continua',line:'Dieciocho piezas generativas, de negro a negro, sin fin.',score:'El archivo de la propia máquina',
   txt:['Una serie de dieciocho piezas generativas que corren en bucle infinito en una sala oscura, cada una de negro a negro. No son vídeos: cada pieza se dibuja en vivo a la resolución del proyector, con la misma partitura que su sonido.',
    'En el modo IMPERMANENCIA ninguna proyección es igual: imagen y sonido se reconstruyen desde sus partituras en cada pase. NADIR cambia el ritmo por un dron grave y cinematográfico, distinto para cada pieza.',
    'Con OJO activado, la sala reacciona a quien entra: vacía, sueña; cuando alguien entra, lo mira.'],
   q:'Un archivo que respira solo.',
   spec:[['Partitura','La propia serie: 18 piezas con sus partituras'],['Audio','Grabado · Síntesis (impermanencia) · Ambient NADIR'],['Formato','Instalación continua, sala oscura, proyección, estéreo · OJO opcional · app de escritorio, sin conexión'],['Año','2026']]}},
};

const GAL={"daemon": 3, "veil": 3, "ledger": 3, "unvisited": 3, "the-listener": 3, "overhead": 3, "unreachable": 3, "murmullo": 3, "cortex": 3, "rostro": 3, "ojo": 3, "semilla": 3, "live": 3};

const NEXT=[
 {t:'LÍTICA',en:['A black mass that fractures with every real earthquake; the depth of the quake is the pitch. Most of the time, nothing. The absence is also the work.','USGS, every minute · scored'],
  es:['Una masa negra que se fractura con cada sismo real; la profundidad del sismo es el tono. La mayor parte del tiempo, nada. La ausencia también es la obra.','USGS, cada minuto · en partitura']},
 {t:'PULSO',en:['The rooms listen to each other. An earthquake silences the others for two seconds; when someone walks in, the world lowers its voice. One organism, not six screens.','Local bus between works · designed'],
  es:['Las salas se escuchan entre ellas. Un sismo deja a las demás dos segundos en silencio; cuando alguien entra, el mundo baja la voz. Un organismo, no seis pantallas.','Bus local entre obras · diseñado']},
];

const SERIES=[['lab-26-masa','Masa'],['lab-27-estratos','Estratos'],['lab-28-eco','Eco'],['lab-29-teseracto','Teseracto'],['lab-30-campo','Campo'],['lab-31-grieta','Grieta'],['lab-32-cimatica','Cimática'],['lab-33-escarcha','Escarcha'],['lab-34-horizonte','Horizonte'],['lab-36-engranaje','Engranaje'],['lab-37-tokamak','Tokamak'],['lab-38-ciudad','Ciudad'],['lab-39-espejos','Espejos'],['lab-40-pliegue','Pliegue'],['lab-41-anillo','Anillo'],['lab-42-orbitas','Órbitas'],['lab-43-estrella','Estrella'],['lab-44-surco','Surco']];

const RELEASES=[
 ['2026-12-06','daemon','DAEMON'], ['2026-12-06','veil','VEIL'], ['2026-12-05','ledger','LEDGER'], ['2026-12-04','unvisited','UNVISITED'], ['2026-12-04','unreachable','UNREACHABLE'],['2026-11-29','overhead','OVERHEAD'],['2026-11-28','the-listener','THE LISTENER'],
 ['2026-11-28','semilla','SEMILLA'],['2026-11-28','murmullo','MURMULLO'],['2026-11-28','rostro','ROSTRO'],['2026-11-28','cortex','CÓRTEX'],
 ['2026-11-20','ojo','OJO'],['2026-11-16','live','VØID_LOOM LIVE'],
];


/* EN LA SALA: lo que vive el público, obra por obra */
const ROOM={
 'veil':{
  en:{see:'A colossal translucent veil, folded like silk and lit by the Sun, holding back a rain of light; inside it, the dark Earth with its cities and a thin cyan ring of machines.',visit:'You stand inside the shield of the planet while the real wind of this minute pushes against it; when a storm comes, the veil tears and the machines are left outside.',sound:'Dark drones that breathe with the veil; the tempo is the speed of the wind, a grain of metal for every proton, an impact when the field turns south.',phys:'Dark room · large projection · stereo.',dig:'Solar wind at L1, live (NOAA SWPC) · the real shape of the magnetopause · an automatic director chooses the shots.',uniq:'The distance between us and the wind of the Sun, measured this minute.'},
  es:{see:'Un velo colosal y translúcido, plegado como seda y encendido por el Sol, que contiene una lluvia de luz; dentro, la Tierra oscura con sus ciudades y un anillo cian de máquinas.',visit:'Estás dentro del escudo del planeta mientras el viento real de este minuto lo empuja; cuando llega una tormenta, el velo se rasga y las máquinas quedan fuera.',sound:'Drones oscuros que respiran con el velo; el tempo es la velocidad del viento, un grano de metal por cada protón, un impacto cuando el campo gira al sur.',phys:'Sala oscura · gran proyección · estéreo.',dig:'Viento solar en L1, en directo (NOAA SWPC) · la forma real de la magnetopausa · un director automático decide los planos.',uniq:'La distancia entre nosotros y el viento del Sol, medida en este minuto.'}},
 'ledger':{
  en:{see:'A canyon of towers at night, in the rain, where every lit sign is a real Bitcoin transaction: its amount and its fingerprint in neon.',visit:'You stand in the street of a city that grows while you watch; when the network closes a block, a whole floor lights up and the room shakes.',sound:'Dark drones and a slow low pulse; every transaction falls like a grain of rain, every block lands as an impact.',phys:'Dark room · large projection · stereo.',dig:'Bitcoin network live (mempool.space) · an automatic director chooses the shots.',uniq:'A city made only of money moving between strangers, right now.'},
  es:{see:'Un cañón de torres de noche, bajo la lluvia, donde cada cartel encendido es una transacción real de Bitcoin: su importe y su huella en neón.',visit:'Estás en la calle de una ciudad que crece mientras la miras; cuando la red cierra un bloque, una planta entera se enciende y la sala tiembla.',sound:'Drones oscuros y un pulso grave y lento; cada transacción cae como una gota de lluvia, cada bloque como un impacto.',phys:'Sala oscura · gran proyección · estéreo.',dig:'Red de Bitcoin en directo (mempool.space) · un director automático decide los planos.',uniq:'Una ciudad hecha solo de dinero que se mueve entre desconocidos, ahora mismo.'}},
 'unvisited':{
  en:{see:'Rooms raised from real website names, measured by a laser scanner as a cloud of points, names engraved on the floor. When an impostor appears, everything turns red and the machine writes.',visit:'You watch places being born on the internet as you stand there; for some of them, you are the only visitor they will ever have.',sound:'Dark drones and a slow, broken pulse; each chosen room lands as an event, the impostor as a low alarm.',phys:'Dark room · large projection · stereo.',dig:'Live Certificate Transparency logs · an automatic curator chooses what to build.',uniq:'An architecture made only of places nobody visits.'},
  es:{see:'Salas levantadas con nombres reales de webs, medidas por un escáner láser como nube de puntos, con el nombre grabado en el suelo. Cuando aparece un impostor, todo se vuelve rojo y la máquina escribe.',visit:'Ves nacer lugares en internet mientras estás ahí; para algunos, serás la única visita que tendrán.',sound:'Drones oscuros y un pulso lento y quebrado; cada sala elegida cae como un evento, el impostor como una alarma grave.',phys:'Sala oscura · gran proyección · estéreo.',dig:'Registros de Certificate Transparency en vivo · un comisario automático elige qué construir.',uniq:'Una arquitectura hecha solo de lugares que nadie visita.'}},
 'the-listener':{
  en:{see:'A 70-metre antenna drawn in points of light against the stars, on one large wall.',visit:'You stand under the antenna in darkness. It appears only when a real signal arrives, and the room tells you how long ago that signal left.',sound:'A low drone and one heartbeat per data packet. Silence, then the spacecraft writes its name in the sky.',phys:'Dark room · one large projection · stereo speakers.',dig:'Live NASA Deep Space Network feed · real 3D antenna models · sound synthesised in real time.',uniq:'It lights up only when deep space is actually talking.'},
  es:{see:'Una antena de 70 metros dibujada en puntos de luz contra las estrellas, en una gran pared.',visit:'Estás bajo la antena, a oscuras. Solo aparece cuando llega una señal real, y la sala te dice hace cuánto salió esa señal.',sound:'Un dron grave y un latido por cada paquete de datos. Silencio, y la nave escribe su nombre en el cielo.',phys:'Sala oscura · una gran proyección · altavoces estéreo.',dig:'Feed en vivo de la NASA Deep Space Network · modelos 3D reales de las antenas · sonido sintetizado en tiempo real.',uniq:'Solo se enciende cuando el espacio profundo habla de verdad.'}},
 'overhead':{
  en:{see:'The Earth at night from orbit, and the real satellite passing highest over the building.',visit:'You look at what is above the room right now. Twice an hour it counts them; on the hour, every machine takes the colour of its owner.',sound:'Deep drones. Each lit satellite crossing the sky is a Doppler pass through the room.',phys:'Dark room · large projection · stereo.',dig:'Every active satellite, propagated live from public orbital data.',uniq:'Its timetable is the sky’s.'},
  es:{see:'La Tierra de noche desde la órbita, y el satélite real que pasa más alto sobre el edificio.',visit:'Miras lo que hay encima de la sala ahora mismo. Dos veces por hora los cuenta; en punto, cada máquina toma el color de su dueño.',sound:'Drones graves. Cada satélite iluminado que cruza el cielo es un paso Doppler por la sala.',phys:'Sala oscura · gran proyección · estéreo.',dig:'Todos los satélites activos, propagados en vivo desde datos orbitales públicos.',uniq:'Su horario es el del cielo.'}},
 'unreachable':{
  en:{see:'The whole internet raised as a terrain of black lacquer and ash, crossed by a single silver thread. Beams of light rise from the ground where routes are withdrawn.',visit:'You stand at ground level, in the dark. Each beam lights the terrain around it and carries the real name of the network that has just gone. Every ten minutes the thread draws itself across the whole internet and teaches the rule again.',sound:'Minimal dark ambient. Each beam sounds at the instant it rises: a dry click and a pure tone climbing an octave.',phys:'Dark room · large projection · stereo · wall text.',dig:'Live internet routing (BGP, RIPE RIS Live) and country outages (IODA) · terrain from the real IPv4 address map.',uniq:'Every beam is a real network, cut at the moment you see it.'},
  es:{see:'Todo internet levantado como un terreno de laca negra y ceniza, recorrido por un único hilo de plata. Donde se retiran rutas, haces de luz salen del suelo.',visit:'Estás a ras de suelo, a oscuras. Cada haz ilumina el terreno a su alrededor y lleva el nombre real de la red que acaba de irse. Cada diez minutos el hilo se dibuja sobre todo internet y vuelve a enseñar la regla.',sound:'Dark ambient mínimo. Cada haz suena en el instante en que sale: un clic seco y un tono puro que sube una octava.',phys:'Sala oscura · gran proyección · estéreo · cartela.',dig:'Enrutamiento de internet en vivo (BGP, RIPE RIS Live) y apagones por país (IODA) · terreno a partir del mapa real de direcciones IPv4.',uniq:'Cada haz es una red real, cortada en el momento en que lo ves.'}},
 'murmullo':{
  en:{see:'An endless obsidian floor where words in every language are carved as they are written.',visit:'You watch the whole world writing at once. At the end of each pass, the room tells you how many people wrote it.',sound:'Each language has its own pitch, bots tick in perfect time, and an edit war cracks the drone.',phys:'Dark room · floor or wall projection · stereo.',dig:'Every edit to Wikipedia, in every language, live.',uniq:'It never rests: 20 to 50 events every second, day and night.'},
  es:{see:'Un suelo infinito de obsidiana donde se tallan palabras en todos los idiomas mientras se escriben.',visit:'Ves al mundo entero escribiendo a la vez. Al final de cada vuelta, la sala te dice cuánta gente lo escribió.',sound:'Cada idioma tiene su altura, los bots marcan un tiempo exacto y una guerra de ediciones agrieta el dron.',phys:'Sala oscura · proyección en suelo o pared · estéreo.',dig:'Cada edición de Wikipedia, en todos los idiomas, en vivo.',uniq:'Nunca descansa: de 20 a 50 eventos por segundo, día y noche.'}},
 'cortex':{
  en:{see:'A giant brain made of thousands of neurons, lit from inside in cyan.',visit:'The brain sleeps until someone claps, speaks or sings. Then it wakes, listens and answers from another region.',sound:'Physical, metallic voices and an IDM pulse, played by a real night of sleep.',phys:'Dark room · projection · microphone · stereo · optional controller for live performance.',dig:'A real sleep EEG as score · image and sound generated live.',uniq:'It sleeps when the room is empty.'},
  es:{see:'Un cerebro gigante hecho de miles de neuronas, encendido desde dentro en cian.',visit:'El cerebro duerme hasta que alguien da una palmada, habla o canta. Entonces despierta, escucha y contesta desde otra región.',sound:'Voces físicas y metálicas y un pulso IDM, tocados por una noche real de sueño.',phys:'Sala oscura · proyección · micrófono · estéreo · controlador opcional para tocarla en directo.',dig:'Un EEG real de sueño como partitura · imagen y sonido generados en vivo.',uniq:'Duerme cuando la sala está vacía.'}},
 'rostro':{
  en:{see:'A head of black lacquer several metres tall, moving from fear to rage to tenderness.',visit:'Stand in front of it and it copies your face, then takes it further than you would.',sound:'Every change of expression lands as a blow; drones and noise hold the space between.',phys:'Dark room · large projection · camera · stereo.',dig:'42 expressions animated live · face tracking for the mirror mode.',uniq:'Your face becomes the score.'},
  es:{see:'Una cabeza de laca negra de varios metros, que pasa del miedo a la furia y a la ternura.',visit:'Ponte delante y copia tu cara, y la lleva más lejos de lo que tú la llevarías.',sound:'Cada cambio de expresión cae como un golpe; drones y ruido sostienen el espacio entre ellos.',phys:'Sala oscura · gran proyección · cámara · estéreo.',dig:'42 expresiones animadas en vivo · seguimiento facial para el modo espejo.',uniq:'Tu cara se convierte en la partitura.'}},
 'ojo':{
  en:{see:'The room itself, projected as a machine sees it: depth, edges, neurons, code.',visit:'You find yourself on the wall and notice the machine following you, and knowing when you look back.',sound:'Low and attentive; it shifts when someone walks in.',phys:'Dark room · projection · one camera.',dig:'Real computer vision on the graphics card · nothing is stored or sent.',uniq:'The visitor is the audience and the subject.'},
  es:{see:'La propia sala, proyectada tal como la ve una máquina: profundidad, bordes, neuronas, código.',visit:'Te encuentras en la pared y notas que la máquina te sigue, y que sabe cuándo la miras.',sound:'Grave y atento; cambia cuando alguien entra.',phys:'Sala oscura · proyección · una cámara.',dig:'Visión por ordenador real en la gráfica · nada se guarda ni se envía.',uniq:'El visitante es público y sujeto a la vez.'}},
 'semilla':{
  en:{see:'Black sculptural matter — lacquer, obsidian, chrome — born, broken and dissolved in light.',visit:'Say a word aloud. The next piece is born from it, and you see the word for an instant before it becomes form.',sound:'The syllables write the rhythm and the drone sings the vowels.',phys:'Dark room · projection · microphone · stereo.',dig:'Forms rendered in real time · speech recognition · the word is never stored.',uniq:'Each piece exists once, made from someone’s word.'},
  es:{see:'Materia escultórica negra — laca, obsidiana, cromo — que nace, se rompe y se disuelve en luz.',visit:'Di una palabra en voz alta. La siguiente pieza nace de ella, y ves la palabra un instante antes de que se vuelva forma.',sound:'Las sílabas escriben el ritmo y el dron canta las vocales.',phys:'Sala oscura · proyección · micrófono · estéreo.',dig:'Formas dibujadas en tiempo real · reconocimiento de voz · la palabra nunca se guarda.',uniq:'Cada pieza existe una vez, hecha de la palabra de alguien.'}},
 'daemon':{
  en:{see:'Sixteen tracks of light, one per instrument, each drawing the real waveform of the sound that is playing; hits cross the screen as they land.',visit:'A concert with no score. You hear music being decided in front of you, and at any moment a performer can break it.',sound:'Drones, broken breakcore and heavy cinematic sections, never the same twice; real kick drums, strings, brass and metals.',phys:'Concert or dark room · projection · stereo · optional DJ controller or MIDI keyboard.',dig:'Composed and rendered live, section by section · 259 real sounds · runs alone or played.',uniq:'Every concert is the only one.'},
  es:{see:'Dieciséis pistas de luz, una por instrumento, cada una dibujando la forma de onda real del sonido que suena; los golpes cruzan la pantalla al caer.',visit:'Un concierto sin partitura. Oyes cómo se decide la música delante de ti, y en cualquier momento alguien puede romperla.',sound:'Drones, breakcore roto y secciones cinematográficas pesadas, nunca iguales; bombos, cuerdas, metales y percusión reales.',phys:'Concierto o sala oscura · proyección · estéreo · controlador de DJ o teclado MIDI opcional.',dig:'Compuesto y renderizado en vivo, sección a sección · 259 sonidos reales · funciona solo o tocado.',uniq:'Cada concierto es el único.'}},
 'live':{
  en:{see:'Eighteen generative pieces in sequence, each one from black to black.',visit:'A continuous room to stay in. With OJO switched on, the room notices who enters.',sound:'Each piece plays its own score: recorded, rebuilt live, or as a deep NADIR drone.',phys:'Dark room · projection · stereo · runs unattended all day.',dig:'Every piece rendered live at the projector’s resolution, never as video.',uniq:'An archive that never plays the same way twice.'},
  es:{see:'Dieciocho piezas generativas seguidas, cada una de negro a negro.',visit:'Una sala continua para quedarse. Con OJO activado, la sala se da cuenta de quién entra.',sound:'Cada pieza toca su propia partitura: grabada, reconstruida en vivo o como dron grave NADIR.',phys:'Sala oscura · proyección · estéreo · funciona sola todo el día.',dig:'Cada pieza se dibuja en vivo a la resolución del proyector, nunca como vídeo.',uniq:'Un archivo que nunca suena igual dos veces.'}},
};
const ROOM_L={en:{see:'What you see',visit:'What you live',sound:'Sound',phys:'Physical',dig:'Digital',uniq:'Only here',room:'In the room',view:'Room view',frame:'Frame',sim:'Room simulation',inst:'Instrument',instTxt:'Console, app and code used to run the work in the room. Not part of what the audience sees.',console:'Open console'},
 es:{see:'Lo que ves',visit:'Lo que vives',sound:'Sonido',phys:'Físico',dig:'Digital',uniq:'Solo aquí',room:'En la sala',view:'Vista de sala',frame:'Fotograma',sim:'Simulación de sala',inst:'Instrumento',instTxt:'Consola, app y código con los que funciona la obra en sala. No forman parte de lo que ve el público.',console:'Abrir consola'}};


/* ESTRUCTURA: por estado */
const INSTALL=['daemon','veil','ledger','unvisited','unreachable','overhead','the-listener','murmullo','semilla','rostro','cortex','ojo'];
const ALL=[...INSTALL,'live'];
const ACTOF={'daemon':'IV','veil':'I','ledger':'I','the-listener':'I','overhead':'I','unreachable':'I','murmullo':'I','unvisited':'I','cortex':'II','rostro':'II','ojo':'III','semilla':'III','live':'IV'};
const UI={
 en:{live_inf:'Live · endless',view:'View',open:'Open live',app:'Desktop app',src:'Code',live:'Live data',act:'Act',next:'In development',dl:'Browser',back:'All works',prev:'Previous',nxt:'Next',about:'About the work',gallery:'Frames',enter:'Enter'},
 es:{live_inf:'En vivo · sin fin',view:'Ver',open:'Abrir en vivo',app:'App de escritorio',src:'Código',live:'Datos en vivo',act:'Acto',next:'En desarrollo',dl:'Navegador',back:'Todas las obras',prev:'Anterior',nxt:'Siguiente',about:'Sobre la obra',gallery:'Fotogramas',enter:'Entrar'},
};

const ACTNAME={en:{I:'The world',II:'The body',III:'The visitor',IV:'The archive'},es:{I:'El mundo',II:'El cuerpo',III:'El visitante',IV:'El archivo'}};

/* AUDIO: piezas sonoras sueltas (sin imagen). d = duración en s, p = forma de onda (180 valores, '0'..'X') */
/* AUDIO en vivo: instrumentos que componen sin fin (se abren en directo, no son un MP3) */
const AUDIO_LIVE=[
 {id:'daemon',t:'D43M0N · LIVE',acc:A.cian,open:'../daemon/',bpm:'060–190',p:"6:=AC@CD@A@GH<7;K8LQPSSOJPPSOKDFEBIHIIJJJIVRONKMQEAHD@MMSHMOPIHMECB@OPG>4=>IBDBIDBLAB:HMJLIJKKHJLILJORQPQKQOQQQQORNLQQQTNJRPLH@@DGHGJINNMFOXKKIFPOCNKLHMBD?POCNKLHMBD?8MMNJIIIHNKLIL",
  en:"Never recorded: it composes now, in your browser, and never plays the same twice.",es:"Nunca grabado: compone ahora, en tu navegador, y nunca suena igual dos veces."},
];
const AUDIO=[
 {id:'l1-w-092',t:'L1-W 0X5C · V3IL',acc:A.cian,src:'audio/l1-w-092.mp3',bpm:'092',key:'G',date:'2026-12-06',d:73.3,p:"35::?@@@CDEIHFFGGHGGHGHGGMMIHHHFPGHIGGLIHIIJINIIJIHMJIHGGJLGIKGGSFHHGGMKHQXLISRRPNOHJJPQJJINMJGMNKLLKNLKJJNJHGJPKJKLOKJKINIJHLQJJLNOMKIMOLLJLMJOJKKLJJMKFONKJJIIRLKHJGIB>>95LB721000",
  en:"The solar wind of this morning, read as tempo. A storm remembered, then calm.",es:"El viento solar de esta mañana, leído como tempo. Una tormenta recordada, y luego calma."},
 {id:'vx-r-108',t:'VX-R 0X6C · BR3ACH',acc:A.rojo,src:'audio/vx-r-108.mp3',bpm:'108',key:'C#m',date:'2026-12-06',d:191.7,p:"27<@@ACDJFABGDBALKTPMOMTKSOQPLGQMMMNMOHQLSOOOLJKQLPKQONPQMRROLSSOKRSRLOLNPMQQMPWPXOUNEENQHFMRHHGTGFFUICCQKDCNLC@IMA?IONNONJKQQQNSVRTOVUURRMMPUTURSOTRQUUUSQLOQRFB@EOB??=<;=<;::88952",
  en:"Half-time pressure in C sharp. The door gives way slowly, then all at once.",es:"Presi\u00f3n a medio tiempo en Do#. La puerta cede despacio, y luego de golpe."},
 {id:'dk-7-086',t:'DK-7 0X56 · H0LD',acc:A.cian,src:'audio/dk-7-086.mp3',bpm:'086',key:'D#',date:'2026-12-06',d:200.3,p:"3:AGJJKJJJOKHJILKGHGNOMMKMOOKJOOMKLMLPLKKKLIHLJLHGLJJIHKGMHHJIJLNNNQLMSSSNNQMQNNOPQPQTOTLPTSTQRMPMMJRPLMJROKMNUSRRNTQNLGNNQLMPMRIKQQRJNQMSMNROSPNQTVMPXVWQTVRUPOQIILNLFOKLJGDHH;8863",
  en:"One note held for three minutes. Everything else is cut around it.",es:"Una nota sostenida tres minutos. Todo lo dem\u00e1s se corta a su alrededor."},
 {id:'fx-z-092',t:'FX-Z 0X5C · SPL1CE',acc:A.violeta,src:'audio/fx-z-092.mp3',bpm:'092',key:'G',date:'2026-12-06',d:182.4,p:"3:=EJJJGHFGGEHFMKHGGORKVPLKRTOLRMPPGMOPOHOLKNKNJORKOOLLMONPKLJQOPILSSRLKUQQMLSTSMOUXRQSSRTPSGVPOMNPORSMNNOMLVQNNMLMLTLQJNPMNQQRNQKRRHIQNMMGPLHKGLINMJQRRVNUQNOOFSNTOLQLKILRJJHB;9972",
  en:"The whole signal, sliced, reversed and played back wrong.",es:"La se\u00f1al entera, troceada, invertida y devuelta mal."},
];
