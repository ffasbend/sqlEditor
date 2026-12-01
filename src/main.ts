// src/main.ts
// App entry point: creates the Vue app, registers the v-tooltip directive and mounts the
// app on #app. (PrimeVue and its Aura theme were removed in v1.3.2: dialogs, drawers, tabs,
// switches and tooltips are the browser's own elements or own components.)
import { createApp } from 'vue';
import { tooltip } from './directives/tooltip';
import './style.css';
import App from './App.vue';

const app = createApp(App);
app.directive('tooltip', tooltip);
app.mount('#app');
