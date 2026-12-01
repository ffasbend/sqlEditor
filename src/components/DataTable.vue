<!-- src/components/DataTable.vue -->
<template>
  <table class="output-table__table">
    <thead>
      <tr>
        <th v-for="(col, colIndex) in columns" :key="colIndex">
          <!-- Query results: plain column names -->
          <template v-if="typeof col === 'string'">{{ col }}</template>
          <!-- Database tables: primary key bold/underlined, foreign key red italic with
               a tooltip to the target table/column -->
          <span
            v-else
            :class="{ 'primary-key': col.isPrimaryKey(), 'foreign-key': col.isForeignKey() }"
            v-tooltip.top="col.fk ? col.fk.referencedTable + ' > ' + col.fk.referencedColumn : null"
          >
            {{ col.name }}
          </span>
        </th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="(row, rowIndex) in rows" :key="rowIndex">
        <td v-for="(cell, cellIndex) in row" :key="cellIndex">
          <!-- NULL is shown greyed out, so it differs from an empty text '' -->
          <span v-if="cell === null" class="null-value">NULL</span>
          <template v-else>{{ formatCell(cell) }}</template>
        </td>
      </tr>
    </tbody>
  </table>
</template>

<script setup lang="ts">
// One table of values, used for query results (column names as text) and for the
// records of a database table (columns with key information). NULL values are shown
// greyed out, decimal numbers with at most 12 significant digits (formatCell).
import type { SqlValue } from 'sql.js';
import type { TableColumn } from '../classes/TableColumn';
import { formatCell } from '../utils/formatCell';

defineProps<{
  /** Column names (query result) or columns with key information (database table). */
  columns: (string | TableColumn)[];
  /** The rows, one value per column. */
  rows: SqlValue[][];
}>();
</script>
