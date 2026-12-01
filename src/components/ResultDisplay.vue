<!-- src/components/ResultDisplay.vue -->
<template>
  <div v-if="result && result.length">
    <div v-for="(res, index) in result" :key="index">
      <table class="output-table__table">
        <thead>
          <tr>
            <th v-for="(col, colIndex) in res.columns" :key="colIndex">
                {{ col }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, rowIndex) in res.values" :key="rowIndex">
            <td v-for="(cell, cellIndex) in row" :key="cellIndex">
              <!-- NULL is shown greyed out, so it differs from an empty text '' -->
              <span v-if="cell === null" class="null-value">NULL</span>
              <template v-else>{{ formatCell(cell) }}</template>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
  <div v-else>
    <p>No results to display.</p>
  </div>
</template>

<script setup lang="ts">
// Shows a result table: column names and rows; NULL values are shown greyed out,
// decimal numbers with at most 12 significant digits (formatCell).
import type { QueryExecResult } from 'sql.js';
import { formatCell } from '../utils/formatCell';

defineProps<{
  /** The result sets returned by sql.js exec() (one per SELECT), or null. */
  result: QueryExecResult[] | null;
}>();
</script>

<style scoped>

</style>

