export type ShotRank = { label: string; damage: number };

export function shotRank(angle: number,direct = false): ShotRank {
  if (angle >= 78 && direct) return {label:'Súper tiro',damage:.15};
  if (angle >= 65) return {label:'Ultra alto',damage:.10};
  if (angle >= 50) return {label:'Alto',damage:.07};
  if (angle >= 25) return {label:'Medio',damage:.04};
  return {label:'Bajo',damage:.02};
}
