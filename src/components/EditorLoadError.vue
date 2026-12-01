<!-- src/components/EditorLoadError.vue -->
<template>
  <div class="sql-editor">
    <div class="editor-container editor-placeholder editor-placeholder--error" role="alert">
      The editor could not be loaded (connection problem?). Please reload the page.
    </div>
  </div>
</template>

<script setup lang="ts">
// Shown instead of the SQL editor when its JavaScript file cannot be loaded.
</script>
