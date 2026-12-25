/** Medidas del arte en unidades del mundo, relativas al punto de apoyo y mirando a la derecha. Generado a partir de los recortes. */
export interface HeroArt {
  /** x, y, ancho, alto */ body: number[];
  /** ancho, alto y origen (0-1) del giro */ gun: number[] | null;
  pivot: number[]; core: number[]; saddle: number[] | null; rest: number; pilot: string; top: number; len: number;
}
export const RIDER_ART = {"size": 171.5, "m": [0.5, 0.684], "h": [0.383, 0.707]} as { size: number; m: number[]; h: number[] };

export const HERO_ART: Record<string, HeroArt> = {
  tigre: {"body": [-139.7, -169.1, 246.4, 170.0], "gun": [66.7, 33.6, -0.118, 0.773], "pivot": [39.8, -84.7], "core": [-12.7, -42.3], "saddle": null, "rest": 14, "pilot": "Alise", "top": 169.4, "len": 72},
  dragon: {"body": [-133.6, -140.6, 216.2, 141.4], "gun": [52.5, 28.8, -0.129, 0.559], "pivot": [19.5, -79.6], "core": [-35.6, -23.7], "saddle": null, "rest": 9.5, "pilot": "Zero", "top": 140.6, "len": 58},
  tortuga: {"body": [-133.1, -198.3, 247.9, 202.8], "gun": [134.0, 58.4, 0.152, 0.613], "pivot": [-36.7, -165.8], "core": [-56.3, -100.3], "saddle": [16.5, -128.4], "rest": 0, "pilot": "", "top": 228.9, "len": 113.7},
  escorpion: {"body": [-108.0, -212.5, 236.5, 215.5], "gun": [134.6, 62.9, 0.078, 0.47], "pivot": [-38.8, -141.5], "core": [-20.0, -57.0], "saddle": [5.0, -94.5], "rest": 0, "pilot": "", "top": 212.5, "len": 124.1},
  rinoceronte: {"body": [-114.8, -142.8, 245.8, 146.7], "gun": [115.6, 46.5, 0.128, 0.497], "pivot": [31.4, -138.1], "core": [1.6, -62.4], "saddle": [-18.3, -102.7], "rest": 0, "pilot": "", "top": 203.2, "len": 100.9},
  ciervo: {"body": [-85.7, -223.5, 184.8, 226.3], "gun": [134.1, 48.7, 0.103, 0.497], "pivot": [-55.5, -135.2], "core": [60.2, -68.4], "saddle": [-11.8, -95.6], "rest": 0, "pilot": "", "top": 223.5, "len": 120.3},
  coloso: {"body": [-138.5, -272.5, 418.5, 280.8], "gun": null, "pivot": [152.7, -135.8], "core": [30.5, -147.2], "saddle": null, "rest": 0, "pilot": "Coloso", "top": 272.5, "len": 101.8},
};
