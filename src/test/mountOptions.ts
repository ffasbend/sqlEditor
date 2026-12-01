// src/test/mountOptions.ts
// Shared mount options for component tests (@vue/test-utils in happy-dom): what main.ts
// adds to the app globally, i.e. the v-tooltip directive. Used only by *.test.ts files.
import type { MountingOptions } from '@vue/test-utils';
import { tooltip } from '../directives/tooltip';

/** Global options for mount(): the app's v-tooltip directive, as main.ts registers it. */
export const withAppGlobals: MountingOptions<object>['global'] = {
  directives: { tooltip },
};
