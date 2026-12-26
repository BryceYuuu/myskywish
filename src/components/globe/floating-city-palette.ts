import type { FloatingPalette } from '@/lib/floating-city-types';

type RGB = readonly [number,number,number];
type Palette = {
  night:readonly [RGB,RGB,RGB]; day:readonly [RGB,RGB,RGB]; sun:RGB;
  cloudNight:string; cloudDay:string; cloudWarm:string;
  proceduralNight:readonly [string,string]; proceduralDay:readonly [string,string];
};

/** Quiet art direction only: these colours do not claim local weather. All
 * textured cloud variants are tinted and cached once, outside the frame loop. */
const palettes:Record<FloatingPalette,Palette> = {
  beijing:{night:[[6,12,31],[30,44,76],[76,66,93]],day:[[79,139,185],[179,208,223],[246,220,195]],sun:[255,217,162],
    cloudNight:'#8b9bbf',cloudDay:'#fff8ef',cloudWarm:'#ffdbad',proceduralNight:['#c7d1e7','#4a5c85'],proceduralDay:['#fffaf1','#9bb8cb']},
  coast:{night:[[5,16,35],[24,49,73],[61,81,109]],day:[[67,142,188],[164,208,229],[222,232,233]],sun:[248,218,174],
    cloudNight:'#86a5c0',cloudDay:'#f1fbff',cloudWarm:'#ffe0b7',proceduralNight:['#bed4e7','#426888'],proceduralDay:['#f1fbff','#94bdce']},
  tropical:{night:[[7,19,31],[25,52,63],[60,88,93]],day:[[77,150,174],[167,212,212],[241,231,203]],sun:[255,224,163],
    cloudNight:'#8cadb5',cloudDay:'#f5fff7',cloudWarm:'#ffe0a9',proceduralNight:['#c8dedb','#4a737d'],proceduralDay:['#f5fff7','#a3c8c5']},
  warm:{night:[[19,12,32],[51,39,67],[105,75,87]],day:[[99,144,184],[205,215,224],[253,224,187]],sun:[255,208,145],
    cloudNight:'#a499b7',cloudDay:'#fff2e3',cloudWarm:'#ffd397',proceduralNight:['#d9cfdf','#796282'],proceduralDay:['#fff6e8','#c3b9c8']},
  violet:{night:[[14,12,36],[44,42,79],[88,75,116]],day:[[100,138,187],[193,205,231],[236,216,225]],sun:[255,218,193],
    cloudNight:'#a098c4',cloudDay:'#fbf4ff',cloudWarm:'#ffe0c7',proceduralNight:['#d2cde9','#6a608e'],proceduralDay:['#fff5ff','#b6b9d7']},
  northern:{night:[[5,15,30],[27,44,67],[68,88,109]],day:[[91,147,182],[184,215,232],[235,240,238]],sun:[245,230,198],
    cloudNight:'#91a9c0',cloudDay:'#f7fcff',cloudWarm:'#ffe7bd',proceduralNight:['#c8d9e6','#53708b'],proceduralDay:['#f7fcff','#a9c3d4']},
};

export function floatingPalette(name:FloatingPalette='beijing'):Palette {return palettes[name];}
