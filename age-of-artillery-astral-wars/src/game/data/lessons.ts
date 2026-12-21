import type { LessonConfig } from '../types';

// Academia Astral: cada lección tiene teoría y un ejercicio real evaluado por el
// motor balístico. El progreso se guarda localmente.
export const LESSONS: LessonConfig[] = [
  {
    id: 'movimiento', index: 1, title: 'Movimiento básico', mobileId: 'drakonyx',
    wind: { strength: 0, dir: 0 }, gravity: 1150, targetX: 1400, targetY: 740,
    goal: { type: 'hitTarget', maxShots: 4 },
    theory: [
      'Antes de disparar puedes desplazarte dentro de tu límite de movimiento. La posición cambia el ángulo del terreno y el viento relativo.',
      'Usa los controles izquierda/derecha para caminar. El movimiento no gasta el turno, pero consume tiempo.',
    ],
    hint: 'Acércate o aléjate para alinear el ángulo de disparo. El objetivo es dañar el blanco.',
  },
  {
    id: 'orientacion', index: 2, title: 'Orientación del mobile', mobileId: 'titan',
    wind: { strength: 0, dir: 0 }, gravity: 1150, playerX: 1600, targetX: 500, targetY: 740,
    goal: { type: 'hitTarget', maxShots: 4 },
    theory: [
      'El cañón apunta en la dirección en la que mira el mobile. Si el objetivo está detrás, debes cambiar la orientación antes de disparar.',
      'El ángulo siempre se mide respecto al frente del mobile: 0° es horizontal hacia donde miras y 90° es vertical.',
    ],
    hint: 'Cambia la orientación a la izquierda (botón de orientación) y dispara hacia atrás.',
  },
  {
    id: 'potencia', index: 3, title: 'Potencia', mobileId: 'titan',
    wind: { strength: 0, dir: 0 }, gravity: 1150, targetX: 1550, targetY: 740,
    goal: { type: 'hitTarget', maxShots: 4 },
    theory: [
      'La potencia define la velocidad inicial del proyectil. Más potencia no siempre es mejor: también aumenta el error si el ángulo no es el correcto.',
      'Prueba la carga mantenida y observa el marcador del disparo anterior para corregir.',
    ],
    hint: 'El objetivo está lejos: necesitarás potencia alta y un ángulo cercano a 45°.',
  },
  {
    id: 'angulo-verdadero', index: 4, title: 'Ángulo verdadero', mobileId: 'drakonyx',
    wind: { strength: 0, dir: 0 }, gravity: 1150, targetX: 1400, targetY: 740,
    goal: { type: 'angleBand', band: [45, 60], maxShots: 4 },
    theory: [
      'Cada mobile tiene una banda de ángulo verdadero. Disparar dentro de esa banda mejora la precisión y el daño crítico.',
      'La banda verdadera de DRAKONYX está entre 45° y 60°.',
    ],
    hint: 'Dispara entre 45° y 60° y acierta al blanco.',
  },
  {
    id: 'disparo-bajo', index: 5, title: 'Disparo bajo', mobileId: 'leviathan',
    wind: { strength: 0, dir: 0 }, gravity: 1150, targetX: 1200, targetY: 740,
    goal: { type: 'angleBand', band: [20, 40], maxShots: 4 },
    theory: [
      'El disparo bajo (20°-40°) tiene una trayectoria tensa y poco tiempo de vuelo. Es útil para distancias cortas y medias.',
      'Su riesgo es chocar con obstáculos cercanos: en terreno accidentado, el disparo alto es más seguro.',
    ],
    hint: 'Usa un ángulo entre 20° y 40° para impactar.',
  },
  {
    id: 'disparo-alto', index: 6, title: 'Disparo alto', mobileId: 'drakonyx',
    wind: { strength: 0, dir: 0 }, gravity: 1150, targetX: 1400, targetY: 740,
    goal: { type: 'angleBand', band: [60, 80], maxShots: 4 },
    theory: [
      'El disparo alto (60°-80°) gana altura y tiempo de vuelo, lo que permite superar obstáculos y atacar objetivos protegidos.',
      'A cambio, el viento actúa durante más tiempo y desplaza más el proyectil.',
    ],
    hint: 'Dispara entre 60° y 80° y ajusta la potencia para no pasarte de largo.',
  },
  {
    id: 'disparo-vertical', index: 7, title: 'Disparo vertical', mobileId: 'chronos',
    wind: { strength: 0, dir: 0 }, gravity: 1150, targetX: 1400, targetY: 740,
    goal: { type: 'angleBand', band: [80, 90], maxShots: 4 },
    theory: [
      'El disparo vertical (80°-90°) alcanza gran altura y cae casi en picado. Sirve para golpear objetivos al otro lado de un muro.',
      'Es el disparo más sensible al viento horizontal, porque el proyectil pasa mucho tiempo en el aire.',
    ],
    hint: 'Dispara casi vertical y deja que el proyectil caiga sobre el blanco.',
  },
  {
    id: 'viento-favor', index: 8, title: 'Viento a favor', mobileId: 'drakonyx',
    wind: { strength: 12, dir: 0 }, gravity: 1150, targetX: 1600, targetY: 740,
    goal: { type: 'hitTarget', maxShots: 4 },
    theory: [
      'El viento empuja el proyectil en su dirección. Un viento a favor alarga el alcance: puedes reducir la potencia.',
      'Observa la brújula y el valor numérico: 12 es un viento moderado.',
    ],
    hint: 'El viento sopla hacia la derecha. Dispara con menos potencia de la habitual.',
  },
  {
    id: 'viento-contra', index: 9, title: 'Viento en contra', mobileId: 'titan',
    wind: { strength: 12, dir: 180 }, gravity: 1150, targetX: 1550, targetY: 740,
    goal: { type: 'hitTarget', maxShots: 4 },
    theory: [
      'El viento en contra frena el proyectil y acorta el alcance. Debes compensar con más potencia o un ángulo más alto.',
      'Los proyectiles pesados son menos sensibles al viento y sufren menos la contra.',
    ],
    hint: 'Sopla hacia la izquierda. Sube la potencia o usa un ángulo más alto.',
  },
  {
    id: 'viento-ascendente', index: 10, title: 'Viento ascendente', mobileId: 'kitsune',
    wind: { strength: 12, dir: 90 }, gravity: 1150, targetX: 1400, targetY: 560,
    goal: { type: 'hitTarget', maxShots: 4 },
    theory: [
      'El viento ascendente (dirección 90°) reduce la caída del proyectil y alarga el tiempo de vuelo.',
      'El blanco está en una plataforma alta: aprovecha la sustentación adicional.',
    ],
    hint: 'El viento sube. Dispara algo más plano de lo que usarías sin viento.',
  },
  {
    id: 'viento-descendente', index: 11, title: 'Viento descendente', mobileId: 'titan',
    wind: { strength: 12, dir: 270 }, gravity: 1150, targetX: 1400, targetY: 740,
    goal: { type: 'hitTarget', maxShots: 4 },
    theory: [
      'El viento descendente (dirección 270°) acelera la caída del proyectil y acorta el tiempo de vuelo.',
      'Con viento hacia abajo, los disparos altos pierden alcance: conviene disparar más tenso.',
    ],
    hint: 'El viento baja. Dispara más bajo y con potencia alta.',
  },
  {
    id: 'viento-diagonal', index: 12, title: 'Viento diagonal', mobileId: 'leviathan',
    wind: { strength: 12, dir: 45 }, gravity: 1150, targetX: 1450, targetY: 740,
    goal: { type: 'hitTarget', maxShots: 4 },
    theory: [
      'El viento diagonal combina empuje horizontal y vertical. Lee la brújula: la flecha indica el rumbo del aire.',
      'Un viento a 45° hacia arriba y la derecha alarga el disparo y lo eleva al mismo tiempo.',
    ],
    hint: 'Viento diagonal hacia arriba a la derecha. Reduce potencia y apunta algo más bajo.',
  },
  {
    id: 'retroceso', index: 13, title: 'Disparo de retroceso', mobileId: 'kitsune',
    wind: { strength: 18, dir: 0 }, gravity: 1150, targetX: 1500, targetY: 740,
    goal: { type: 'hitTarget', maxShots: 5 },
    theory: [
      'El disparo de retroceso se realiza mirando en sentido contrario al objetivo, usando el viento para que el proyectil regrese hacia él.',
      'Requiere condiciones físicas adecuadas: viento fuerte en dirección contraria a tu frente.',
    ],
    hint: 'Cambia la orientación a la izquierda y dispara hacia atrás; el viento devolverá el proyectil.',
  },
  {
    id: 'rebote', index: 14, title: 'Disparo de rebote', mobileId: 'leviathan',
    wind: { strength: 6, dir: 0 }, gravity: 1150, targetX: 1400, targetY: 740,
    goal: { type: 'hitTarget', maxShots: 5 },
    theory: [
      'Las balas de rebote rebotan en el terreno y pueden alcanzar objetivos protegidos o superar obstáculos bajos.',
      'Cada rebote pierde energía: usa el rebote como herramienta, no como recurso infinito.',
    ],
    hint: 'El torpedo de LEVIATHAN rebota una vez. Apunta al terreno cerca del blanco.',
  },
  {
    id: 'fragmentacion', index: 15, title: 'Fragmentación', mobileId: 'drakonyx',
    wind: { strength: 0, dir: 0 }, gravity: 1150, targetX: 1400, targetY: 740,
    extraTargets: [{ x: 1300, y: 740 }, { x: 1500, y: 740 }],
    goal: { type: 'hitTarget', maxShots: 4 },
    theory: [
      'La bala fragmentada se divide en proyectiles secundarios al impactar. Es ideal contra grupos o para cubrir un área.',
      'Los fragmentos heredan velocidad y dirección, por lo que el ángulo de impacto importa.',
    ],
    hint: 'Usa el Shot 2 de DRAKONYX y golpea al blanco central.',
  },
  {
    id: 'indirecto', index: 16, title: 'Ataques indirectos', mobileId: 'kitsune',
    wind: { strength: 8, dir: 180 }, gravity: 1150, targetX: 1500, targetY: 560,
    goal: { type: 'angleBand', band: [65, 85], maxShots: 4 },
    theory: [
      'Un ataque indirecto cae desde arriba para evitar obstáculos y blindajes frontales.',
      'Apunta alto, deja que el proyectil pierda velocidad y caiga sobre el blanco.',
    ],
    hint: 'Dispara entre 65° y 85° para caer sobre la plataforma alta.',
  },
  {
    id: 'destruccion', index: 17, title: 'Destrucción del terreno', mobileId: 'titan',
    wind: { strength: 4, dir: 0 }, gravity: 1150, targetX: 1400, targetY: 740,
    ssReady: true,
    goal: { type: 'carve', minCells: 70, maxShots: 4 },
    theory: [
      'El terreno es destructible: cada explosión modifica las colisiones del mapa.',
      'Destruir el suelo bajo un enemigo puede provocar una caída, una de las formas más rentables de eliminarlo.',
    ],
    hint: 'La SS de TITAN ZERO ya está cargada. Destruye el terreno alrededor del blanco.',
  },
  {
    id: 'caida', index: 18, title: 'Eliminación por caída', mobileId: 'titan',
    wind: { strength: 4, dir: 0 }, gravity: 1150, targetX: 1400, targetY: 740,
    ssReady: true,
    goal: { type: 'fallTarget', maxShots: 5 },
    theory: [
      'Un mobile que cae fuera del mapa queda eliminado aunque tenga vida completa.',
      'Combina la destrucción del terreno con el empuje de las explosiones para precipitar al enemigo.',
    ],
    hint: 'Usa la SS para abrir el suelo bajo el blanco y deja que caiga.',
  },
  {
    id: 'objetos', index: 19, title: 'Uso de objetos', mobileId: 'drakonyx',
    wind: { strength: 4, dir: 0 }, gravity: 1150, targetX: 1400, targetY: 740,
    items: ['double'], ssReady: false,
    goal: { type: 'itemAndHit', itemId: 'double', maxShots: 4 },
    theory: [
      'Los objetos tácticos consumen delay y tienen usos limitados, pero pueden cambiar un turno.',
      'El Doble Disparo permite dos disparos en el mismo turno. Úsalo cuando el primer impacto deje al blanco al alcance.',
    ],
    hint: 'Usa el Doble Disparo antes de disparar y acierta al blanco.',
  },
  {
    id: 'delay', index: 20, title: 'Gestión del delay', mobileId: 'chronos',
    wind: { strength: 6, dir: 90 }, gravity: 1150, targetX: 1400, targetY: 740,
    goal: { type: 'hitTarget', maxShots: 2 },
    theory: [
      'El delay es iniciativa acumulada: cada disparo, objeto y segundo de turno añade coste. Actuar barato te permite turnos más frecuentes.',
      'El Shot 1 es el disparo más económico. El SS es el más caro: úsalo cuando realmente importe.',
    ],
    hint: 'Acierta con solo dos disparos. Prefiere el Shot 1 para gestionar el delay.',
  },
  {
    id: 'cooperativo', index: 21, title: 'Combate cooperativo', mobileId: 'bloom',
    wind: { strength: 6, dir: 180 }, gravity: 1150, targetX: 1450, targetY: 740,
    ally: true,
    goal: { type: 'protectAlly', maxShots: 4 },
    theory: [
      'En equipo, el fuego aliado existe. Antes de disparar, comprueba que la explosión no cubra a tu compañero.',
      'Los mobiles de apoyo pueden curar y escudar, pero también pueden dañar si apuntan mal.',
    ],
    hint: 'Daña al blanco sin herir al aliado que tienes cerca.',
  },
  {
    id: 'dominio', index: 22, title: 'Dominio individual del mobile', mobileId: 'drakonyx',
    wind: { strength: 20, dir: 135 }, gravity: 1150, targetX: 1500, targetY: 740,
    goal: { type: 'hitTarget', maxShots: 1 },
    theory: [
      'Cada mobile exige un dominio distinto: banda de ángulo, sensibilidad al viento, movilidad y economía de delay.',
      'Un buen piloto de DRAKONYX compensa viento fuerte usando su banda verdadera y potencia alta.',
    ],
    hint: 'Un solo disparo con viento fuerte. Lee la brújula y confía en tu ángulo verdadero.',
  },
];

export const LESSON_MAP: Record<string, LessonConfig> = Object.fromEntries(
  LESSONS.map((l) => [l.id, l]),
);

export function getLesson(id: string): LessonConfig {
  const l = LESSON_MAP[id];
  if (!l) throw new Error(`Lección desconocida: ${id}`);
  return l;
}
