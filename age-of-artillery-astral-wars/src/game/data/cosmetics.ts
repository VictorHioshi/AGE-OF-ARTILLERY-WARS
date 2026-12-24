// Cosméticos: solo cambian la imagen. Nunca tocan daño, vida, delay ni puntería.
export type Slot = 'aura' | 'wings' | 'pet' | 'skin' | 'trail';
export type Equip = Record<Slot, string>;
export interface Cosmetic { id: string; slot: Slot; name: string; desc: string; price: number }

const c = (slot: Slot, id: string, name: string, desc: string, price = 0): Cosmetic => ({ slot, id, name, desc, price });

export const COSMETICS: Cosmetic[] = [
  c('aura', 'none', 'Sin aura', 'Solo el piloto.'),
  c('aura', 'flame', 'Llama astral', 'Fuego que sube alrededor del mobile.'),
  c('aura', 'petals', 'Danza de pétalos', 'Pétalos en órbita, por delante y por detrás.'),
  c('aura', 'arcane', 'Círculo arcano', 'Un sello giratorio detrás y otro en el suelo.', 150),
  c('aura', 'storm', 'Tormenta', 'Rayos que saltan de un lado a otro.', 150),
  c('aura', 'ice', 'Corona de hielo', 'Cristales que crecen a la espalda.', 200),
  c('aura', 'royal', 'Luz imperial', 'Rayos dorados y estrellas.', 300),
  c('aura', 'eclipse', 'Eclipse', 'Un sol negro con corona violeta.', 400),
  c('wings', 'none', 'Sin alas', 'Espalda libre.'),
  c('wings', 'angel', 'Alas de luz', 'Plumas blancas que aletean.'),
  c('wings', 'dragon', 'Alas de dragón', 'Membrana roja y garras.', 180),
  c('wings', 'fairy', 'Alas de hada', 'Cuatro alas translúcidas.', 180),
  c('wings', 'mecha', 'Alas mecánicas', 'Cuchillas con propulsores.', 260),
  c('pet', 'none', 'Sin mascota', 'Viajas solo.'),
  c('pet', 'mochi', 'Mochi', 'Un gatito de gelatina que rebota.'),
  c('pet', 'pip', 'Pip', 'Robot curioso con hélice.'),
  c('pet', 'owl', 'Búho estelar', 'Vigila el viento por ti.', 160),
  c('pet', 'luma', 'Luma', 'Medusa lunar que brilla.', 160),
  c('pet', 'ember', 'Brasa', 'Cría de dragón con mucho genio.', 240),
  c('pet', 'phoenix', 'Fénix', 'Deja una estela de plumas de fuego.', 380),
  c('skin', 'none', 'Original', 'Los colores propios del mobile.'),
  c('skin', 'sakura', 'Sakura', 'Rosa y crema con brillo suave.'),
  c('skin', 'neon', 'Neón', 'Oscuro con contorno cian.', 150),
  c('skin', 'magma', 'Magma', 'Roca negra encendida por dentro.', 220),
  c('skin', 'spectre', 'Espectral', 'Jade fantasmal.', 220),
  c('skin', 'gold', 'Oro imperial', 'Dorado con destellos.', 400),
  c('trail', 'none', 'Estela normal', 'La del propio disparo.'),
  c('trail', 'stars', 'Estrellas', 'Destellos que caen tras el tiro.'),
  c('trail', 'rainbow', 'Arcoíris', 'Cinco bandas de color.', 120),
  c('trail', 'hearts', 'Corazones', 'Un disparo con cariño.', 120),
  c('trail', 'comet', 'Cometa azul', 'Fuego frío y largo.', 200),
];

export const SLOTS: Array<{ id: Slot; label: string }> = [
  { id: 'aura', label: 'Auras' }, { id: 'wings', label: 'Alas' }, { id: 'pet', label: 'Mascotas' },
  { id: 'skin', label: 'Mobile' }, { id: 'trail', label: 'Estelas' },
];
export const cosmeticKey = (x: Pick<Cosmetic, 'slot' | 'id'>): string => `${x.slot}:${x.id}`;
export const findCosmetic = (slot: Slot, id: string): Cosmetic | undefined => COSMETICS.find((x) => x.slot === slot && x.id === id);
export const NO_EQUIP: Equip = { aura: 'none', wings: 'none', pet: 'none', skin: 'none', trail: 'none' };
export const DEFAULT_EQUIP: Equip = { aura: 'none', wings: 'none', pet: 'mochi', skin: 'none', trail: 'none' };
export const FREE_COSMETICS: string[] = COSMETICS.filter((x) => x.price === 0).map(cosmeticKey);

export function sanitizeEquip(value: Partial<Equip> | undefined, owned: string[]): Equip {
  const out = { ...NO_EQUIP };
  for (const { id: slot } of SLOTS) {
    const id = value?.[slot];
    if (id && findCosmetic(slot, id) && owned.includes(`${slot}:${id}`)) out[slot] = id;
  }
  return out;
}

/** Conjunto al azar para los rivales, con tendencia a no llevarlo todo. */
export function randomEquip(rng: () => number): Equip {
  const pick = (slot: Slot, chance: number) => {
    if (rng() > chance) return 'none';
    const pool = COSMETICS.filter((x) => x.slot === slot && x.id !== 'none');
    return pool[Math.floor(rng() * pool.length)].id;
  };
  return { aura: pick('aura', 0.55), wings: pick('wings', 0.4), pet: pick('pet', 0.75), skin: pick('skin', 0.35), trail: pick('trail', 0.5) };
}
