import test from 'node:test';
import assert from 'node:assert/strict';
import { FLOATING_CITY_PROFILES } from '../src/lib/floating-city-profiles';
import { beijingMessages } from '../src/lib/i18n-beijing';
import { sceneMessages } from '../src/lib/i18n-scene';
import { CITY_SCENES } from '../src/lib/city-scenes';

test('every configured landmark has usable translations in all three alternate locales', () => {
  for (const profile of Object.values(FLOATING_CITY_PROFILES)) {
    for (const landmark of profile.landmarks) {
      for (const locale of ['zh-TW', 'en', 'ja'] as const) {
        const translated = beijingMessages[landmark.label]?.[locale];
        assert.ok(translated?.trim(), `${profile.id}/${landmark.id}: ${landmark.label} is missing ${locale}`);
        if (locale === 'en') assert.doesNotMatch(translated, /[\u4e00-\u9fff]/, `${profile.id}/${landmark.id}: English label must not silently fall back to Chinese`);
      }
    }
  }
});

test('every dedicated city name is available in the same three alternate locales', () => {
  for (const scene of Object.values(CITY_SCENES)) {
    for (const locale of ['zh-TW', 'en', 'ja'] as const) {
      assert.ok(sceneMessages[scene.city]?.[locale]?.trim(), `${scene.id}: city name is missing ${locale}`);
    }
  }
});
