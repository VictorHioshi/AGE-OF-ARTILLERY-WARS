export type MissionMetric = 'wins' | 'lessons' | 'shots';

export interface MissionDef {
  id: string;
  title: string;
  desc: string;
  metric: MissionMetric;
  target: number;
  reward: { coins: number; gems: number };
}

// Misiones diarias locales (sin servidor). Se reinician por fecha local.
export const MISSION_DEFS: MissionDef[] = [
  {
    id: 'win1',
    title: 'Primera sangre astral',
    desc: 'Gana una partida contra bots.',
    metric: 'wins',
    target: 1,
    reward: { coins: 90, gems: 10 },
  },
  {
    id: 'lesson1',
    title: 'Estudiante de la Academia',
    desc: 'Completa una lección de la Astral Academy.',
    metric: 'lessons',
    target: 1,
    reward: { coins: 60, gems: 5 },
  },
  {
    id: 'shots10',
    title: 'Artillero en prácticas',
    desc: 'Dispara 10 proyectiles en partidas.',
    metric: 'shots',
    target: 10,
    reward: { coins: 45, gems: 3 },
  },
];

export function todayKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function emptyMissionProgress(): Record<string, number> {
  return Object.fromEntries(MISSION_DEFS.map((m) => [m.id, 0]));
}
