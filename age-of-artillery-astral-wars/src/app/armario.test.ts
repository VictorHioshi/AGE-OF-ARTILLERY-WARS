import { describe, expect, it, vi } from 'vitest';
import { useGame } from './store';

vi.mock('../persistence/idb', () => ({ idbStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));

describe('Armario', () => {
  it('compra con oro una sola vez y no deja comprar sin saldo', () => {
    const g = () => useGame.getState();
    useGame.setState({ profile: { ...g().profile, coins: 700 }, outfit: 'base', ownedOutfits: ['base'] });
    expect(g().wearOutfit('dragon')).toBe(false); expect(g().outfit).toBe('base');
    expect(g().wearOutfit('ninja')).toBe(true); expect(g().profile.coins).toBe(200);
    expect(g().wearOutfit('base')).toBe(true); expect(g().wearOutfit('ninja')).toBe(true); expect(g().profile.coins).toBe(200);
  });
});

describe('Tienda de piezas', () => {
  it('compra, se pone, se quita y no cobra dos veces', () => {
    const g = () => useGame.getState();
    useGame.setState({ profile: { ...g().profile, coins: 1300 }, avatar: {}, ownedPieces: [] });
    expect(g().wearPiece('aura_fenix')).toBe(false); expect(g().avatar.aura).toBeUndefined();
    expect(g().wearPiece('alas_fuego')).toBe(true); expect(g().profile.coins).toBe(100);
    g().removePiece('alas'); expect(g().avatar.alas).toBeNull();
    expect(g().wearPiece('alas_fuego')).toBe(true); expect(g().profile.coins).toBe(100);
  });
});
