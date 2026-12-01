// src/utils/monacoWorker.ts
// Tells the Monaco editor where its web worker comes from. Vite bundles the worker
// file itself (the `?worker` import), so no Vite plugin is needed. Only the editor
// worker is loaded: the app uses the SQL language, which has no worker of its own
// (CSS, HTML, JSON and TypeScript would need theirs).
// Imported once by SqlEditor.vue, before the first editor is created.
import EditorWorker from 'monaco-editor/editor/editor.worker?worker';

globalThis.MonacoEnvironment = {
  /**
   * Creates the worker Monaco asks for (every label gets the editor worker).
   * @returns A new editor web worker.
   */
  getWorker: () => new EditorWorker(),
};
