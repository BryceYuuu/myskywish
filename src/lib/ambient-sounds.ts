export type AmbientSoundId = 'christmas' | 'christmas-sleigh' | 'christmas-snow' | 'rain' | 'ocean' | 'stream' | 'forest' | 'wind' | 'night' | 'fire' | 'thunder';

export interface AmbientSound {
  id: AmbientSoundId;
  label: string;
  src: string;
  seasonal?: boolean;
  description?: string;
  credit: { author: string; source: string; license: string; licenseUrl: string };
}

const BY = 'https://creativecommons.org/licenses/by/4.0/';
const ZERO = 'https://creativecommons.org/publicdomain/zero/1.0/';
const HOLIDAY_CREDIT = { author:'Inspiration Planet / OpenAI Sound', source:'/audio/credits.txt', license:'Project soundtrack', licenseUrl:'/audio/credits.txt' };
/** Local, individually licensed recordings and seasonal instrumental BGM. Full provenance: /audio/credits.txt. */
export const AMBIENT_SOUNDS: readonly AmbientSound[] = [
  { id:'christmas', label:'圣诞夜曲', description:'钢琴与八音盒', src:'/audio/christmas.mp3', seasonal:true, credit:{ author:'Inspiration Planet (Silent Night, 1818 arr.)', source:'/audio/credits.txt', license:'CC0 1.0 / Public Domain', licenseUrl:ZERO } },
  { id:'christmas-sleigh', label:'雪橇铃响', description:'轻爵士 · 钢琴与铃铛', src:'/audio/christmas-sleigh.mp3', seasonal:true, credit:HOLIDAY_CREDIT },
  { id:'christmas-snow', label:'初雪灯影', description:'木吉他与大提琴', src:'/audio/christmas-snow.mp3', seasonal:true, credit:HOLIDAY_CREDIT },
  { id:'rain', label:'轻柔雨声', src:'/audio/rain.mp3', credit:{ author:'alex36917', source:'https://freesound.org/people/alex36917/sounds/524605/', license:'CC BY 4.0', licenseUrl:BY } },
  { id:'ocean', label:'海浪', src:'/audio/ocean.mp3', credit:{ author:'Luftrum', source:'https://freesound.org/people/Luftrum/sounds/48412/', license:'CC BY 4.0', licenseUrl:BY } },
  { id:'stream', label:'溪流', src:'/audio/stream.mp3', credit:{ author:'gluckose', source:'https://freesound.org/people/gluckose/sounds/333987/', license:'CC0 1.0', licenseUrl:ZERO } },
  { id:'forest', label:'森林', src:'/audio/forest.mp3', credit:{ author:'kvgarlic', source:'https://freesound.org/people/kvgarlic/sounds/156826/', license:'CC0 1.0', licenseUrl:ZERO } },
  { id:'wind', label:'微风', src:'/audio/wind.mp3', credit:{ author:'felix.blume', source:'https://freesound.org/people/felix.blume/sounds/217506/', license:'CC0 1.0', licenseUrl:ZERO } },
  { id:'night', label:'夏夜', src:'/audio/night.mp3', credit:{ author:'Lisa Redfern', source:'https://soundbible.com/2083-Crickets-Chirping-At-Night.html', license:'Public Domain', licenseUrl:'https://soundbible.com/2083-Crickets-Chirping-At-Night.html' } },
  { id:'fire', label:'炉火', src:'/audio/fire.mp3', credit:{ author:'ezwa', source:'https://soundbible.com/1543-Fireplace.html', license:'Public Domain', licenseUrl:'https://soundbible.com/1543-Fireplace.html' } },
  { id:'thunder', label:'远雷', src:'/audio/thunder.mp3', credit:{ author:'digifishmusic', source:'https://freesound.org/people/digifishmusic/sounds/41739/', license:'CC BY 4.0', licenseUrl:BY } },
];

/** Returns true throughout December (local calendar month 12). */
export function isDecemberMusicMonth(now: Date | number = Date.now()): boolean {
  const date = typeof now === 'number' ? new Date(now) : now;
  return date.getMonth() === 11;
}

/**
 * Chooses the opening sound for a new visit:
 * - Throughout December, always default to the Christmas instrumental (`christmas`).
 * - Outside December, gently rotate across nature sounds without repeating the previous visit's track.
 */
export function pickInitialAmbientSound(
  previousId?: unknown,
  now: Date | number = Date.now(),
  random: () => number = Math.random,
): AmbientSoundId {
  if (isDecemberMusicMonth(now)) return 'christmas';
  const nature = AMBIENT_SOUNDS.filter(sound => !sound.seasonal && sound.id !== previousId);
  const pool = nature.length ? nature : AMBIENT_SOUNDS.filter(sound => sound.id !== previousId);
  return pool[Math.floor(random() * pool.length)].id;
}
