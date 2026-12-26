'use client';

import { District } from '../landmarks/district';
import type { SculptProps } from '../landmarks/kit';
import { EgretFlight } from './egrets';
import { teaFragment, teaVertex } from './teahouse';
import { QinhuaiBoats } from './boats';
import { qinhuai } from './river';
import { buildQinhuai } from './waterfront';

const finish = {
  foliage: ['#314e4b', '#627449', '#335b55', '#c4995a'],
  vertex: teaVertex,
  fragment: `
    // Blue ambient bounce on the roof courses, warm eaves and a darker river wall.
    if(k==2.) col+=vec3(.012,.024,.054)*(.6+.4*side)*lit;
    if(k==5. && p.y<.425) col*=vec3(.55,.62,.78);
    // Let a few neighbouring rooms settle into darkness at different times.
    // Sunlit panes stay steady. These same colours reach the river mirror.
    if(k==23.) {
      float room=floor(wall.x*1.46)+floor(p.y*1.27)*4.+floor(p.z*.47);
      float dim=smoothstep(.59,.92,sin(uTime*.46+room*2.21));
      col*=vec3(.83,.66,.58)*(1.-.58*dim*lit);
    }
    if(k==24. || k==1.) {
      float wind=sin(uTime*1.59+p.x*.91+p.z*.65);
      float flutter=sin(uTime*3.08+p.y*7.+p.x*2.);
      if(k==24.) col+=vec3(.78,.07,.009)*(.29+.58*lit);
      col*=1.+lit*(.15*wind+.059*flutter);
    }
    ${teaFragment}
  `,
};

export default function Qinhuai({cityId,terrain,u,paused}: SculptProps & {paused:boolean}) {
  return <>
    <District cityId={cityId} terrain={terrain} u={u} span={56} waterfront={qinhuai} build={buildQinhuai} finish={finish}/>
    <group position={[qinhuai.x, 0, qinhuai.z]}>
      <EgretFlight u={u} paused={paused}/>
      <QinhuaiBoats u={u} paused={paused}/>
    </group>
  </>;
}
