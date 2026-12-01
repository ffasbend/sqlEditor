<!-- src/components/EditorLoading.vue -->
<template>
  <div class="sql-editor">
    <div class="editor-container editor-placeholder" role="status">Loading editor…</div>
  </div>
</template>

<script setup lang="ts">
// Placeholder while the SQL editor (Monaco, its own JavaScript file) is loading: same
// classes and size as the editor, so the page does not jump when it appears.
</script>
