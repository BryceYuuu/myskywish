import type { FloatingCityProfile } from '@/lib/floating-city-types';
import { projectFloatingRelief, type ReliefLook, type ReliefPose } from './floating-city-depth';
import { CITY_LIFE_SCENES, type CityLifePoint, type CityLifeRoute as Route } from './city-life-profiles';
export { CITY_LIFE_SCENES } from './city-life-profiles';
export type { CityLifePoint, CityLifeScene } from './city-life-profiles';
type Point = Readonly<{ x: number; y: number }>;
const p = (u: number, v: number): CityLifePoint => ({ u, v });
const clamp = (value: number, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const TAU = Math.PI * 2;
const CIRCLE = Array.from({length: 24},(_,index)=>({x:Math.cos(index/24*TAU),y:Math.sin(index/24*TAU)}));
const bounds = (points:readonly CityLifePoint[]) => ({left:Math.min(...points.map(p=>p.u)),right:Math.max(...points.map(p=>p.u)),top:Math.min(...points.map(p=>p.v)),bottom:Math.max(...points.map(p=>p.v))});
const fraction = (value:number) => value-Math.floor(value);
const easeEdge = (phase:number, edge=.14) => {const value=clamp(Math.min(phase,1-phase)/edge);return value*value*(3-2*value);};
const GINKGO = [[0,1.15],[-.62,.25],[-1.13,-.35],[-.98,-.91],[-.4,-1.05],[0,-.72],[.43,-1.04],[1.02,-.8],[1.1,-.3],[.56,.34]] as const;
const LEAF = [[0,1.1],[-.66,.35],[-.68,-.35],[0,-1.2],[.65,-.35],[.57,.39]] as const;

/** Reuses the city's single projective plane, including floating translation.
 * In the no-WebGL fallback, the artwork and every effect use the same flat pose. */
export function cityLifePoint(point: CityLifePoint, pose: ReliefPose, look: ReliefLook, profile: FloatingCityProfile, projected = true): Point {
  const source = projected ? projectFloatingRelief(point.u, point.v, look, profile) : point;
  return { x: pose.x + source.u * pose.width, y: pose.y + source.v * pose.height };
}

export function cityLifeSourcePoint(point: Point, pose: ReliefPose, look: ReliefLook, profile: FloatingCityProfile, projected = true): CityLifePoint {
  const target = { u: (point.x - pose.x) / pose.width, v: (point.y - pose.y) / pose.height };
  if (!projected) return target;
  let { u, v } = target;
  // This smooth, bounded rigid-plane transform converges in two iterations;
  // four retain subpixel agreement even at the largest supported detail zoom.
  for (let index = 0; index < 4; index++) {
    const current = projectFloatingRelief(u, v, look, profile);
    const du = projectFloatingRelief(u + .0001, v, look, profile);
    const dv = projectFloatingRelief(u, v + .0001, look, profile);
    const a = (du.u-current.u)/.0001, b = (dv.u-current.u)/.0001;
    const c = (du.v-current.v)/.0001, d = (dv.v-current.v)/.0001;
    const determinant = a*d-b*c;
    if (Math.abs(determinant) < 1e-8) break;
    const dx = current.u-target.u, dy = current.v-target.v;
    u -= (d*dx-b*dy)/determinant; v -= (-c*dx+a*dy)/determinant;
  }
  return { u, v };
}

export function cityLifeContains(point: CityLifePoint, polygon: readonly CityLifePoint[]) {
  let inside = false;
  for (let i = 0, j = polygon.length-1; i < polygon.length; j = i++) {
    const a = polygon[i], b = polygon[j];
    if ((a.v > point.v) !== (b.v > point.v) && point.u < (b.u-a.u)*(point.v-a.v)/(b.v-a.v)+a.u) inside = !inside;
  }
  return inside;
}

/** A vehicle appears behind scenery, crosses once, then leaves a quiet interval.
 * Visibility reaches zero at both ends, so wrapping never teleports a vehicle. */
export function cityLifeJourney(time: number, route: Route) {
  const phase = ((time / route.seconds + .12) % 1 + 1) % 1;
  const progress = clamp(phase / route.visible);
  const edge = clamp(Math.min(progress, 1-progress) / .12);
  return { u: mix(route.from.u,route.to.u,progress), v: mix(route.from.v,route.to.v,progress),
    opacity: phase < route.visible ? edge*edge*(3-2*edge) : 0, progress };
}

type LifeFrame = {
  pose: ReliefPose; look: ReliefLook; profile: FloatingCityProfile; projected: boolean;
  time: number; delta: number; daylight: number; frozen: boolean; pointer?: Point;
};

/** One renderer per scene, driven by the existing sky clock. Small fixed arrays
 * are created here, never per-frame canvases, particles, timers or React state. */
export function createCityLifeRenderer(profile: FloatingCityProfile) {
  const scene = CITY_LIFE_SCENES[profile.id];
  const waterBounds=scene?.water?bounds(scene.water):undefined;
  const mistBounds=scene?.mist?bounds(scene.mist):undefined;
  const seed=[...profile.id].reduce((value,letter)=>value+letter.charCodeAt(0),0);
  const particles=Array.from({length:scene?.drift?.count??0},(_,i)=>({
    x:fraction(Math.sin(seed+i*71.7)*4358.25),phase:fraction(Math.sin(seed*1.7+i*31.3)*8421.37),
    size: .7+fraction(Math.sin(seed*2.1+i*13.1)*1371.35)*.6,
  }));
  const reflections=Array.from({length:scene?.water?22:0},(_,i)=>({
    x:fraction(Math.sin(seed+i*37.3)*7319.3),y:(i+.5)/22,phase:i*1.71,
  }));
  let waterResponse = 0;
  let ripple = p(waterBounds?(waterBounds.left+waterBounds.right)/2:.5,waterBounds?(waterBounds.top+waterBounds.bottom)/2:.5);
  return {
    draw(context: CanvasRenderingContext2D, frame: LifeFrame) {
      if (!scene) return { kind: 'cloud-sea', waterResponse: 0 };
      const { pose, look, projected, time, daylight } = frame;
      const project = (u:number,v:number) => cityLifePoint({u,v},pose,look,profile,projected);
      const move = (u:number,v:number) => {const pixel=project(u,v);context.moveTo(pixel.x,pixel.y);};
      const line = (u:number,v:number) => {const pixel=project(u,v);context.lineTo(pixel.x,pixel.y);};
      const path = (points: readonly CityLifePoint[], close = false) => {
        context.beginPath();
        for(let i=0;i<points.length;i++){const point=points[i];if(i)line(point.u,point.v);else move(point.u,point.v);}
        if(close)context.closePath();
      };
      const ellipse = (u:number,v:number,rx:number,ry:number) => {
        context.beginPath();
        for(let i=0;i<CIRCLE.length;i++){const point=CIRCLE[i],x=u+point.x*rx,y=v+point.y*ry;if(i)line(x,y);else move(x,y);}
        context.closePath();
      };
      context.save();
      const unit = Math.max(.4,pose.width/profile.sourceWidth);
      // The artwork can fit in a 600px-high viewport. Effects retain a small
      // CSS-pixel floor there instead of disappearing into subpixel strokes.
      const readableUnit = Math.max(.85,unit);
      if (scene.water && waterBounds) {
        context.save();
        const sourcePointer=frame.pointer ? cityLifeSourcePoint(frame.pointer,pose,look,profile,projected) : undefined;
        const overWater=!!sourcePointer&&cityLifeContains(sourcePointer,scene.water);
        if(!frame.frozen) {
          const easing=1-Math.exp(-Math.max(0,frame.delta)*3.4);
          waterResponse=mix(waterResponse,overWater?1:0,easing);
          if(overWater&&sourcePointer) ripple=p(mix(ripple.u,sourcePointer.u,easing),mix(ripple.v,sourcePointer.v,easing));
        }
        path(scene.water,true);context.clip();
        const waterWidth=waterBounds.right-waterBounds.left,waterHeight=waterBounds.bottom-waterBounds.top;
        for(const reflection of reflections) {
          const v=waterBounds.top+reflection.y*waterHeight+Math.sin(time*.34+reflection.phase)*waterHeight*.016;
          const u=waterBounds.left+reflection.x*waterWidth+Math.sin(time*.4+reflection.phase)*waterWidth*.075;
          const span=Math.min(.013,waterWidth*.18)*(.55+.45*(.5+.5*Math.sin(time*.85+reflection.phase)));
          const alpha=(.22+.21*(.5+.5*Math.sin(time*.72+reflection.phase)))*(1-daylight*.12);
          context.strokeStyle=`rgba(${daylight>.5?'234,248,237':'242,213,165'},${alpha})`;
          context.lineWidth=1.2*readableUnit;context.beginPath();move(u-span,v);line(u,v-.0006);line(u+span,v+.0002);context.stroke();
        }
        if(waterResponse>.002) for(let ring=0;ring<3;ring++) {
          const phase=fraction(time*.28+ring/3);
          context.strokeStyle=`rgba(230,246,236,${waterResponse*(1-phase)*.4})`;
          context.lineWidth=readableUnit;ellipse(ripple.u,ripple.v,.003+phase*.014,.001+phase*.006);context.stroke();
        }
        if(scene.boat) {
          const boat=cityLifeJourney(time,scene.boat),{u,v}=boat;
          const direction=Math.atan2((scene.boat.to.v-scene.boat.from.v)*(profile.sourceHeight??941),(scene.boat.to.u-scene.boat.from.u)*profile.sourceWidth);
          const fx=Math.cos(direction),fy=Math.sin(direction),scale=scene.boat.style==='launch'?1.8:1.5;
          const boatPoint=(along:number,across:number) => ({u:u+(fx*along-fy*across)/profile.sourceWidth*scale,v:v+(fy*along+fx*across)/(profile.sourceHeight??941)*scale});
          const vertex=(along:number,across:number,first=false) => {const point=boatPoint(along,across);if(first)move(point.u,point.v);else line(point.u,point.v);};
          context.globalAlpha=boat.opacity;
          for(let wake=0;wake<3;wake++) {
            const shift=fraction(time*.3+wake/3);
            context.strokeStyle=`rgba(222,239,220,${(1-shift)*.43})`;context.lineWidth=readableUnit;
            context.beginPath();vertex(-9-shift*17,-3-shift*6,true);vertex(-6,0);vertex(-9-shift*17,3+shift*6);context.stroke();
          }
          context.fillStyle=daylight>.5?'#594b43':'#726251';
          context.beginPath();vertex(12,0,true);vertex(5,4);vertex(-9,3);vertex(-10,-3);vertex(5,-4);context.closePath();context.fill();
          context.strokeStyle='rgba(228,215,184,.65)';context.lineWidth=.8*readableUnit;context.stroke();
          context.fillStyle=daylight>.5?'#d8c8aa':'#c1ae8b';
          context.beginPath();vertex(4,-2.3,true);vertex(4,2.3);vertex(-5,2.3);vertex(-5,-2.3);context.closePath();context.fill();
          if(scene.boat.style==='launch') {
            context.strokeStyle=daylight>.5?'rgba(80,119,126,.8)':'rgba(255,222,158,.72)';context.lineWidth=1.5*readableUnit;
            context.beginPath();vertex(-3,-1.3,true);vertex(2,-1.3);vertex(2,1.3);vertex(-3,1.3);context.stroke();
          }
          if(scene.boat.style==='sail') {
            // A tiny side-lit sail, still far below the visual weight of a wish.
            context.fillStyle=`rgba(229,229,210,${.6+daylight*.18})`;
            context.beginPath();move(u,v-.028);line(u+.01,v-.004);line(u,v-.004);context.closePath();context.fill();
            context.strokeStyle='rgba(137,145,142,.65)';context.lineWidth=.65*unit;context.beginPath();move(u,v-.028);line(u,v+.002);context.stroke();
          } else {
            context.fillStyle=`rgba(247,216,158,${.3+.32*(1-daylight)})`;ellipse(u,v,.001,.0012);context.fill();
          }
        }
        context.restore();
      }
      if(scene.train) {
        context.save();
        const journey=cityLifeJourney(time,scene.train);
        const dx=scene.train.to.u-scene.train.from.u,dy=scene.train.to.v-scene.train.from.v;
        context.globalAlpha=journey.opacity;
        for(let car=0;car<3;car++) {
          const offset=(car-1)*.115,u=journey.u-dx*offset,v=journey.v-dy*offset,length=.0047,slope=dy/dx;
          context.beginPath();move(u-length,v-length*slope-.0027);line(u+length,v+length*slope-.0027);line(u+length,v+length*slope+.0013);line(u-length,v-length*slope+.0013);context.closePath();
          context.fillStyle=daylight>.5?'rgba(211,224,226,.96)':'rgba(194,209,220,.86)';context.fill();
          context.strokeStyle=`rgba(255,224,169,${.55+.35*(1-daylight)})`;context.lineWidth=1.4*readableUnit;
          context.beginPath();move(u-length*.72,v-length*.72*slope-.0007);line(u+length*.72,v+length*.72*slope-.0007);context.stroke();
        }
        context.restore();
      }
      if(scene.mist&&mistBounds) {
        context.save();path(scene.mist,true);context.clip();
        const width=mistBounds.right-mistBounds.left,height=mistBounds.bottom-mistBounds.top;
        for(let puff=0;puff<3;puff++) {
          const shift=Math.sin(time*(scene.mistSpeed??.045)*2.8+puff*1.6)*width*.17;
          const u=mistBounds.left+width*(.23+puff*.25)+shift,v=mistBounds.top+height*(.53+Math.sin(time*.14+puff)*.1);
          for(let feather=5;feather>0;feather--) {
            context.fillStyle=`rgba(${daylight>.5?'232,241,241':'174,195,218'},${.023+(1-daylight)*.007})`;
            ellipse(u,v,width*(.1+feather*.032),height*(.04+feather*.031));context.fill();
          }
        }
        context.restore();
      }
      if(scene.drift) {
        const field=scene.drift,{area,kind}=field,width=area.right-area.left,height=area.bottom-area.top;
        const color=field.color??(kind==='rain'?[204,220,228]:[225,235,243]);
        for(let i=0;i<particles.length;i++) {
          const particle=particles[i],phase=fraction(time/field.seconds*(.72+particle.size*.38)+particle.phase),fade=easeEdge(phase,.16);
          // Slow, differently phased paths; the soft fade occurs before wrapping.
          const u=area.left+width*particle.x+Math.sin(time*.33+i*2.3)*width*.095+Math.sin(time*.71+i)*width*.014;
          const v=kind==='fireflies'?area.top+height*particle.phase+Math.sin(time*.28+i)*height*.14:area.top+height*phase;
          const visible=kind==='fireflies'?(.42+.2*(1-daylight))*(.55+.45*Math.sin(time*.85+i)**2):kind==='rain'?.35+.1*daylight:kind==='dust'?.44:kind==='snow'?.66+.13*daylight:.76+.12*daylight;
          const alpha=fade*visible;
          context.fillStyle=`rgba(${color.join(',')},${alpha})`;context.strokeStyle=`rgba(${color.join(',')},${alpha})`;
          const pixels=(kind==='snow'?2.1:kind==='fireflies'?1.7:kind==='dust'?1.55:4.7)*particle.size*readableUnit;
          const rx=pixels/pose.width,ry=pixels/pose.height;
          if(kind==='rain') {
            context.lineWidth=.85*readableUnit;context.beginPath();move(u,v);line(u-.002,v+.012*particle.size);context.stroke();
          } else if(kind==='dust'||kind==='fireflies'||kind==='snow') {
            if(kind==='fireflies') {
              context.fillStyle=`rgba(${color.join(',')},${alpha*.17})`;ellipse(u,v,rx*2.6,ry*2.6);context.fill();
              context.fillStyle=`rgba(${color.join(',')},${alpha})`;
            }
            ellipse(u,v,rx,ry*(kind==='snow'?1.05:.8));context.fill();
          } else {
            const angle=time*(.48+particle.size*.17)+i*1.7,c=Math.cos(angle),s=Math.sin(angle),flutter=.6+.4*Math.abs(Math.sin(time*.9+i));
            const silhouette=kind==='ginkgo'?GINKGO:LEAF;
            // Leaf silhouettes keep their pixel proportions at a wide overview.
            // The fan notch and stem make ginkgo read as foliage, not sparkles.
            const leafPoint=(x:number,y:number,first=false)=>{
              const dx=(c*x*flutter-s*y)*rx,dy=(s*x*flutter+c*y)*ry;
              if(first)move(u+dx,v+dy);else line(u+dx,v+dy);
            };
            context.beginPath();for(let vertex=0;vertex<silhouette.length;vertex++){const point=silhouette[vertex];leafPoint(point[0],point[1],vertex===0);}context.closePath();context.fill();
            context.strokeStyle=`rgba(${kind==='petals'?'247,229,228':'234,218,163'},${alpha*.62})`;context.lineWidth=.65*readableUnit;
            context.beginPath();leafPoint(0,1.4,true);leafPoint(0,-.45);context.stroke();
          }
        }
      }
      if(scene.birds) {
        const flock=scene.birds,journey=cityLifeJourney(time,flock);
        const flight=journey.progress;
        context.strokeStyle=`rgba(${daylight>.5?(flock.kind==='gull'?'237,237,224':'82,95,112'):'195,205,219'},${journey.opacity*(daylight>.5?.78:.59)})`;
        context.lineWidth=(flock.kind==='gull'?1.2:1.1)*readableUnit;
        for(let i=0;i<flock.count;i++) {
          const u=journey.u-i*.013,v=journey.v+Math.sin(flight*Math.PI)*flock.arc+i*.006;
          const wing=Math.sin(time*(flock.kind==='swift'?3.2:2.1)+i*1.8)*.0045;
          const span=flock.kind==='swift'?.006:.008;
          context.beginPath();move(u-span,v+wing);line(u-span*.45,v+wing*.6-.0009);line(u,v);line(u+span*.45,v+wing*.6-.0009);line(u+span,v+wing);context.stroke();
        }
      }
      if(scene.windows&&daylight<.97) {
        const night=1-daylight;
        for(let i=0;i<scene.windows.length;i++) {
          const point=scene.windows[i],breath=.66+.34*Math.sin(time*.52+i*2.1);
          // Tiny existing-building highlights, never free-floating wish markers.
          context.strokeStyle=`rgba(239,206,157,${night*.62*breath})`;context.lineWidth=2*readableUnit;
          context.beginPath();move(point.u-.0011,point.v);line(point.u+.0011,point.v);context.stroke();
        }
      }
      if(scene.stream) {
        const stream=scene.stream;
        const pointAt=(phase:number)=>{
          const amount=clamp(phase)*(stream.length-1),index=Math.min(stream.length-2,Math.floor(amount));
          return p(mix(stream[index].u,stream[index+1].u,amount-index),mix(stream[index].v,stream[index+1].v,amount-index));
        };
        context.strokeStyle=`rgba(220,239,239,${.11+daylight*.07})`;context.lineWidth=4*readableUnit;path(stream);context.stroke();
        for(let segment=0;segment<5;segment++) {
          const phase=fraction(time*.31+segment/5),head=pointAt(phase),tail=pointAt(phase-.075),middle=pointAt(phase-.0375);
          const alpha=easeEdge(phase)*(.56+daylight*.16);
          context.strokeStyle=`rgba(225,244,242,${alpha})`;context.lineWidth=1.9*readableUnit;
          context.beginPath();move(tail.u,tail.v);line(middle.u,middle.v);line(head.u,head.v);context.stroke();
        }
      }
      context.restore();
      return { kind: scene.id, waterResponse };
    },
  };
}
