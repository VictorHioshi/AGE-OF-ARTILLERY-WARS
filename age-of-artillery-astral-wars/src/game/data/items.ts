import type { ItemConfig } from '../types';

export const ITEMS: ItemConfig[] = [
  {
    id: 'heal', name: 'Vial Astral', desc: 'Restaura 190 puntos de vida del mobile activo.',
    delayCost: 50, maxPerBattle: 3, icon: 'V', color: 0x69db7c,
  },
  {
    id: 'shield', name: 'Barrera Menor', desc: 'Otorga 130 puntos de escudo al mobile activo.',
    delayCost: 55, maxPerBattle: 3, icon: 'B', color: 0x74c0fc,
  },
  {
    id: 'double', name: 'Doble Disparo', desc: 'Permite disparar dos veces en el turno actual.',
    delayCost: 90, maxPerBattle: 2, icon: 'D', color: 0xffa94d,
  },
  {
    id: 'windscreen', name: 'Velo de Viento', desc: 'El próximo disparo ignora el 75% del viento.',
    delayCost: 45, maxPerBattle: 3, icon: 'W', color: 0xa5d8ff,
  },
  {
    id: 'repair', name: 'Reparador de Terreno', desc: 'Reconstruye una plataforma bajo el mobile activo.',
    delayCost: 60, maxPerBattle: 2, icon: 'R', color: 0xc08552,
  },
  {
    id: 'delay', name: 'Acelerador de Iniciativa', desc: 'Reduce 70 puntos el delay acumulado del mobile activo.',
    delayCost: 40, maxPerBattle: 2, icon: 'A', color: 0xb197fc,
  },
];

export const ITEM_MAP: Record<string, ItemConfig> = Object.fromEntries(ITEMS.map((i) => [i.id, i]));

export function getItem(id: string): ItemConfig {
  const it = ITEM_MAP[id];
  if (!it) throw new Error(`Objeto desconocido: ${id}`);
  return it;
}
