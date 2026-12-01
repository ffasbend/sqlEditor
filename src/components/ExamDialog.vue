<!-- src/components/ExamDialog.vue -->
<template>
  <!-- The browser's own modal dialog (showModal), styled like the parameter dialog
       (it shares the parameter-dialog classes in style.css) -->
  <dialog
    ref="dialogEl"
    class="parameter-dialog exam-dialog"
    :class="{ 'parameter-dialog--top': position === 'top' }"
    aria-labelledby="exam-dialog-title"
    @close="finish(null)"
  >
    <div class="parameter-dialog__header">
      <h2 id="exam-dialog-title" class="parameter-dialog__title">Exams</h2>
      <button type="button" class="parameter-dialog__close" aria-label="Close" @click="finish(null)">
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
          <path d="M1 1l12 12M13 1L1 13" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
        </svg>
      </button>
    </div>
    <div class="parameter-dialog__body">
      <label for="exam-search" class="exam-dialog__label">Search</label>
      <input
        id="exam-search"
        v-model="search"
        type="search"
        class="exam-dialog__search"
        placeholder="e.g. 2025 hotel"
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        autofocus
        enterkeyhint="go"
        aria-controls="exam-list"
        aria-describedby="exam-count"
        :disabled="loading !== null"
        @keydown.enter.prevent="chooseFirst"
        @keydown.down.prevent="focusExam(0)"
      />
      <p id="exam-count" class="exam-dialog__count" aria-live="polite">{{ countText }}</p>
      <ul v-if="matches.length" id="exam-list" class="exam-dialog__list">
        <li v-for="(exam, i) in matches" :key="exam.file">
          <button
            :id="`exam-${i}`"
            type="button"
            class="exam-dialog__exam"
            :disabled="loading !== null"
            @click="choose(exam)"
            @keydown.down.prevent="focusExam(i + 1)"
            @keydown.up.prevent="focusExam(i - 1)"
          >
            <span class="exam-dialog__name">{{ exam.name }}</span>
            <span class="exam-dialog__file">{{ exam.file }}</span>
          </button>
        </li>
      </ul>
      <p v-if="loading" class="exam-dialog__status" role="status">Loading {{ loading.name }}…</p>
      <p v-if="loadError" class="exam-dialog__error" role="alert">{{ loadError }}</p>
      <div class="parameter-dialog__actions">
        <button type="button" class="parameter-dialog__cancel" @click="finish(null)">Cancel</button>
      </div>
    </div>
  </dialog>
</template>

<script setup lang="ts">
// Overlay for choosing an old exam database ("Exams…" in the database select box).
// - open() shows it and resolves with the chosen exam and its SQL script, or null on
//   Cancel, × or Esc (the current database is then kept)
// - the search field (cursor in it on opening) narrows the list: every word typed must
//   appear in the exam's name or file name, any case, accents ignored; Enter chooses
//   the first exam listed; ↓ / ↑ move through the list
// - choosing an exam downloads its SQL (each exam is its own file); the dialog stays open
//   until it has arrived, and shows an error if the download fails (e.g. no connection)
// - below the PC layout (< 1120 px: tablets and phones) it sits at the top of the
//   screen, so the on-screen keyboard does not cover it (as the parameter dialog)
import { computed, nextTick, ref } from 'vue';
import { filterExams, type ExamEntry } from '../utils/examFiles';

/** Widest screen that uses the tablet / mobile layout (see style.css). */
const MOBILE_QUERY = '(max-width: 1119px)';

/** What open() resolves with when an exam is chosen. */
export type ChosenExam = { exam: ExamEntry; sql: string };

const props = defineProps<{
  /** The exams to choose from, in the order to list them. */
  exams: readonly ExamEntry[];
}>();

/** The <dialog> element. */
const dialogEl = ref<HTMLDialogElement | null>(null);
const position = ref<'center' | 'top'>('center');
/** What is typed in the search field. */
const search = ref('');
/** The exam being downloaded, or null. */
const loading = ref<ExamEntry | null>(null);
/** Message of a failed download, or ''. */
const loadError = ref('');

/** The exams matching the search. */
const matches = computed(() => filterExams(props.exams, search.value));

/** The line under the search field: how many exams are listed. */
const countText = computed(() => {
  const n = matches.value.length;
  if (n === 0) return 'No exam found.';
  return n === 1 ? '1 exam' : `${n} exams`;
});

/** Resolves the promise of the current open() call (null when none is pending). */
let resolveOpen: ((chosen: ChosenExam | null) => void) | null = null;

/**
 * Shows the dialog with an empty search and waits for the user.
 * @returns The chosen exam with its SQL script, or null if cancelled.
 */
const open = (): Promise<ChosenExam | null> => {
  finish(null); // a dialog still pending counts as cancelled
  search.value = '';
  loading.value = null;
  loadError.value = '';
  position.value = window.matchMedia?.(MOBILE_QUERY).matches ? 'top' : 'center';
  // after the update, so the browser finds the autofocus field
  void nextTick(() => {
    if (dialogEl.value && !dialogEl.value.open) dialogEl.value.showModal();
  });
  return new Promise((resolve) => {
    resolveOpen = resolve;
  });
};

/**
 * Ends the current open() call (once) and closes the dialog. Also the handler of the
 * dialog's close event, so Esc (the browser closes the dialog) cancels.
 * @param chosen - The chosen exam, or null if cancelled.
 */
const finish = (chosen: ChosenExam | null) => {
  const resolve = resolveOpen;
  resolveOpen = null;
  // a download still running is ignored (choose() checks resolveOpen)
  loading.value = null;
  if (dialogEl.value?.open) dialogEl.value.close();
  resolve?.(chosen);
};

/**
 * Downloads an exam's SQL script and ends the dialog with it; on failure the dialog
 * stays open with an error message, so the user can try again or cancel.
 * @param exam - The exam clicked.
 */
const choose = async (exam: ExamEntry) => {
  const pending = resolveOpen;
  loading.value = exam;
  loadError.value = '';
  try {
    const sql = await exam.load();
    // cancelled while downloading (or opened again): drop the result
    if (resolveOpen !== pending || !pending) return;
    finish({ exam, sql });
  } catch {
    if (resolveOpen !== pending || !pending) return;
    loading.value = null;
    loadError.value = `Could not load "${exam.name}". Check the internet connection and try again.`;
  }
};

/** Enter in the search field: chooses the first exam listed (if any). */
const chooseFirst = () => {
  if (matches.value.length) void choose(matches.value[0]);
};

/**
 * Moves the focus to an exam of the list; before the first one, back to the search field.
 * @param index - The exam's position in the list (past the end: stays on the last one).
 */
const focusExam = (index: number) => {
  if (!matches.value.length) return;
  const target = index < 0 ? 'exam-search' : `exam-${Math.min(index, matches.value.length - 1)}`;
  document.getElementById(target)?.focus();
};

defineExpose({ open });
</script>
