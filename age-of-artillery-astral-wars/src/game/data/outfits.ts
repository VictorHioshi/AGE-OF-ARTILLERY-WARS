export type Rider = 'h' | 'm';
export interface Outfit { id: string; name: string; note: string; price: number }

/** Sets completos. Cada uno existe dibujado para los dos pilotos. */
export const OUTFITS: Outfit[] = [
  { id: 'base', name: 'Ropa inicial', note: 'Camiseta gris y botas', price: 0 },
  { id: 'ninja', name: 'Ninja Sombrío', note: 'Tela negra y bufanda', price: 500 },
  { id: 'lunar', name: 'Caballero Lunar', note: 'Armadura de plata', price: 900 },
  { id: 'dragon', name: 'Emperador Dragón', note: 'Armadura legendaria', price: 1500 },
];
export const RIDERS: Array<{ id: Rider; name: string }> = [{ id: 'm', name: 'Alise' }, { id: 'h', name: 'Zero' }];
