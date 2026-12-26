import { test } from 'node:test';
import assert from 'node:assert/strict';
import { coreMessages } from '../src/lib/i18n-core';
import { accountMessages } from '../src/lib/i18n-account';
import { sceneMessages } from '../src/lib/i18n-scene';
import { earthMessages } from '../src/lib/i18n-earth';
import { mapMessages } from '../src/lib/i18n-map';
import { panoramaMessages } from '../src/lib/i18n-panorama';
import { bookmarkMessages } from '../src/lib/i18n-bookmarks';
import { detailMessages } from '../src/lib/i18n-detail';
import { rankingMessages } from '../src/lib/i18n-ranking';
import { heroMessages } from '../src/lib/i18n-hero';
import { communityMessages } from '../src/lib/i18n-community';
import { policyMessages } from '../src/lib/i18n-policy';
import { adminMessages } from '../src/lib/i18n-admin';
import { guidelinesMessages } from '../src/lib/i18n-guidelines';
import { sceneryMessages } from '../src/lib/i18n-scenery';
import { placeEntryMessages } from '../src/lib/i18n-place-entry';
import { ambientSoundMessages } from '../src/lib/i18n-ambient-sounds';
import { operationsMessages } from '../src/lib/i18n-operations';
import { beijingMessages } from '../src/lib/i18n-beijing';
import { christmasMessages } from '../src/lib/i18n-christmas';
import { lanternColorMessages } from '../src/lib/i18n-lantern-colors';
import { sanctuaryMessages } from '../src/lib/i18n-sanctuary';
import { LOCALES } from '../src/lib/i18n-types';

const tokens = (text: string) => [...new Set(text.match(/\{\w+\}/g) ?? [])].sort();
test('每个界面词条都有三种译文且保留插值占位符', () => {
  const dictionaries = { coreMessages, accountMessages, sceneMessages, earthMessages, mapMessages, panoramaMessages, bookmarkMessages, detailMessages, rankingMessages, heroMessages, communityMessages, policyMessages, adminMessages, guidelinesMessages, sceneryMessages, placeEntryMessages, ambientSoundMessages, operationsMessages, beijingMessages, christmasMessages, lanternColorMessages, sanctuaryMessages };
  for (const [name, messages] of Object.entries(dictionaries)) {
    for (const [key, value] of Object.entries(messages)) {
      for (const locale of LOCALES.filter(item => item !== 'zh-CN')) {
        assert.ok(value[locale]?.trim(), `${name}: ${key} missing ${locale}`);
        assert.deepEqual(tokens(value[locale]), tokens(key), `${name}: ${key} placeholder mismatch for ${locale}`);
      }
    }
  }
});
