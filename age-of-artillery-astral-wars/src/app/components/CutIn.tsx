import { useEffect, useState } from 'react';
import { onCutIn, type CutIn as Cut } from '../bus';
import { getPilot } from '../../game/data/pilots';
import { MOBILE_MAP } from '../../game/data/mobiles';
import { sceneOf } from '../../game/art/scenery';
import { drawBust } from '../../game/art/pilot-art';
import { css } from '../../game/art/ink';
import { bridge } from '../../game/bridge';
import ArtCanvas from './ArtCanvas';
import MobilePortrait from './MobilePortrait';

/** Banda diagonal que presenta el disparo especial mientras la simulación espera. */
export default function CutIn() {
  const [cut, setCut] = useState<(Cut & { key: number }) | null>(null);
  useEffect(() => {
    let timer = 0;
    const off = onCutIn((c) => {
      window.clearTimeout(timer);
      setCut({ ...c, key: Date.now() });
      timer = window.setTimeout(() => setCut(null), 1500);
    });
    return () => { off(); window.clearTimeout(timer); };
  }, []);
  if (!cut) return null;
  const pilot = getPilot(cut.pilotId);
  const mobile = MOBILE_MAP[cut.mobileId];
  const size = Math.min(560, Math.max(330, window.innerWidth * 0.5));
  const tint = bridge.sim ? css(sceneOf(bridge.sim.map).sky[1]) : '#8fd0ff';
  return (
    <div key={cut.key} className={`cutin${cut.ally ? '' : ' rival'}`} role="status" aria-label={`Disparo especial: ${cut.shotName}`} style={{ ['--cut-tint' as string]: tint }}>
      <div className="cutin-band">
        <div className="cutin-lines" />
        <div className="cutin-face">
          <ArtCanvas w={216} h={260} size={size} px={200} art={`${cut.pilotId}-cut`} draw={(ctx) => { ctx.translate(8, 0); drawBust(ctx, pilot, 'fierce'); }} />
        </div>
        {mobile && <div className="cutin-mobile"><MobilePortrait mobile={mobile} size={size * 0.42} /></div>}
      </div>
      <div className="cutin-title"><small>{pilot?.name ?? mobile?.name}</small><strong>{cut.shotName}</strong></div>
    </div>
  );
}
