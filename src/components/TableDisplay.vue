<!-- src/components/TableDisplay.vue -->
<template>
  <div v-if="result">
    <div>
      <table class="output-table__table">
        <thead>
          <tr>
            <th v-for="(col, colIndex) in result.columns" :key="colIndex">
              <span
                :class="{ 'primary-key': col.isPrimaryKey(), 
                          'foreign-key': col.isForeignKey() }"
                v-tooltip.top="col.fk ? col.fk.referencedTable + ' > ' + col.fk.referencedColumn : null"
              >
                {{ col.name }}
              </span>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, rowIndex) in result.values" :key="rowIndex">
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
// Shows the records of one database table; NULL values are shown greyed out,
// decimal numbers with at most 12 significant digits (formatCell).
import type { Table } from '../classes/Table';
import { formatCell } from '../utils/formatCell';

defineProps<{
  /** The table (columns with key information, and its rows). */
  result: Table | null;
}>();
</script>

<style scoped>

</style>

