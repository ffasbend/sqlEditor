// src/test/mountOptions.ts
// Shared mount options for component tests (@vue/test-utils in happy-dom): PrimeVue and
// the app's own tooltip directive as main.ts installs them, without the theme (no styles needed
// in tests). Used only by *.test.ts files.
import PrimeVue from 'primevue/config';
import { tooltip } from '../directives/tooltip';
import type { MountingOptions } from '@vue/test-utils';

/** Global options for mount(): the PrimeVue plugin and the app's v-tooltip directive. */
export const withPrimeVue: MountingOptions<object>['global'] = {
  plugins: [[PrimeVue, { theme: 'none' }]],
  directives: { tooltip },
};
