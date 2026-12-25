/** Piezas móviles de cada Mobile (patas, cola, alas), en las unidades de HERO_ART. Generado a partir de los recortes. */
export interface RigPart { k: string; kind: 'pata' | 'garra' | 'cola' | 'aguijon' | 'ala' | 'pinza'; /** Delante del cuerpo. */ front: boolean; box: number[]; pivot: number[]; /** Fase del paso, 0-1. */ ph: number; /** Giro máximo en grados. */ amp: number }
/** Rueda que gira al avanzar: centro y radio. */
export const WHEELS: Record<string, number[]> = { tigre: [-12.9, -43.9, 13], dragon: [-37.1, -26.3, 15.5] };
export const RIG: Record<string, RigPart[]> = {
  rinoceronte: [
    {"k": "pt", "kind": "pata", "front": true, "box": [-79.4, -42.0, 32.5, 41.2], "pivot": [-62.1, -38.8], "ph": 0, "amp": 15},
    {"k": "pd", "kind": "pata", "front": true, "box": [-9.6, -39.8, 41.2, 43.4], "pivot": [8.1, -35.3], "ph": 0.5, "amp": 15},
    {"k": "lt", "kind": "pata", "front": false, "box": [-37.4, -37.7, 31.4, 32.9], "pivot": [-24.0, -36.0], "ph": 0.55, "amp": 14},
    {"k": "ld", "kind": "pata", "front": false, "box": [36.7, -37.7, 36.9, 35.4], "pivot": [51.2, -34.6], "ph": 0.05, "amp": 14},
    {"k": "co", "kind": "cola", "front": false, "box": [-114.8, -87.9, 51.3, 53.5], "pivot": [-68.5, -83.0], "ph": 0, "amp": 7},
  ],
  tortuga: [
    {"k": "pt", "kind": "pata", "front": true, "box": [-107.6, -67.4, 47.8, 66.7], "pivot": [-88.9, -51.7], "ph": 0, "amp": 11},
    {"k": "pd", "kind": "pata", "front": true, "box": [-18.6, -69.2, 49.6, 73.7], "pivot": [-1.3, -54.6], "ph": 0.5, "amp": 11},
    {"k": "lt", "kind": "pata", "front": false, "box": [-56.5, -28.3, 35.4, 21.2], "pivot": [-43.3, -26.5], "ph": 0.55, "amp": 12},
    {"k": "ld", "kind": "pata", "front": false, "box": [41.9, -54.2, 46.3, 50.3], "pivot": [62.6, -45.6], "ph": 0.05, "amp": 11},
    {"k": "co", "kind": "cola", "front": false, "box": [-133.1, -59.0, 34.6, 21.9], "pivot": [-102.9, -45.6], "ph": 0, "amp": 8},
  ],
  escorpion: [
    {"k": "co", "kind": "aguijon", "front": false, "box": [-107.7, -212.5, 133.2, 119.6], "pivot": [-82.0, -100.9], "ph": 0, "amp": 4},
    {"k": "lt", "kind": "pata", "front": false, "box": [-44.4, -30.0, 34.1, 28.2], "pivot": [-27.5, -25.9], "ph": 0.5, "amp": 14},
    {"k": "pt", "kind": "pata", "front": true, "box": [-99.7, -42.2, 50.8, 43.8], "pivot": [-76.5, -39.2], "ph": 0, "amp": 14},
    {"k": "pd", "kind": "pata", "front": true, "box": [-20.0, -38.4, 51.8, 41.0], "pivot": [-7.2, -31.0], "ph": 0.5, "amp": 14},
    {"k": "pz", "kind": "pinza", "front": true, "box": [22.8, -73.1, 78.3, 73.7], "pivot": [35.2, -61.8], "ph": 0, "amp": 5},
  ],
  ciervo: [
    {"k": "pt", "kind": "pata", "front": true, "box": [-75.7, -53.8, 30.0, 54.6], "pivot": [-57.5, -48.6], "ph": 0, "amp": 17},
    {"k": "pd", "kind": "pata", "front": true, "box": [5.5, -55.1, 35.0, 57.9], "pivot": [17.1, -47.9], "ph": 0.5, "amp": 17},
    {"k": "lt", "kind": "pata", "front": false, "box": [-38.1, -49.4, 30.6, 45.6], "pivot": [-27.6, -44.3], "ph": 0.55, "amp": 16},
    {"k": "ld", "kind": "pata", "front": false, "box": [41.2, -44.5, 32.0, 42.3], "pivot": [53.8, -40.6], "ph": 0.05, "amp": 16},
    {"k": "co", "kind": "cola", "front": false, "box": [-85.7, -115.7, 29.0, 37.3], "pivot": [-61.2, -93.8], "ph": 0, "amp": 10},
  ],
  tigre: [
    {"k": "co", "kind": "cola", "front": false, "box": [-139.7, -60.1, 85.0, 40.7], "pivot": [-58.9, -45.4], "ph": 0, "amp": 7},
    {"k": "ld", "kind": "garra", "front": true, "box": [25.4, -25.4, 54.2, 26.3], "pivot": [40.7, -22.5], "ph": 0.5, "amp": 9},
    {"k": "pt", "kind": "garra", "front": true, "box": [-81.0, -29.0, 42.9, 29.9], "pivot": [-61.8, -25.4], "ph": 0, "amp": 9},
    {"k": "pd", "kind": "garra", "front": true, "box": [-14.9, -27.1, 52.2, 28.0], "pivot": [3.9, -24.3], "ph": 0.25, "amp": 10},
  ],
  dragon: [
    {"k": "al", "kind": "ala", "front": false, "box": [-133.6, -140.6, 110.9, 91.4], "pivot": [-32.7, -56.7], "ph": 0, "amp": 6},
    {"k": "co", "kind": "cola", "front": false, "box": [-118.6, -42.1, 65.8, 34.7], "pivot": [-57.2, -22.8], "ph": 0, "amp": 7},
    {"k": "ld", "kind": "garra", "front": true, "box": [34.6, -17.8, 25.1, 18.6], "pivot": [45.6, -14.7], "ph": 0.5, "amp": 9},
    {"k": "pd", "kind": "garra", "front": true, "box": [-4.6, -24.9, 42.9, 25.7], "pivot": [13.6, -20.3], "ph": 0, "amp": 9},
    {"k": "pt", "kind": "garra", "front": true, "box": [-60.5, -13.0, 25.1, 13.8], "pivot": [-48.4, -10.9], "ph": 0.25, "amp": 8},
  ],
};
export const legKind = (k: RigPart['kind']) => k === 'pata' || k === 'garra';
/** Giro (grados) y elevación de una pieza. `step` = pasos dados, `walk` 0-1, `t` segundos, `kick` retroceso 0-1. */
export function pose(p: RigPart, step: number, walk: number, t: number, kick: number): { a: number; lift: number } {
  if (legKind(p.kind)) { const c = (step + p.ph) * Math.PI * 2; return { a: Math.cos(c) * p.amp * walk - kick * p.amp * 0.5, lift: Math.max(0, Math.sin(c)) * (p.kind === 'pata' ? 6 : 4.5) * walk }; }
  const w = p.kind === 'ala' ? 2.3 + walk * 1.2 : p.kind === 'cola' ? 1.9 : 1.4;
  const kicked = p.kind === 'aguijon' ? 13 : p.kind === 'pinza' ? -7 : 11;
  return { a: Math.sin(t * w + p.ph * 6) * p.amp * (1 + walk * 0.35) + kick * kicked, lift: 0 };
}
