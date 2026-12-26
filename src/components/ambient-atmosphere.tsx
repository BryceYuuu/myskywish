'use client';

import { useEffect, useRef } from 'react';
import { createNebulaTexture } from './ambient-nebula';

type Props = { reducedMotion: boolean; paused?: boolean; snowfall?: boolean };
type Star = { x: number; y: number; depth: number; phase: number; bright: boolean };
type Flake = { x: number; y: number; depth: number; phase: number; size: number; speed: number; drift: number; warmth: number; melt: number };
type Ripple = { x: number; y: number; born: number };
const noise = (index: number) => { const value = Math.sin(index * 127.1 + 311.7) * 43758.5453; return value - Math.floor(value); };

/** A distant galaxy behind the globe, plus optional winter snowfall that warms and melts near the cursor lantern. */
export default function AmbientAtmosphere({ reducedMotion, paused = false, snowfall = false }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const settings = useRef({reducedMotion, paused, snowfall});
  settings.current = {reducedMotion, paused, snowfall};
  const synchronize = useRef<(() => void) | null>(null);
  useEffect(() => { synchronize.current?.(); }, [reducedMotion, paused, snowfall]);

  useEffect(() => {
    const element = canvas.current, container = root.current;
    if (!element || !container) return;
    let context: CanvasRenderingContext2D | null = null;
    try { context = element.getContext('2d'); } catch { /* The CSS atmosphere remains visible. */ }
    if (!context) return;
    const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
    const systemMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const stars: Star[] = Array.from({length:310}, (_, index) => ({x:noise(index + 1),y:noise(index + 107),depth:.18 + noise(index + 311) * .82,phase:noise(index + 591) * Math.PI * 2,bright:index % 31 === 0}));
    const flakes: Flake[] = Array.from({length:144}, (_, index) => {
      const layer = index % 9 === 0 ? 2 : index % 3 === 0 ? 1 : 0;
      const depth = layer === 2 ? .84 + noise(index + 701) * .16 : layer === 1 ? .46 + noise(index + 733) * .34 : .14 + noise(index + 769) * .28;
      return {
        x: noise(index + 811), y: noise(index + 853), depth,
        phase: noise(index + 887) * Math.PI * 2,
        size: layer === 2 ? 3.1 + noise(index + 911) * 2.1 : layer === 1 ? 1.45 + noise(index + 941) * 1.1 : .75 + noise(index + 977) * .65,
        speed: .018 + depth * .048,
        drift: (noise(index + 1013) - .35) * .014,
        warmth: 0, melt: 0,
      };
    });
    const ripples: Ripple[] = [];
    const snowSprite = (r:number, g:number, b:number, coreAlpha:number) => {
      const s = document.createElement('canvas'); s.width = s.height = 48;
      const c = s.getContext('2d');
      if (c) {
        const grad = c.createRadialGradient(24,24,0,24,24,24);
        grad.addColorStop(0,`rgba(${r},${g},${b},${coreAlpha})`);
        grad.addColorStop(.38,`rgba(${r},${g},${b},${coreAlpha * .52})`);
        grad.addColorStop(1,`rgba(${r},${g},${b},0)`);
        c.fillStyle = grad; c.fillRect(0,0,48,48);
      }
      return s;
    };
    const snowCold = snowSprite(232,243,255,.94), snowWarm = snowSprite(255,222,162,.96);
    let width = innerWidth, height = innerHeight, ratio = 1, frame = 0, previous = 0, elapsed = 0, count = 0;
    let stopped = false, moving = false, contextName = 'reading', suspended = false;
    let needsDraw = true, lastState = '';
    let pointerX = .64, pointerY = .44, targetX = .64, targetY = .44, pointerVisible = 0, targetVisibility = 0;
    let mobile = width < 768, nebula = createNebulaTexture(mobile);
    let invitation: DOMRect | null = null;
    const fog = (red:number, green:number, blue:number) => {
      const sprite = document.createElement('canvas'); sprite.width = sprite.height = 256;
      const brush = sprite.getContext('2d');
      if (brush) {
        const light = brush.createRadialGradient(128,128,0,128,128,128);
        light.addColorStop(0,`rgba(${red},${green},${blue},.24)`);
        light.addColorStop(.38,`rgba(${red},${green},${blue},.10)`);
        light.addColorStop(1,`rgba(${red},${green},${blue},0)`);
        brush.fillStyle = light; brush.fillRect(0,0,256,256);
      }
      return sprite;
    };
    const blueFog = fog(103,152,182), violetFog = fog(149,111,150), goldFog = fog(208,191,163);
    const draw = (timestamp:number) => {
      frame = 0;
      if (stopped || suspended) return;
      if (moving && previous && timestamp - previous < 1000 / (mobile ? 18 : 24)) { frame = requestAnimationFrame(draw); return; }
      const delta = previous ? Math.min(.09,(timestamp-previous)/1000) : 0;
      previous = timestamp;
      if (moving) {
        elapsed += delta;
        pointerX += (targetX-pointerX) * .095; pointerY += (targetY-pointerY) * .095;
        pointerVisible += (targetVisibility-pointerVisible) * .08;
      }
      const world = contextName === 'world', intensity = world ? 1 : .34;
      const parallaxX = (pointerX-.5) * (world ? 48 : 16), parallaxY = (pointerY-.5) * (world ? 32 : 18);
      context!.setTransform(ratio,0,0,ratio,0,0); context!.clearRect(0,0,width,height);
      context!.globalAlpha = intensity;
      const orbit = elapsed * .052;
      const cloudX = Math.sin(orbit) * 28 + parallaxX * .45;
      const cloudY = Math.cos(orbit*.7) * 20 + parallaxY * .45;
      context!.drawImage(nebula.clouds,-width*.08+cloudX,-height*.08+cloudY,width*1.16,height*1.16);
      context!.globalAlpha = intensity * (.52 + Math.sin(elapsed*.12)*.08);
      context!.drawImage(nebula.veil,-width*.12-Math.sin(orbit*.8)*35-parallaxX*.5,-height*.12+Math.sin(orbit*.6)*26-parallaxY*.5,width*1.24,height*1.24);
      // Different motion on the veil and broad halo gives the sky depth at a low frame budget.
      context!.globalAlpha = intensity * .58;
      context!.drawImage(blueFog,width*(.18+.01*Math.sin(orbit*.8))-parallaxX*.3,height*.46-parallaxY*.3,width*.62,height*.52);
      context!.globalAlpha = intensity * .42;
      context!.drawImage(violetFog,width*.59+parallaxX*.7,-height*.13+parallaxY*.7,width*.55,height*.55);
      const starCount = mobile ? 105 : stars.length;
      for (let index=0;index<starCount;index++) {
        const star = stars[index];
        const x = ((star.x * width + Math.sin(elapsed*.032+star.phase)*24 + parallaxX*star.depth) % width + width) % width;
        const y = ((star.y * height - elapsed*(.3+star.depth*.65) + parallaxY*star.depth) % height + height) % height;
        // Keep the mobile headline and desktop invitation free of bright dust.
        const inInvitation = world && invitation && x > invitation.left - 30 && x < invitation.right + 30 && y > invitation.top - 30 && y < invitation.bottom + 30;
        const edge = Math.min(1,Math.max(0,(y-90)/90),Math.max(0,(height-y)/35));
        const opacity = (.27 + star.depth*.40 + Math.sin(elapsed*(.55+star.depth*.25)+star.phase)*.17) * intensity * edge * (inInvitation ? .16 : 1);
        const radius = star.bright ? 1.3 : .35+star.depth*.55;
        context!.globalAlpha = opacity;
        context!.fillStyle = index%7===0 ? '#e6ddd1' : '#bbd2e9';
        context!.beginPath();context!.arc(x,y,radius,0,Math.PI*2);context!.fill();
        if (star.bright) {
          context!.globalAlpha = opacity*.07;
          context!.beginPath();context!.arc(x,y,9,0,Math.PI*2);context!.fill();
          context!.globalAlpha = opacity*.13;
          context!.beginPath();context!.arc(x,y,4,0,Math.PI*2);context!.fill();
          context!.globalAlpha = opacity*.48;context!.fillRect(x-5,y-.25,10,.5);context!.fillRect(x-.25,y-5,.5,10);
        }
      }
      if (finePointer.matches && pointerVisible>.005 && !settings.current.reducedMotion && !systemMotion.matches) {
        context!.globalAlpha = pointerVisible * (world ? .36 : .15);
        context!.drawImage(goldFog,pointerX*width-200,pointerY*height-200,400,400);
        context!.globalAlpha = pointerVisible*.26;
        context!.drawImage(blueFog,pointerX*width-330,pointerY*height-260,660,520);
      }
      if (settings.current.snowfall) {
        const flakeCount = mobile ? 56 : flakes.length;
        const px = pointerX * width, py = pointerY * height;
        const lanternActive = finePointer.matches && pointerVisible > .03 && moving;
        const snowScale = world ? 1 : .82;
        for (let i = 0; i < flakeCount; i++) {
          const f = flakes[i];
          if (moving && delta > 0) {
            f.y += f.speed * delta;
            f.x += (f.drift + Math.sin(elapsed * (.62 + f.depth * .55) + f.phase) * .009 * (0.4 + f.depth)) * delta;
            let fx = ((f.x % 1) + 1) % 1 * width, fy = ((f.y % 1) + 1) % 1 * height;
            // Warm lantern cursor gently parts, illuminates and melts nearby snowflakes.
            if (lanternActive) {
              const dx = fx - px, dy = fy - py;
              const d = Math.hypot(dx, dy);
              const reach = 165 * (0.72 + f.depth * 0.45);
              if (d < reach && d > 1) {
                const influence = (1 - d / reach) * pointerVisible;
                const push = influence * influence * 54 * delta;
                f.x += (dx / d) * (push / Math.max(width, 1));
                f.y += ((dy / d) * push - influence * 22 * delta) / Math.max(height, 1);
                f.warmth = Math.min(1, f.warmth + delta * (3.4 + influence * 4));
                if (d < 56) f.melt = Math.min(1, f.melt + delta * (2.6 + (1 - d / 56) * 3.8));
              } else {
                f.warmth = Math.max(0, f.warmth - delta * 1.4);
                f.melt = Math.max(0, f.melt - delta * 1.8);
              }
            } else {
              f.warmth = Math.max(0, f.warmth - delta * 2);
              f.melt = Math.max(0, f.melt - delta * 2);
            }
            for (let r = ripples.length - 1; r >= 0; r--) {
              const age = elapsed - ripples[r].born;
              if (age > 1.45) { ripples.splice(r, 1); continue; }
              const radius = age * 210;
              const dx = fx - ripples[r].x, dy = fy - ripples[r].y, d = Math.hypot(dx, dy);
              if (Math.abs(d - radius) < 42 && d > 1) {
                const kick = (1 - age / 1.45) * 44 * delta;
                f.x += (dx / d) * (kick / Math.max(width, 1));
                f.y += (dy / d) * (kick / Math.max(height, 1));
                f.warmth = Math.min(1, f.warmth + delta * 3.5);
              }
            }
            if (f.melt >= .98 || f.y > 1.03) {
              f.y = -0.02 - noise(i * 13 + elapsed) * .04;
              f.x = ((f.x + (noise(i * 7 + elapsed) - .5) * .35) % 1 + 1) % 1;
              f.warmth = 0; f.melt = 0;
            }
            if (f.x < -0.04) f.x += 1.08;
            if (f.x > 1.04) f.x -= 1.08;
          }
          const x = (((f.x * width + parallaxX * (.22 + f.depth * .52)) % width) + width) % width;
          const y = (((f.y * height + parallaxY * (.12 + f.depth * .35)) % height) + height) % height;
          const inHero = world && invitation && x > invitation.left - 24 && x < invitation.right + 24 && y > invitation.top - 24 && y < invitation.bottom + 24;
          const edgeFade = Math.min(1, Math.max(0, y / 48), Math.max(0, (height - y) / 42));
          const alive = 1 - f.melt;
          const alpha = (.22 + f.depth * .54) * edgeFade * snowScale * alive * (inHero ? .22 : 1);
          if (alpha < .015) continue;
          const drawRadius = f.size * (1 + f.warmth * .35) * (0.55 + alive * .45) * 2.8;
          if (f.warmth < .92) {
            context!.globalAlpha = alpha * (1 - f.warmth * .78);
            context!.drawImage(snowCold, x - drawRadius, y - drawRadius, drawRadius * 2, drawRadius * 2);
          }
          if (f.warmth > .06) {
            context!.globalAlpha = alpha * Math.min(1, f.warmth * 1.15);
            context!.drawImage(snowWarm, x - drawRadius * 1.25, y - drawRadius * 1.25, drawRadius * 2.5, drawRadius * 2.5);
          }
        }
        // Subtle expanding frost-gold ripples from sky clicks
        if (moving) {
          for (let r = ripples.length - 1; r >= 0; r--) {
            const age = elapsed - ripples[r].born;
            if (age > 1.45) { ripples.splice(r, 1); continue; }
            const p = age / 1.45;
            context!.globalAlpha = (1 - p) * (1 - p) * .22;
            context!.strokeStyle = '#f6dca8';
            context!.lineWidth = 1.1;
            context!.beginPath();
            context!.arc(ripples[r].x, ripples[r].y, 14 + p * 195, 0, Math.PI * 2);
            context!.stroke();
          }
        }
      }
      if (world && invitation) {
        // Feather the reading area, retaining the galaxy around it rather than a dark box.
        const cx = invitation.left + invitation.width * .45, cy = invitation.top + invitation.height * .49;
        const shade = context!.createRadialGradient(cx,cy,0,cx,cy,Math.max(invitation.width,invitation.height)*.7);
        shade.addColorStop(0,'rgba(0,0,0,.87)');shade.addColorStop(.52,'rgba(0,0,0,.7)');shade.addColorStop(1,'rgba(0,0,0,0)');
        context!.globalCompositeOperation='destination-out';context!.globalAlpha=1;context!.fillStyle=shade;context!.fillRect(0,0,width,height);context!.globalCompositeOperation='source-over';
      }
      context!.globalAlpha=1; element.dataset.frame=String(++count);
      if (moving) frame=requestAnimationFrame(draw);
    };
    let observedHero: Element | null = null;
    const refreshInvitation = () => {
      const next = observedHero?.getBoundingClientRect() ?? null;
      const changed = next?.x !== invitation?.x || next?.y !== invitation?.y || next?.width !== invitation?.width || next?.height !== invitation?.height;
      invitation = next;
      return changed;
    };
    const layoutObserver = new ResizeObserver(() => {
      if (!refreshInvitation()) return;
      // A running frame picks up the new mask without resetting its clock.
      // A still scene repaints once when translated text changes the layout.
      if (!moving && !suspended) draw(performance.now());
    });
    const update = () => {
      const home=document.querySelector('.home-scene');
      contextName=home ? home.classList.contains('is-journey') ? 'journey' : 'world' : 'reading';
      const hero=home?.querySelector('.hero-copy')??null;
      if (hero !== observedHero) {
        layoutObserver.disconnect();observedHero=hero;
        if (hero) layoutObserver.observe(hero);
        if (refreshInvitation()) needsDraw=true;
      }
      suspended=document.hidden || contextName==='journey' || settings.current.paused || Boolean(document.querySelector('[role="dialog"]'));
      moving=!suspended && !settings.current.reducedMotion && !systemMotion.matches;
      const state = `${contextName}:${suspended}:${moving}:${finePointer.matches}:${settings.current.snowfall}`;
      if (state === lastState && !needsDraw) return;
      lastState=state;needsDraw=false;
      container.dataset.context=contextName;container.dataset.suspended=String(suspended);container.dataset.motion=moving?'running':'still';container.dataset.snow=String(settings.current.snowfall);
      if (!moving || !finePointer.matches) { targetVisibility=pointerVisible=0;container.dataset.pointer='false'; }
      cancelAnimationFrame(frame);frame=0;previous=0;
      if (!suspended) draw(performance.now());
    };
    const resize = () => {
      width=innerWidth;height=innerHeight;ratio=Math.min(devicePixelRatio||1,width<768?1:.85);
      if (mobile !== (width < 768)) { mobile=width<768;nebula=createNebulaTexture(mobile); }
      element.width=Math.ceil(width*ratio);element.height=Math.ceil(height*ratio);needsDraw=true;update();
    };
    const pointer = (event:PointerEvent) => {
      if (event.pointerType!=='mouse' || !finePointer.matches || !moving) return;
      targetX=event.clientX/width;targetY=event.clientY/height;targetVisibility=1;container.dataset.pointer='true';
      container.dataset.pointerX=targetX.toFixed(3);container.dataset.pointerY=targetY.toFixed(3);
    };
    const leave = () => {targetVisibility=0;container.dataset.pointer='false';};
    const ripple = (event:PointerEvent) => {
      if (event.pointerType!=='mouse' || !finePointer.matches || !moving || !settings.current.snowfall) return;
      if ((event.target as Element | null)?.closest('button,a,input,textarea,select,[role="dialog"]')) return;
      ripples.push({x:event.clientX,y:event.clientY,born:elapsed});
      if (ripples.length > 4) ripples.shift();
    };
    synchronize.current=update;
    const affectsScene = (node: Node) => node instanceof Element && (node.matches('.home-scene,[role="dialog"]') || Boolean(node.querySelector('.home-scene,[role="dialog"]')));
    // MapLibre updates marker classes while moving. Those mutations must not reset
    // elapsed time; only a route, journey, or reading dialog can change our state.
    const observer=new MutationObserver(records => {
      if (records.some(record => record.type === 'attributes'
        ? record.target instanceof Element && record.target.matches('.home-scene')
        : [...record.addedNodes, ...record.removedNodes].some(affectsScene))) update();
    });
    observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
    addEventListener('resize',resize);addEventListener('pointermove',pointer,{passive:true});addEventListener('pointerdown',ripple,{passive:true});
    document.documentElement.addEventListener('pointerleave',leave);document.addEventListener('visibilitychange',update);
    finePointer.addEventListener('change',update);systemMotion.addEventListener('change',update);resize();
    return () => {stopped=true;cancelAnimationFrame(frame);observer.disconnect();layoutObserver.disconnect();synchronize.current=null;removeEventListener('resize',resize);removeEventListener('pointermove',pointer);removeEventListener('pointerdown',ripple);document.documentElement.removeEventListener('pointerleave',leave);document.removeEventListener('visibilitychange',update);finePointer.removeEventListener('change',update);systemMotion.removeEventListener('change',update);};
  }, []);

  return <div ref={root} className="ambient-atmosphere" aria-hidden="true" data-motion="still" data-pointer="false" data-snow={String(snowfall)}><canvas ref={canvas}/></div>;
}
