<!-- src/App.vue -->
<template>
  <div class="app-root">
    <SqlExercise />
  </div>
</template>

<script setup lang="ts">
// Root component: the whole app is the SQL exercise page. The "app-root" class lets the
// phone / tablet layout in style.css make the page exactly one screen tall.
import SqlExercise from './components/SqlExercise.vue';
</script>
