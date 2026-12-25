import { PIECES, type Avatar, type Slot as PieceSlot } from '../game/data/avatars';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { BotDifficulty, OwnedPilot } from '../game/types';
import { idbStorage } from '../persistence/idb';
import { PILOT_MAP, STARTER_PILOT_IDS } from '../game/data/pilots';
import { MOBILES } from '../game/data/mobiles';
import { CLASSIC_MAP_ID } from '../game/data/maps';
import { OUTFITS, type Rider } from '../game/data/outfits';
import { ITEMS } from '../game/data/items';
import { COSMETICS, cosmeticKey, DEFAULT_EQUIP, FREE_COSMETICS, type Equip, type Slot } from '../game/data/cosmetics';
import { MISSION_DEFS, emptyMissionProgress, todayKey } from '../game/data/missions';
import { MULTI_COST, SINGLE_COST, summon, type PullResult } from '../services/gacha';

export type Screen =
  | 'home' | 'armario' | 'style' | 'prepare' | 'loadout' | 'battle' | 'hangar' | 'pilots' | 'mobiles'
  | 'academy' | 'lab' | 'gacha' | 'missions' | 'settings';

export type BattleMode = 'training' | '1v1' | '2v2';

export interface SettingsState {
  quality: 'low' | 'medium' | 'high' | 'ultra';
  trajectoryHelp: boolean;
}

export interface BattleConfig {
  mapId: string;
  mode: BattleMode;
  difficulty: BotDifficulty;
  windMode: 'map' | 'zero';
  fieldEffects: boolean;
  guideWithWind: boolean;
}

export interface GachaEntry {
  pilotId: string;
  rarity: string;
  at: number;
}

export interface GachaState {
  pityUR: number;
  pitySR: number;
  pulls: number;
  history: GachaEntry[];
}

export interface ProfileState {
  name: string;
  xp: number;
  coins: number;
  gems: number;
}

interface GameStore {
  screen: Screen;
  battleSession: number;
  profile: ProfileState;
  settings: SettingsState;
  selectedMobileId: string;
  selectedPilotId: string | null;
  loadout: string[];
  heroId: string;
  playerName: string;
  rider: Rider;
  outfit: string;
  ownedOutfits: string[];
  avatar: Avatar;
  ownedPieces: string[];
  /** Oro de apertura de la tienda ya entregado. */
  shopGift: boolean;
  hdMap: string;
  hdMode: 'duelo' | 'jefe';
  battleConfig: BattleConfig;
  activeLessonId: string | null;
  ownedPilots: OwnedPilot[];
  lessonProgress: Record<string, 'success' | 'fail'>;
  gacha: GachaState;
  missions: { date: string; progress: Record<string, number>; claimed: string[] };
  mastery: Record<string, number>;
  equip: Equip;
  ownedCosmetics: string[];

  navigate: (screen: Screen) => void;
  startBattle: () => void;
  setBattleConfig: (patch: Partial<BattleConfig>) => void;
  openLesson: (id: string) => void;
  closeLesson: () => void;
  setSelectedMobile: (id: string) => void;
  setSelectedPilot: (id: string | null) => void;
  setHero: (id: string) => void;
  setPlayerName: (name: string) => void;
  setHd: (patch: Partial<Pick<GameStore, 'rider' | 'hdMap' | 'hdMode'>>) => void;
  wearOutfit: (id: string) => boolean;
  wearPiece: (id: string) => boolean;
  removePiece: (slot: PieceSlot) => void;
  setLoadout: (items: string[]) => void;
  addXp: (n: number) => void;
  addCoins: (n: number) => void;
  addGems: (n: number) => void;
  grantBattle: (win: boolean, shots: number) => void;
  completeLesson: (id: string, success: boolean) => void;
  setCosmetic: (slot: Slot, id: string) => void;
  buyCosmetic: (slot: Slot, id: string) => boolean;
  performSummon: (times: number) => PullResult[] | null;
  claimMission: (id: string) => void;
  updateSettings: (patch: Partial<SettingsState>) => void;
  ensureMissions: () => void;
  resetProgress: () => void;
}

export function levelForXp(xp: number): number {
  return Math.min(50, Math.floor(xp / 500) + 1);
}

const SHOP_GIFT = 1500;
const defaultProfile: ProfileState = { name: 'Piloto Astral', xp: 0, coins: 400 + SHOP_GIFT, gems: 600 };
const defaultOwned: OwnedPilot[] = STARTER_PILOT_IDS.map(id => ({ id, affinity:1, count:1 }));
const defaultBattle: BattleConfig = {mapId:CLASSIC_MAP_ID, mode:'1v1', difficulty:'normal', windMode:'map', fieldEffects:true, guideWithWind:false};
const defaultSettings: SettingsState = { quality: 'high', trajectoryHelp: true };

export const useGame = create<GameStore>()(
  persist(
    (set, get) => ({
      screen: 'home',
      battleSession: 0,
      profile: { ...defaultProfile },
      settings: { ...defaultSettings },
      selectedMobileId: 'drakonyx',
      selectedPilotId: 'raven',
      loadout: ['heal', 'windscreen'],
      heroId: 'tigre',
      playerName: 'HioshiVAL',
      rider: 'm',
      outfit: 'base',
      ownedOutfits: ['base'],
      avatar: {},
      ownedPieces: [],
      shopGift: true,
      hdMap: 'azar',
      hdMode: 'duelo',
      battleConfig: {...defaultBattle},
      activeLessonId: null,
      ownedPilots: defaultOwned.map((p) => ({ ...p })),
      lessonProgress: {},
      gacha: { pityUR: 0, pitySR: 0, pulls: 0, history: [] },
      missions: { date: todayKey(), progress: emptyMissionProgress(), claimed: [] },
      mastery: {},
      equip: { ...DEFAULT_EQUIP },
      ownedCosmetics: [...FREE_COSMETICS],

      navigate: (screen) => set((s) => ({
        screen,
        battleSession: screen === 'battle' ? s.battleSession + 1 : s.battleSession,
      })),
      startBattle: () => set((s) => ({
        screen: 'battle',
        battleSession: s.battleSession + 1,
      })),
      setBattleConfig: (patch) => set((s) => ({
        battleConfig: { ...s.battleConfig, ...patch },
      })),
      openLesson: (id) => set((s) => ({
        activeLessonId: id,
        screen: 'battle',
        battleSession: s.battleSession + 1,
      })),
      closeLesson: () => set({ activeLessonId: null }),
      setSelectedMobile: (id) => {
        if (!MOBILES.some((m) => m.id === id)) return;
        set({ selectedMobileId: id });
      },
      setSelectedPilot: (id) => {
        if (id !== null && !get().ownedPilots.some((p) => p.id === id)) return;
        set({ selectedPilotId: id });
      },
      setHero: (id) => set({ heroId: id }),
      setPlayerName: (name) => set({ playerName: name.slice(0, 12) }),
      setHd: (patch) => set(patch),
      // Se pone el set; si aún no es suyo, lo compra con oro.
      wearOutfit: (id) => {
        const s = get();
        const item = OUTFITS.find((o) => o.id === id);
        if (!item) return false;
        if (s.ownedOutfits.includes(id)) { set({ outfit: id }); return true; }
        if (s.profile.coins < item.price) return false;
        set({ outfit: id, ownedOutfits: [...s.ownedOutfits, id], profile: { ...s.profile, coins: s.profile.coins - item.price } });
        return true;
      },
      // Igual con las piezas del avatar: se ponen, y si no son suyas, se compran.
      wearPiece: (id) => {
        const s = get(); const item = PIECES.find((p) => p.id === id);
        if (!item) return false;
        const avatar = { ...s.avatar, [item.slot]: id };
        if (s.ownedPieces.includes(id)) { set({ avatar }); return true; }
        if (s.profile.coins < item.price) return false;
        set({ avatar, ownedPieces: [...s.ownedPieces, id], profile: { ...s.profile, coins: s.profile.coins - item.price } });
        return true;
      },
      removePiece: (slot) => set((s) => ({ avatar: { ...s.avatar, [slot]: null } })),
      setLoadout: (items) => {
        const valid = items.filter((id) => ITEMS.some((i) => i.id === id)).slice(0, 2);
        set({ loadout: valid });
      },
      addXp: (n) => set((s) => ({ profile: { ...s.profile, xp: s.profile.xp + n } })),
      addCoins: (n) => set((s) => ({ profile: { ...s.profile, coins: s.profile.coins + n } })),
      addGems: (n) => set((s) => ({ profile: { ...s.profile, gems: s.profile.gems + n } })),
      grantBattle: (win, shots) => {
        get().ensureMissions();
        set((s) => {
          const passive = s.selectedPilotId ? PILOT_MAP[s.selectedPilotId]?.passive : undefined;
          const xpMultiplier = passive?.type === 'xpBonus' ? 1+passive.value : 1;
          const coinMultiplier = passive?.type === 'coinBonus' ? 1+passive.value : 1;
          const profile = {
            ...s.profile,
            xp: s.profile.xp + Math.round((win ? 80 : 30)*xpMultiplier),
            coins: s.profile.coins + Math.round((win ? 120 : 40)*coinMultiplier),
            gems: s.profile.gems + (win ? 10 : 3),
          };
          const progress = { ...s.missions.progress };
          progress.win1 = (progress.win1 ?? 0) + (win ? 1 : 0);
          progress.shots10 = (progress.shots10 ?? 0) + shots;
          const mastery = {
            ...s.mastery,
            [s.selectedMobileId]: (s.mastery[s.selectedMobileId] ?? 0) + shots * 2,
          };
          return { profile, missions: { ...s.missions, progress }, mastery };
        });
      },
      completeLesson: (id, success) => {
        get().ensureMissions();
        set((s) => {
          const progress = { ...s.missions.progress };
          progress.lesson1 = (progress.lesson1 ?? 0) + (success ? 1 : 0);
          return {
            lessonProgress: { ...s.lessonProgress, [id]: success ? 'success' : 'fail' },
            profile: {
              ...s.profile,
              xp: s.profile.xp + (success ? 60 : 15),
              coins: s.profile.coins + (success ? 40 : 10),
            },
            missions: { ...s.missions, progress },
          };
        });
      },
      setCosmetic: (slot, id) => {
        if (!get().ownedCosmetics.includes(cosmeticKey({ slot, id }))) return;
        set((s) => ({ equip: { ...s.equip, [slot]: id } }));
      },
      buyCosmetic: (slot, id) => {
        const s = get();
        const item = COSMETICS.find((x) => x.slot === slot && x.id === id);
        const key = cosmeticKey({ slot, id });
        if (!item || s.ownedCosmetics.includes(key) || s.profile.coins < item.price) return false;
        set({ profile: { ...s.profile, coins: s.profile.coins - item.price }, ownedCosmetics: [...s.ownedCosmetics, key], equip: { ...s.equip, [slot]: id } });
        return true;
      },
      performSummon: (times) => {
        const cost = times === 10 ? MULTI_COST : SINGLE_COST * times;
        const s = get();
        if (s.profile.gems < cost) return null;
        const outcome = summon(times, s.ownedPilots, s.gacha.pityUR, s.gacha.pitySR);
        const owned = s.ownedPilots.map((p) => ({ ...p }));
        let coins = s.profile.coins;
        for (const r of outcome.results) {
          const existing = owned.find((p) => p.id === r.pilotId);
          if (existing) {
            existing.count += 1;
            existing.affinity += 2;
            coins += r.coinsBack;
          } else {
            owned.push({ id: r.pilotId, affinity: 1, count: 1 });
          }
        }
        const entry = outcome.results.map((r) => ({
          pilotId: r.pilotId, rarity: r.rarity, at: Date.now(),
        }));
        set({
          ownedPilots: owned,
          profile: { ...s.profile, gems: s.profile.gems - cost, coins },
          gacha: {
            pityUR: outcome.pityUR,
            pitySR: outcome.pitySR,
            pulls: s.gacha.pulls + times,
            history: [...entry, ...s.gacha.history].slice(0, 40),
          },
        });
        return outcome.results;
      },
      claimMission: (id) => {
        const def = MISSION_DEFS.find((m) => m.id === id);
        if (!def) return;
        const s = get();
        if ((s.missions.progress[id] ?? 0) < def.target) return;
        if (s.missions.claimed.includes(id)) return;
        set({
          profile: {
            ...s.profile,
            coins: s.profile.coins + def.reward.coins,
            gems: s.profile.gems + def.reward.gems,
          },
          missions: { ...s.missions, claimed: [...s.missions.claimed, id] },
        });
      },
      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
      ensureMissions: () => {
        const today = todayKey();
        const s = get();
        if (s.missions.date === today) return;
        set({ missions: { date: today, progress: emptyMissionProgress(), claimed: [] } });
      },
      resetProgress: () => set({
        profile: { ...defaultProfile },
        selectedMobileId: 'drakonyx',
        selectedPilotId: 'raven',
        loadout: ['heal', 'windscreen'],
        ownedPilots: defaultOwned.map((p) => ({ ...p })),
        lessonProgress: {},
        gacha: { pityUR: 0, pitySR: 0, pulls: 0, history: [] },
        missions: { date: todayKey(), progress: emptyMissionProgress(), claimed: [] },
        mastery: {},
        equip: { ...DEFAULT_EQUIP },
        ownedCosmetics: [...FREE_COSMETICS],
      }),
    }),
    {
      name: 'aoaw-save',
      storage: createJSONStorage(() => idbStorage),
      merge: (saved,current) => {
        const previous = saved as Partial<GameStore> | undefined;
        if (!previous) return current;
        const owned = previous.ownedPilots ?? [];
        const added = defaultOwned.filter(p => !owned.some(v => v.id === p.id));
        const gift = previous.shopGift ? 0 : SHOP_GIFT;
        return {...current,...previous,
          shopGift: true, profile: {...current.profile,...previous.profile, coins:(previous.profile?.coins ?? 0)+gift},
          battleConfig:{...defaultBattle,...previous.battleConfig},
          ownedPilots:[...owned,...added],
          equip: {...DEFAULT_EQUIP,...previous.equip},
          ownedCosmetics: [...new Set([...FREE_COSMETICS,...(previous.ownedCosmetics ?? [])])],
        };
      },
      partialize: (state) => ({
        profile: state.profile,
        settings: state.settings,
        selectedMobileId: state.selectedMobileId,
        selectedPilotId: state.selectedPilotId,
        loadout: state.loadout,
        heroId: state.heroId,
        playerName: state.playerName,
        rider: state.rider,
        outfit: state.outfit,
        ownedOutfits: state.ownedOutfits,
        avatar: state.avatar,
        ownedPieces: state.ownedPieces,
        shopGift: state.shopGift,
        hdMap: state.hdMap,
        hdMode: state.hdMode,
        battleConfig: state.battleConfig,
        ownedPilots: state.ownedPilots,
        lessonProgress: state.lessonProgress,
        gacha: state.gacha,
        missions: state.missions,
        mastery: state.mastery,
        equip: state.equip,
        ownedCosmetics: state.ownedCosmetics,
      }) as unknown as GameStore,
    },
  ),
);

export function pilotDisplayName(id: string | null): string {
  if (!id) return 'Sin piloto';
  return PILOT_MAP[id]?.name ?? 'Piloto';
}

export function battleLoadoutItems(loadout: string[]): string[] {
  const out: string[] = [];
  for (const id of loadout) {
    const item = ITEMS.find((i) => i.id === id);
    if (!item) continue;
    out.push(id, id);
    if (out.length >= 5) break;
  }
  return out;
}
