<!-- src/components/ParameterDialog.vue -->
<template>
  <Dialog
    v-model:visible="visible"
    modal
    header="Enter parameter values"
    :position="position"
    :draggable="false"
    :style="{ width: '460px', maxWidth: 'calc(100vw - 32px)' }"
    class="parameter-dialog"
  >
    <form novalidate @submit.prevent="submit">
      <p class="parameter-dialog__intro">
        This query asks for {{ names.length }} {{ names.length === 1 ? 'value' : 'values' }}.
      </p>
      <div v-for="(name, i) in names" :key="name" class="parameter-dialog__field">
        <label :for="`parameter-${i}`">{{ name }}</label>
        <input
          :id="`parameter-${i}`"
          v-model="inputs[name]"
          type="text"
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
          :autofocus="i === 0"
          :enterkeyhint="i === names.length - 1 ? 'go' : 'next'"
          :aria-invalid="errors[name] ? 'true' : undefined"
          :aria-describedby="errors[name] ? `parameter-${i}-error` : undefined"
          :class="{ 'parameter-dialog__input--invalid': errors[name] }"
          @focus="selectText"
          @keydown.enter.prevent="onEnter(i)"
        />
        <div v-if="errors[name]" :id="`parameter-${i}-error`" class="parameter-dialog__error">
          {{ errors[name] }}
        </div>
      </div>
      <div class="parameter-dialog__actions">
        <button type="button" class="parameter-dialog__cancel" @click="visible = false">Cancel</button>
        <button type="submit" class="cta-btn parameter-dialog__run">Run query</button>
      </div>
    </form>
  </Dialog>
</template>

<script setup lang="ts">
// Dialog for MS Access parameter queries: one field per parameter, all at once.
// - open(names, previous) shows it and resolves with the answers, or null on Cancel,
//   Esc or closing it
// - invalid answers (e.g. an impossible date) are shown under their field; the dialog
//   stays open until they are fixed
// - below the PC layout (< 1120 px: tablets and phones) it sits at the top of the
//   screen, so the on-screen keyboard does not cover it; the keyboard's Enter key is
//   "next" on each field and "go" on the last one, which runs the query
// - the cursor starts in the first field: it is marked `autofocus`, which PrimeVue's
//   Dialog focuses when its open animation ends (without it, PrimeVue focuses its ×
//   button then, even if a field was focused before)
import { nextTick, ref, watch } from 'vue';
import Dialog from 'primevue/dialog';
import { parameterErrors, type ParameterInputs } from '../utils/accessSql';

/** Widest screen that uses the tablet / mobile layout (see style.css). */
const MOBILE_QUERY = '(max-width: 1119px)';

const visible = ref(false);
const position = ref<'center' | 'top'>('center');
const names = ref<string[]>([]);
const inputs = ref<ParameterInputs>({});
const errors = ref<Record<string, string>>({});

/** Resolves the promise of the current open() call (null when none is pending). */
let resolveOpen: ((answers: ParameterInputs | null) => void) | null = null;

/**
 * Shows the dialog and waits for the user.
 * @param parameterNames - The parameter names, each once, in query order.
 * @param previous - Values to fill in (the last answers for the same query).
 * @returns What the user typed per name, or null if cancelled.
 */
const open = (parameterNames: string[], previous: ParameterInputs): Promise<ParameterInputs | null> => {
  finish(null); // a dialog still pending counts as cancelled
  names.value = parameterNames;
  inputs.value = Object.fromEntries(parameterNames.map((name) => [name, previous[name] ?? '']));
  errors.value = {};
  position.value = window.matchMedia?.(MOBILE_QUERY).matches ? 'top' : 'center';
  visible.value = true;
  return new Promise((resolve) => {
    resolveOpen = resolve;
  });
};

/**
 * Ends the current open() call (once) and closes the dialog.
 * @param answers - The answers, or null if cancelled.
 */
const finish = (answers: ParameterInputs | null) => {
  const resolve = resolveOpen;
  resolveOpen = null;
  visible.value = false;
  resolve?.(answers);
};

// Closed without Run query (Cancel, Esc, the × button): the query is cancelled. Reacts to
// the visible state, which changes at once, not to PrimeVue's hide event, which comes
// from its closing animation. After Run query, finish() has already answered: no-op.
watch(visible, (isVisible) => {
  if (!isVisible) finish(null);
});

/**
 * Focuses a field (its text is then selected by selectText).
 * @param index - The field's position.
 */
const focusField = async (index: number) => {
  await nextTick();
  // by id: refs collected in a v-for do not keep the list order
  (document.getElementById(`parameter-${index}`) as HTMLInputElement | null)?.focus();
};

/**
 * Selects a field's text when it gets the focus, so a remembered value is replaced
 * by typing.
 * @param event - The focus event of the field.
 */
const selectText = (event: FocusEvent) => {
  (event.target as HTMLInputElement).select();
};

/** Checks the answers: runs the query if they are valid, else shows the errors. */
const submit = () => {
  errors.value = parameterErrors(names.value, inputs.value);
  const firstInvalid = names.value.findIndex((name) => errors.value[name]);
  if (firstInvalid >= 0) {
    void focusField(firstInvalid);
    return;
  }
  finish({ ...inputs.value });
};

/**
 * Enter in a field: next field, or run the query from the last one.
 * @param index - The field's position.
 */
const onEnter = (index: number) => {
  if (index < names.value.length - 1) void focusField(index + 1);
  else submit();
};

defineExpose({ open });
</script>
