<template>
  <AppDrawer
    v-model:visible="visible"
    position="right"
    header="Settings"
    class="settings-drawer"
  >
    <!-- Font size of the whole app: native radio buttons drawn as a segmented control
         (arrow keys move between them; the group's name comes from the legend) -->
    <fieldset class="font-size">
      <legend><h2>Font size</h2></legend>
      <div class="font-size__options">
        <label v-for="preset in FONT_SIZE_PRESETS" :key="preset.id" class="font-size__option">
          <input
            type="radio"
            name="font-size"
            :value="preset.id"
            :checked="fontSizeId === preset.id"
            @change="setFontSize(preset.id)"
          />
          <span>{{ preset.label }}</span>
        </label>
      </div>
    </fieldset>

    <hr class="divider" />

    <h2>Log Levels</h2>

    <p class="console-info">
      All logs are written to the browser console (<strong>F12 → Console</strong
      >).
    </p>

    <div class="levels">
      <div v-for="level in levelDisplayOrder" :key="level" class="level-row">
        <div class="level-info">
          <span class="icon" aria-hidden="true">{{ LOG_LEVEL_META[level].icon }}</span>
          <div class="text">
            <label :for="`log-level-${level}`" class="label">{{ LOG_LEVEL_META[level].label }}</label>
            <div :id="`log-level-${level}-description`" class="description">
              {{ LOG_LEVEL_META[level].description }}
            </div>
          </div>
        </div>

        <!-- A native checkbox shown as a switch: keyboard (Space), label and state for
             screen readers come with the element -->
        <input
          :id="`log-level-${level}`"
          type="checkbox"
          role="switch"
          class="switch"
          :checked="levels[level]"
          :aria-describedby="`log-level-${level}-description`"
          @change="toggle(level, ($event.target as HTMLInputElement).checked)"
        />
      </div>
    </div>

    <hr class="divider" />

    <div class="hint">
      Changes are saved automatically and persist across reloads.
    </div>
  </AppDrawer>
</template>

<script setup lang="ts">
import { ref, reactive, watch } from "vue";
// Settings drawer: the app's font size (four presets, see utils/fontSize.ts) and one
// switch per log level (saved in localStorage by the logger).
// The switches are native checkboxes (role="switch") and the line an <hr>: PrimeVue's
// ToggleSwitch and Divider were replaced (step 1 of replacing PrimeVue, option C).
import AppDrawer from "./AppDrawer.vue";

import { LOG_LEVEL_META, type LogLevel } from "../classes/Logger";
import { logger } from "../utils/logger";
import { FONT_SIZE_PRESETS, fontSizeId, setFontSize } from "../utils/fontSize";

const visible = ref(false);

// Reactive levels from logger
const levels = reactive<Record<LogLevel, boolean>>(logger.getLevels());

// define order for UI display
const levelDisplayOrder: LogLevel[] = ["success", "error", "info", "debug"];

/**
 * Switches a log level on or off and saves it.
 * @param level - The level.
 * @param enabled - True to log messages of this level.
 */
function toggle(level: LogLevel, enabled: boolean) {
  logger.setLevel(level, enabled);
  levels[level] = enabled;
}

// Refresh levels when drawer opens
watch(visible, (open) => {
  if (open) {
    const current = logger.getLevels();
    Object.keys(current).forEach((lvl) => {
      levels[lvl as LogLevel] = current[lvl as LogLevel];
    });
  }
});

// Expose method to open drawer programmatically
defineExpose({
  open() {
    visible.value = true;
  },
});
</script>

<style scoped>
h2 {
  font-size: 1.2rem;
  font-weight: 600;
}

.console-info {
  font-size: 0.85rem;
  margin-top: 0.5rem;
  margin-bottom: 1rem;
}

.levels {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.level-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.level-info {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  max-width: 75%;
}

.icon {
  font-size: 1.2rem;
}

.text .label {
  font-weight: 500;
}

.text .description {
  font-size: 0.85rem;
  color: #666;
}

.hint {
  font-size: 0.8rem;
  color: #777;
}

/* Font size: a fieldset without its default frame; the options as one row of buttons */
.font-size {
  border: 0;
  margin: 0;
  padding: 0;
}

.font-size legend {
  padding: 0;
  margin-bottom: 0.5rem;
}

.font-size__options {
  display: flex;
}

.font-size__option {
  flex: 1;
  position: relative;
  cursor: pointer;
}

/* The radio itself stays in the page (keyboard, screen readers) but is not drawn */
.font-size__option input {
  position: absolute;
  opacity: 0;
  inset: 0;
  margin: 0;
  cursor: pointer;
}

.font-size__option span {
  display: block;
  padding: 0.4rem 0.25rem;
  border: 1px solid #d3dce6;
  font-size: 0.85rem;
  text-align: center;
  white-space: nowrap;
}

.font-size__option + .font-size__option span {
  border-left: 0;
}

.font-size__option:first-child span {
  border-radius: 4px 0 0 4px;
}

.font-size__option:last-child span {
  border-radius: 0 4px 4px 0;
}

.font-size__option input:checked + span {
  background: #0556f3;
  border-color: #0556f3;
  color: #fff;
}

.font-size__option input:focus-visible + span {
  outline: 2px solid #0556f3;
  outline-offset: 2px;
}

/* The line above the hint (was PrimeVue's Divider) */
.divider {
  border: 0;
  border-top: 1px solid #e2e8f0;
  margin: 1rem 0;
}

/* Switch (was PrimeVue's ToggleSwitch with the Aura theme): a checkbox drawn as a
   track with a knob; green when on */
.switch {
  appearance: none;
  -webkit-appearance: none;
  flex-shrink: 0;
  position: relative;
  width: 2.5rem;
  height: 1.5rem;
  margin: 0;
  border-radius: 999px;
  background: #e2e8f0;
  cursor: pointer;
  transition: background-color 0.2s;
}

.switch::before {
  content: "";
  position: absolute;
  top: 0.25rem;
  left: 0.25rem;
  width: 1rem;
  height: 1rem;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
  transition: transform 0.2s;
}

.switch:checked {
  background: #10b981;
}

.switch:checked::before {
  transform: translateX(1rem);
}

.switch:focus-visible {
  outline: 2px solid #0556f3;
  outline-offset: 2px;
}

.label {
  cursor: pointer;
}
</style>
