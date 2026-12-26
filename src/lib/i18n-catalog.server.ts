// Used only when generating the static, per-language JSON routes.
// Preserve override order for messages shared across features.
import type { Messages } from './i18n-types';
import { coreMessages } from './i18n-core';
import { sceneMessages } from './i18n-scene';
import { accountMessages } from './i18n-account';
import { earthMessages } from './i18n-earth';
import { mapMessages } from './i18n-map';
import { panoramaMessages } from './i18n-panorama';
import { bookmarkMessages } from './i18n-bookmarks';
import { detailMessages } from './i18n-detail';
import { rankingMessages } from './i18n-ranking';
import { heroMessages } from './i18n-hero';
import { communityMessages } from './i18n-community';
import { policyMessages } from './i18n-policy';
import { adminMessages } from './i18n-admin';
import { guidelinesMessages } from './i18n-guidelines';
import { sceneryMessages } from './i18n-scenery';
import { placeEntryMessages } from './i18n-place-entry';
import { ambientSoundMessages } from './i18n-ambient-sounds';
import { operationsMessages } from './i18n-operations';
import { beijingMessages } from './i18n-beijing';
import { sanctuaryMessages } from './i18n-sanctuary';
import { journeyMessages } from './i18n-journey';
import { lanternColorMessages } from './i18n-lantern-colors';
import { christmasMessages } from './i18n-christmas';
import { refinementMessages } from './i18n-refinement';

export const messages: Messages = {
  ...coreMessages,
  ...accountMessages,
  ...sceneMessages,
  ...earthMessages,
  ...mapMessages,
  ...panoramaMessages,
  ...bookmarkMessages,
  ...detailMessages,
  ...rankingMessages,
  ...heroMessages,
  ...communityMessages,
  ...policyMessages,
  ...adminMessages,
  ...guidelinesMessages,
  ...sceneryMessages,
  ...placeEntryMessages,
  ...ambientSoundMessages,
  ...operationsMessages,
  ...beijingMessages,
  ...sanctuaryMessages,
  ...journeyMessages,
  ...lanternColorMessages,
  ...christmasMessages,
  ...refinementMessages,
};
