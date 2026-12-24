import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AURAS, NATIVE, SKIN_FX, SKIN_GLOW, WINGS } from '../art/fx';
import { useGame } from '../../app/store';
import { COSMETICS, cosmeticKey, DEFAULT_EQUIP, FREE_COSMETICS, randomEquip, sanitizeEquip, SLOTS } from './cosmetics';
import { MOBILES } from './mobiles';

// Node no tiene IndexedDB; aquí solo interesa la lógica de la tienda.
vi.mock('../../persistence/idb', () => ({ idbStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));

describe('cosméticos', () => {
  beforeEach(() => useGame.setState({ equip: { ...DEFAULT_EQUIP }, ownedCosmetics: [...FREE_COSMETICS], profile: { name: 'x', xp: 0, coins: 200, gems: 0 } }));

  it('no hay ids repetidos y cada ranura permite no llevar nada', () => {
    expect(new Set(COSMETICS.map(cosmeticKey)).size).toBe(COSMETICS.length);
    for (const { id } of SLOTS) expect(FREE_COSMETICS).toContain(`${id}:none`);
  });
  it('todo lo que se vende tiene dibujo, y cada mobile su efecto', () => {
    for (const x of COSMETICS) {
      if (x.id === 'none') continue;
      if (x.slot === 'aura') expect(AURAS[x.id]?.back, x.id).toBeTypeOf('function');
      if (x.slot === 'wings') expect(WINGS[x.id]?.back, x.id).toBeTypeOf('function');
      if (x.slot === 'skin') { expect(SKIN_FX[x.id]?.front, x.id).toBeTypeOf('function'); expect(SKIN_GLOW[x.id]).toBeDefined(); }
    }
    for (const m of MOBILES) expect(NATIVE[m.silhouette].back ?? NATIVE[m.silhouette].front, m.id).toBeTypeOf('function');
  });
  it('desbloquear cobra una sola vez y equipa', () => {
    const g = useGame.getState();
    expect(g.buyCosmetic('aura', 'storm')).toBe(true);
    expect(useGame.getState().profile.coins).toBe(50);
    expect(useGame.getState().equip.aura).toBe('storm');
    expect(useGame.getState().buyCosmetic('aura', 'storm')).toBe(false);
    expect(useGame.getState().profile.coins).toBe(50);
  });
  it('no deja comprar sin monedas ni equipar lo que no se tiene', () => {
    const g = useGame.getState();
    expect(g.buyCosmetic('aura', 'eclipse')).toBe(false);
    g.setCosmetic('aura', 'eclipse');
    expect(useGame.getState().equip.aura).toBe('none');
    expect(useGame.getState().profile.coins).toBe(200);
  });
  it('un guardado manipulado o antiguo queda en valores válidos', () => {
    expect(sanitizeEquip({ aura: 'eclipse', pet: 'nada' }, FREE_COSMETICS)).toMatchObject({ aura: 'none', pet: 'none' });
    expect(sanitizeEquip(undefined, []).wings).toBe('none');
    const e = randomEquip(() => 0.01);
    for (const { id } of SLOTS) expect(COSMETICS.some((x) => x.slot === id && x.id === e[id])).toBe(true);
  });
});
