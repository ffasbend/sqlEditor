// src/main.ts
// App entry point: creates the Vue app, registers the v-tooltip directive and mounts the
// app on #app. (PrimeVue and its Aura theme were removed in v1.3.2: dialogs, drawers, tabs,
// switches and tooltips are the browser's own elements or own components.)
// The stored font size is applied before mounting, so the page never shows another size first.
import { createApp } from 'vue';
import { tooltip } from './directives/tooltip';
import { applyFontSize, fontSizeId } from './utils/fontSize';
import './style.css';
import App from './App.vue';

applyFontSize(fontSizeId.value);

const app = createApp(App);
app.directive('tooltip', tooltip);
app.mount('#app');
