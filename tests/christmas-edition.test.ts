import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { christmasMessages } from '../src/lib/i18n-christmas';
import { CITIES_3D } from '../src/lib/city3d';
import { cityContinent, nightPoster } from '../src/lib/city-continents';
import { highlightIds, CITY_TOUR_GROUPS, CHRISTMAS_CITY_TOURS, adjacentChristmasTours, isChristmasCity, isChristmasSeason } from '../src/lib/christmas-season';
import { LANTERN_COLORS, LANTERN_COLOR_IDS, normalizeLanternColor } from '../src/lib/lantern-colors';
import { hasThemedDisplay, hasChristmasDisplay, resolveDisplay } from '../src/components/city3d/landmarks/christmas';
import { validateJourney } from '../src/lib/server/journey';
import { SHARE_CARD_SKINS, SHARE_CARD_SKIN_LIST, defaultShareCardSkin, formatCoordinates } from '../src/lib/share-card';
import { AMBIENT_SOUNDS, isDecemberMusicMonth, pickInitialAmbientSound } from '../src/lib/ambient-sounds';
import { ambientSoundMessages } from '../src/lib/i18n-ambient-sounds';
import manifest from '../public/audio/manifest.json';

test('Christmas tour catalog matches all 3D Christmas displays and has posters on disk', () => {
  const displayCities = CITIES_3D.filter(city => hasChristmasDisplay(city.id)).map(city => city.id).sort();
  const tourCities = CHRISTMAS_CITY_TOURS.map(city => city.id).sort();
  assert.deepEqual(tourCities, displayCities);
  assert.equal(CHRISTMAS_CITY_TOURS.length, CITIES_3D.length);

  for (const city of CHRISTMAS_CITY_TOURS) {
    assert.equal(isChristmasCity(city.id), true);
    assert.equal(hasThemedDisplay(city.id),highlightIds.has(city.id),city.id);
    assert.ok(christmasMessages[city.title], city.title);
    assert.ok(christmasMessages[city.subtitle], city.subtitle);
    assert.ok(CITIES_3D.some(entry => entry.id === city.id), `${city.id} must be in CITIES_3D`);
    const poster = join(process.cwd(), 'public', 'assets', 'city3d', 'posters', `${city.id}.webp`);
    assert.ok(existsSync(poster), `missing poster for ${city.id}`);
  }
  assert.equal(isChristmasCity('xx-unknown'), false);
});

test('the snow-night directory lists each city once, in the same order as the flight controls', () => {
  assert.deepEqual(CITY_TOUR_GROUPS.map(group => group.id),
    ['asia', 'europe', 'north-america', 'south-america', 'africa', 'oceania']);
  const ids = new Set<string>();
  for (const group of CITY_TOUR_GROUPS) {
    assert.ok(group.cities.length > 0);
    for (const city of group.cities) {
      assert.equal(cityContinent(city.id), group.id);
      assert.ok(!ids.has(city.id), city.id);
      for (const portrait of [true, false]) {
        const path = nightPoster(city.id, portrait).split('?')[0];
        assert.ok(existsSync(join(process.cwd(), 'public', path)), path);
      }
      ids.add(city.id);
    }
  }
  assert.deepEqual([...ids], CHRISTMAS_CITY_TOURS.map(city => city.id));
  assert.deepEqual([...ids].sort(), CITIES_3D.map(city => city.id).sort());
  assert.equal(cityContinent('us-honolulu'), 'oceania');
  assert.equal(cityContinent('us-new-york'), 'north-america');
});

test('Snow-flight rail navigation wraps seamlessly across all Christmas cities', () => {
  const first = adjacentChristmasTours(CHRISTMAS_CITY_TOURS[0].id);
  const last = adjacentChristmasTours(CHRISTMAS_CITY_TOURS[CHRISTMAS_CITY_TOURS.length - 1].id);
  assert.ok(first && last);
  assert.equal(first.index, 0);
  assert.equal(first.prev.id, last.current.id);
  assert.equal(last.next.id, first.current.id);
  assert.equal(adjacentChristmasTours('xx-unknown'), null);
});

test('Live season resolver switches Christmas cities cleanly between christmas and classic', () => {
  for (const city of CHRISTMAS_CITY_TOURS) {
    assert.ok(resolveDisplay(city.id, 'christmas'), `${city.id} should enable holiday display`);
    assert.equal(resolveDisplay(city.id, 'classic'), undefined, `${city.id} classic should disable holiday display`);
  }
  assert.equal(resolveDisplay('xx-unknown', 'christmas'), undefined);
  assert.equal(isChristmasSeason(Date.parse('2026-12-24T20:00:00+08:00')), true);
  assert.equal(isChristmasSeason(Date.parse('2027-01-01T00:00:00+08:00')), false);
});

test('Christmas limited lantern palette and cloud-island snow ornament validate cleanly', () => {
  assert.ok(LANTERN_COLOR_IDS.includes('christmas'));
  assert.equal(normalizeLanternColor('christmas'), 'christmas');
  assert.equal(LANTERN_COLORS.christmas.seasonal, true);
  const patched = validateJourney('profileSet', { patch: { ornament: 'snow' } });
  assert.deepEqual(patched, { patch: { ornament: 'snow' } });
});

test('Share card studio exposes 3 distinct skins, sensible seasonal defaults, and crisp coordinate formatting', () => {
  assert.deepEqual([...SHARE_CARD_SKINS], ['christmas-foil', 'rice-paper', 'star-atlas']);
  assert.equal(SHARE_CARD_SKIN_LIST.length, 3);
  assert.equal(defaultShareCardSkin({ lanternColor: 'christmas' }, new Date('2026-07-01T12:00:00Z')), 'christmas-foil');
  assert.equal(defaultShareCardSkin({ lanternColor: 'amber' }, new Date('2026-12-20T12:00:00Z')), 'christmas-foil');
  assert.equal(defaultShareCardSkin({ lanternColor: 'amber' }, new Date('2026-07-01T12:00:00Z')), 'star-atlas');
  assert.equal(formatCoordinates(30.2741, 120.1551), '30.27° N  ·  120.16° E');
  assert.equal(formatCoordinates(-33.8688, -151.2093), '33.87° S  ·  151.21° W');
});

test('Christmas tracks are localized, declared in the audio manifest and accepted by cloud-island profiles', () => {
  const tracks = AMBIENT_SOUNDS.filter(sound => sound.seasonal);
  assert.deepEqual(tracks.map(sound => sound.id), ['christmas', 'christmas-sleigh', 'christmas-snow']);
  assert.deepEqual(manifest.sounds.map(sound => sound.path).sort(), AMBIENT_SOUNDS.map(sound => sound.src).sort());
  assert.equal(manifest.totalBytes, manifest.sounds.reduce((total, item) => total + item.bytes, 0));
  const credits = readFileSync(join(process.cwd(), 'public/audio/credits.txt'), 'utf8');
  for (const track of tracks) {
    assert.ok(ambientSoundMessages[track.label] && track.description && ambientSoundMessages[track.description]);
    assert.equal(track.src, `/audio/${track.id}.mp3`);
    const data = readFileSync(join(process.cwd(), 'public', track.src));
    const record = manifest.sounds.find(item => item.id === track.id);
    assert.ok(record && data.byteLength > 0 && data.byteLength < 1024 * 1024);
    assert.equal(record.bytes, data.byteLength);
    assert.equal(record.sha256, createHash('sha256').update(data).digest('hex'));
    assert.ok(credits.includes(record.sha256));
    const patch = { soundId: track.id };
    assert.deepEqual(validateJourney('profileSet', { patch }), { patch });
  }
  assert.equal(new Set(tracks.map(track => manifest.sounds.find(item => item.id === track.id)?.sha256)).size, 3);
});

test('December opens with the original track and other months never auto-play seasonal music', () => {
  // Throughout December, opening BGM always defaults to the Christmas instrumental.
  const dec1 = new Date(2026, 11, 1, 9, 0, 0);
  const dec31 = new Date(2026, 11, 31, 23, 59, 0);
  const nov30 = new Date(2026, 10, 30, 23, 59, 0);
  const jan1 = new Date(2027, 0, 1, 0, 0, 0);
  assert.equal(isDecemberMusicMonth(dec1), true);
  assert.equal(isDecemberMusicMonth(dec31), true);
  assert.equal(isDecemberMusicMonth(nov30), false);
  assert.equal(isDecemberMusicMonth(jan1), false);
  assert.equal(pickInitialAmbientSound('christmas', dec1), 'christmas');
  assert.equal(pickInitialAmbientSound('rain', dec31), 'christmas');

  // Outside December, opening BGM rotates across nature sounds without repeating previousId or auto-picking seasonal music.
  const pool = AMBIENT_SOUNDS.filter(sound => !sound.seasonal && sound.id !== 'rain');
  for (const [index, sound] of pool.entries()) {
    assert.equal(pickInitialAmbientSound('rain', jan1, () => (index + .5) / pool.length), sound.id);
  }
});
