<!-- src/components/TablesInfo.vue -->
<template>
  <div v-if="tables && tables.length">
    <div v-for="(table, index) in tables" :key="table.tableName"
      :class="(index != Object.keys(tables).length - 1) ? 'table-info' : 'last-table-info'">
      <TableInfo 
        :label="table.tableName"
        :result="table.columns" 
      />
    </div>
  </div>
  <div v-else>
    <p>No tables defined.</p>
  </div>
</template>

<script setup lang="ts">
// Structure of all tables of the current database (one TableInfo per table).
import type { Table } from '../classes/Table';
import TableInfo from './TableInfo.vue';

defineProps<{
  /** All tables of the current database. */
  tables: Table[];
}>();
</script>

