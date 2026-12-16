<template>
  <div class="sql-editor">
    <div class="editor-header">
      
    </div>
    <div ref="editorContainer" class="editor-container"></div>
    <div v-if="error" class="invalid-feedback">
      ❌ {{ error }}
    </div>
  </div>
</template>

<script setup lang="ts">
// Monaco SQL editor bound with v-model; emits "change" on every edit and shows the
// error label passed in the "error" prop (e.g. "Query error") below the editor.
// Its font size follows the app's font size setting (Monaco ignores CSS, see utils/fontSize.ts);
// Ctrl + mouse wheel (Mac: Cmd + wheel or a trackpad pinch) zooms the editor text on top of it,
// until the page is reloaded or another font size is chosen in the settings.
import { ref, onMounted, onUnmounted, watch } from 'vue';
// Only what the app needs (Monaco >= 0.56 entry points): the editor, its features
// (find, bracket matching, …) and the SQL language. The full 'monaco-editor' entry also
// loads CSS/HTML/JSON/TypeScript support and their workers (about 1 MB more JavaScript).
import * as monaco from 'monaco-editor/editor';
import 'monaco-editor/features/register.all';
import 'monaco-editor/languages/definitions/sql/register';
import '../utils/monacoWorker'; // where Monaco gets its web worker from
import { editorFontSize, fontSizeId } from '../utils/fontSize';

const props = withDefaults(defineProps<{
  /** The SQL text (v-model). */
  modelValue?: string;
  /** Error label shown below the editor ('' = none). */
  error?: string;
}>(), { modelValue: '', error: '' });

const emit = defineEmits<{
  /** v-model update with the new text. */
  'update:modelValue': [value: string];
  /** The text changed (every edit). */
  change: [value: string];
}>();

/** Monaco's action that undoes the mouse wheel zoom (loaded with its features). */
const FONT_ZOOM_RESET = 'editor.action.fontZoomReset';

const editorContainer = ref<HTMLElement | null>(null);
let editor: monaco.editor.IStandaloneCodeEditor | null = null;

onMounted(() => {
  if (!editorContainer.value) return;
  const instance = monaco.editor.create(editorContainer.value, {
    value: props.modelValue,
    language: 'sql',
    theme: 'vs',
    minimap: { enabled: false },
    scrollBeyondLastLine: false,
    lineNumbers: 'off',
    roundedSelection: false,
    automaticLayout: true,
    fontSize: editorFontSize(fontSizeId.value),
    // Ctrl / Cmd + mouse wheel zooms the editor text (Monaco's zoom, kept in memory only)
    mouseWheelZoom: true,
    tabSize: 2,
    folding: false,
    // Monaco's default; `true` (used before) is not a valid value and fell back to it
    autoClosingBrackets: 'languageDefined',
  });
  instance.onDidChangeModelContent(() => {
    const value = instance.getValue();
    emit('update:modelValue', value);
    emit('change', value);
  });
  editor = instance;
});

// Text set from outside (e.g. restored query): update the editor if it differs
watch(() => props.modelValue, (newValue) => {
  if (editor && editor.getValue() !== newValue) {
    editor.setValue(newValue);
  }
});

// Font size changed in the settings drawer: resize the editor text right away and drop a
// mouse wheel zoom, so the editor shows exactly the chosen size
watch(fontSizeId, (id) => {
  editor?.updateOptions({ fontSize: editorFontSize(id) });
  void editor?.getAction(FONT_ZOOM_RESET)?.run();
});

onUnmounted(() => {
  editor?.dispose();
});
</script>

<style scoped>
.sql-editor {
  border: 1px solid #dee2e6;
  border-top: 0px;
  border-radius: 4px;
  background: #f8f9fa;
  /* background-color: var(--secondary-background); */
}

.editor-header {
  padding: 0.1rem 1rem;
  border: 0;
  /* background: #e9ecef; */
  /* border-bottom: 1px solid #dee2e6; */
  border-radius: 4px 4px 0 0;
}

.editor-container {
  height: 180px;
  border-radius: 0 0 4px 4px;
}

/* Error label below the editor (same red as .feedback--error in style.css) */
.invalid-feedback {
  margin: 0.5rem;
  color: #b42318;
}
</style>