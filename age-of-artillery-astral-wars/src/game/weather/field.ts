import type { FieldKind, FieldZone, ProjectileRuntime } from '../types';

export const FIELD_INFO: Record<FieldKind,{name: string; color: number; description: string}> = {
  tornado: {name:'Tornado',color:0x76e9c4,description:'Levanta el disparo y reduce su avance horizontal.'},
  thunder: {name:'Trueno',color:0xa4a4ff,description:'Añade 10% de daño y puede aturdir: el rival tarda 45 de delay más en volver a jugar.'},
  laser: {name:'Láser astral',color:0xff82d3,description:'Acelera horizontalmente el proyectil al cruzar.'},
  solar: {name:'Luz solar',color:0xffd577,description:'Refuerza el daño 14% y excava 8 px extra si el proyectil ya excava.'},
  lunar: {name:'Luz lunar',color:0xa5deff,description:'Reduce la caída del proyectil después de cruzar el velo.'},
};

export function applyField(zone: FieldZone | undefined,p: ProjectileRuntime): boolean {
  if (!zone || p.fieldTouched || p.x < zone.x-zone.width/2 || p.x > zone.x+zone.width/2 ||
    p.y < zone.top || p.y > zone.bottom) return false;
  p.fieldTouched = true;
  switch (zone.kind) {
    case 'tornado': p.vy -= 205; p.vx *= 0.87; break;
    case 'thunder':
      p.config = { ...p.config,damage:p.config.damage*1.10,
        status:p.config.status ?? (p.config.damage > 0 ? {kind:'shock',turns:1,dps:0,chance:.65} : undefined) }; break;
    case 'laser': p.vx *= 1.18; break;
    case 'solar':
      p.config = { ...p.config,damage:p.config.damage*1.14,
        carveRadius:p.config.carveRadius > 0 ? p.config.carveRadius+8 : 0 }; break;
    case 'lunar':
      p.vy -= 95;
      p.config = { ...p.config,gravityScale:p.config.gravityScale*.72 }; break;
  }
  return true;
}
