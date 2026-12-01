<!-- src/components/TablesDisplay.vue -->
<template>
  <div v-if="tables && tables.length">
    <div v-for="table in tables" :key="table.tableName" class="table-area">
      <h3 class="table-name">{{ table.tableName }}</h3>
      <div class="table-data">
        <DataTable :columns="table.columns" :rows="table.values" />
      </div>
    </div>
  </div>
  <div v-else>
    <p class="table-area">No tables to display.</p>
  </div>
</template>

<script setup lang="ts">
// Records of all tables of the current database (one DataTable per table).
import type { Table } from '../classes/Table';
import DataTable from './DataTable.vue';

defineProps<{
  /** All tables of the current database. */
  tables: Table[];
}>();
</script>

<style scoped>
.table {
  margin-top: 1rem;
}

</style>

