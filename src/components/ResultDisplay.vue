<!-- src/components/ResultDisplay.vue -->
<template>
  <div v-if="result && result.length">
    <div v-for="(res, index) in result" :key="index">
      <DataTable :columns="res.columns" :rows="res.values" />
    </div>
  </div>
  <div v-else>
    <p>No results to display.</p>
  </div>
</template>

<script setup lang="ts">
// Shows the result of the user's query: one table per result set (several statements
// can return several), or "No results to display."
import type { QueryExecResult } from 'sql.js';
import DataTable from './DataTable.vue';

defineProps<{
  /** The result sets returned by sql.js exec() (one per SELECT), or null. */
  result: QueryExecResult[] | null;
}>();
</script>
