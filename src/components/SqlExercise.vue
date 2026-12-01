<!-- src/components/SqlExercise.vue -->
<template>

  <!-- Header -->
  <header class="header-style flex-container">
    <div class="header-content header-content--maximized flex-item-fixed-width">
      <!-- MOBILE Header -->
      <div class="logo">
        <div class="mobile-navbar-logo-wrapper mobile-view">
          <button type="button" class="hamburger-wrapper" aria-label="Show the table structure"
            :aria-expanded="visibleLeft" @click="visibleLeft = true">
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                class="svg-view-stroke"
                d="M3 12H21"
                stroke="#25265E"
                stroke-opacity="0.87"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              ></path>
              <path
                class="svg-view-stroke"
                d="M3 6H21"
                stroke="#25265E"
                stroke-opacity="0.87"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              ></path>
              <path
                class="svg-view-stroke"
                d="M3 18H21"
                stroke="#25265E"
                stroke-opacity="0.87"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              ></path>
            </svg>
          </button>
          <div>
            <h1 class="mobile-editor-name">1GCG Online SQL Editor</h1>
          </div>
        </div>
      </div>
      <!-- PC Header -->
      <h1 class="editor-name pc-view">1GCG Online SQL Editor</h1>
    </div>
    <!-- Select DB -->
    <div class="flex-item-fill-space">
      <div class="select-db">
        <VueSelect
          v-model="selected"
          id="select-db-input"
          aria-label="Select a database"
          :options="dbOptions"
          :get-option-value="(option) => option.label"
          placeholder="Select a database"
          @option-selected="onDatabaseOption"
          @menu-closed="releaseFocusInside('[data-select-popover]')"
        />
      </div>
    </div>
  </header>
  
  <!-- Help -->
  <HelpDrawer v-model:visible="visibleHelp" />

  <!-- Settings -->
  <SettingsDrawer ref="settingsDrawer" />

  <!-- Parameter query values (opened by Run SQL) -->
  <ParameterDialog ref="parameterDialog" />

  <!-- Old exam databases (opened by "Exams…" in the select box) -->
  <ExamDialog ref="examDialog" :exams="exams" />

  <!-- MOBILE - Table Info (left side drawer) -->
  <AppDrawer v-model:visible="visibleLeft" header="Table Infos" position="left">
    <TablesInfo 
      :tables="currentDb.tables"
    />
  </AppDrawer>

  <!-- Body -->
  <div class="sql-content" ref="sqlContentEl" :class="layoutClasses" :style="layoutStyle">
    <!-- PC - Table Info (left side arrow) -->
    <div id="left-side" ref="leftSideEl" class="pc-view"
      :class="leftCollapsed ? 'hide-table-info__wrapper' : 'table-info__wrapper'">
      <div class="container">
        <TablesInfo 
          :tables="currentDb.tables"
        />
      </div>
    </div>

    <!-- PC - divider between table structure and editor -->
    <ResizeHandle v-if="!leftCollapsed" class="pc-view" orientation="vertical"
      label="Resize the table structure"
      @start="startColumnDrag('left')" @move="(d) => moveColumn('left', d)"
      @end="persistLayout" @reset="resetLayout('left')" />

    <!-- Middle section -->
    <div class="sql-section" ref="middleEl">

      <!-- Editor section -->
      <div class="sql-editor__area" ref="editorAreaEl">
        <!-- Editor topbar -->
        <div class="editor-topbar">
          <button type="button" @click="leftCollapsed = !leftCollapsed"
            id="shrink-btn-left"
            class="shrink-btn pc-view"
            :class="leftCollapsed ? 'shrink-btn--right-side' : 'shrink-btn--left'"
            :title="leftCollapsed ? 'Show the table structure' : 'Hide the table structure'"
            :aria-label="leftCollapsed ? 'Show the table structure' : 'Hide the table structure'"
            :aria-expanded="!leftCollapsed"
            aria-controls="left-side"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                class="svg-view-stroke"
                d="M6 12L10 8L6 4"
                stroke="#25265E"
                stroke-opacity="0.87"
                stroke-width="1.33333"
                stroke-linecap="round"
                stroke-linejoin="round"
              ></path>
            </svg>
          </button>
          <div class="input-tab">
            <h2>Input</h2>
          </div>

          <div class="editor-btn__wrapper header-bar">
            
            <!-- live indicator -->
            <div class="live-indicator-wrapper">
              <LiveIndicator 
                :isAutoDisabled="liveAutoDisabled"
                :isUserDisabled="liveDisabledByUser"
                @click="toggleLiveUpdates"
              />
            </div>

            <!-- Editor icons -->
            <ul class="editor-btn-list">
              <li class="editor-btn-list__item">
                <!-- Help text icons -->
                <button class="editor-btn" @click="visibleHelp = true">
                  <svg 
                    width="18px" 
                    height="18px" 
                    viewBox="0 0 0.45 0.45" 
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path fill-rule="evenodd"
                      d="M0 0.225C0 0.101 0.101 0 0.225 0s0.225 0.101 0.225 0.225 -0.101 0.225 -0.225 0.225S0 0.349 0 0.225m0.25 0.045H0.202v-0.003c0 -0.044 0.011 -0.051 0.031 -0.063q0.003 -0.002 0.007 -0.004c0.016 -0.01 0.029 -0.023 0.029 -0.042 0 -0.021 -0.017 -0.035 -0.037 -0.035 -0.019 0 -0.037 0.009 -0.039 0.034H0.142C0.143 0.106 0.184 0.079 0.232 0.079c0.052 0 0.088 0.033 0.088 0.078 0 0.031 -0.016 0.051 -0.041 0.066l-0.005 0.003c-0.018 0.011 -0.023 0.014 -0.023 0.04V0.27zm0.004 0.068a0.03 0.03 0 0 1 -0.03 0.03 0.03 0.03 0 0 1 -0.03 -0.03 0.03 0.03 0 0 1 0.03 -0.03c0.016 0 0.03 0.013 0.03 0.03z" 
                      fill="#5C5F62"
                      />
                    </svg>                
                </button>
                <!-- Settings icon -->
                <button class="editor-btn" @click="openSettings">
                  <svg 
                    width="18px" 
                    height="18px" 
                    viewBox="0 0 18 18" 
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path style=" stroke:none;fill-rule:nonzero;fill:rgb(0%,0%,0%);fill-opacity:1;"
                      d="M 14.574219 9.730469 C 14.601562 9.492188 14.625 9.246094 14.625 9 C 14.625 8.753906 14.601562 8.507812 14.574219 8.269531 L 16.160156 7.027344 C 16.300781 6.914062 16.34375 6.710938 16.25 6.546875 L 14.75 3.949219 C 14.65625 3.789062 14.460938 3.71875 14.292969 3.789062 L 12.421875 4.542969 C 12.039062 4.246094 11.613281 3.992188 11.15625 3.800781 L 10.875 1.816406 C 10.839844 1.640625 10.6875 1.5 10.5 1.5 L 7.5 1.5 C 7.3125 1.5 7.160156 1.640625 7.128906 1.816406 L 6.847656 3.800781 C 6.390625 3.992188 5.964844 4.242188 5.578125 4.542969 L 3.710938 3.789062 C 3.542969 3.722656 3.347656 3.789062 3.253906 3.949219 L 1.753906 6.546875 C 1.660156 6.707031 1.703125 6.910156 1.84375 7.027344 L 3.425781 8.269531 C 3.398438 8.507812 3.375 8.753906 3.375 9 C 3.375 9.246094 3.398438 9.492188 3.425781 9.730469 L 1.84375 10.972656 C 1.703125 11.085938 1.660156 11.289062 1.753906 11.453125 L 3.253906 14.050781 C 3.347656 14.210938 3.542969 14.28125 3.710938 14.210938 L 5.578125 13.457031 C 5.964844 13.753906 6.390625 14.007812 6.847656 14.199219 L 7.128906 16.183594 C 7.160156 16.359375 7.3125 16.5 7.5 16.5 L 10.5 16.5 C 10.6875 16.5 10.839844 16.359375 10.871094 16.183594 L 11.152344 14.199219 C 11.609375 14.007812 12.035156 13.757812 12.421875 13.457031 L 14.289062 14.210938 C 14.457031 14.277344 14.652344 14.210938 14.746094 14.050781 L 16.246094 11.453125 C 16.339844 11.292969 16.296875 11.089844 16.15625 10.972656 Z M 9 11.625 C 7.546875 11.625 6.375 10.453125 6.375 9 C 6.375 7.546875 7.546875 6.375 9 6.375 C 10.453125 6.375 11.625 7.546875 11.625 9 C 11.625 10.453125 10.453125 11.625 9 11.625 Z M 9 11.625 "
                      />
                    </svg>                
                </button>
              </li>
            </ul>
            <button 
              @click="() => void runQuery(false)"
              :disabled="isRunSqlDisabled(liveDisabledByUser, liveAutoDisabled)"
              class="cta-btn" style=""
            >
              Run SQL 
            </button>
            <button type="button" @click="rightCollapsed = !rightCollapsed"
              id="shrink-btn-right"
              class="shrink-btn pc-view"
              :class="rightCollapsed ? 'shrink-btn--left-side' : 'shrink-btn--right'"
              :title="rightCollapsed ? 'Show the available tables' : 'Hide the available tables'"
              :aria-label="rightCollapsed ? 'Show the available tables' : 'Hide the available tables'"
              :aria-expanded="!rightCollapsed"
              aria-controls="right-side"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  class="svg-view-stroke"
                  d="M6 12L10 8L6 4"
                  stroke="#25265E"
                  stroke-opacity="0.87"
                  stroke-width="1.33333"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                ></path>
              </svg>
            </button>
          </div>
        </div>

        <!-- Info Message -->
        <div class="info-message"
          :class="{ 'info-message-hidden': !message }"
        >
            {{ message }}
        </div>

        <!-- Note: a table/column [name] used as a value (read as the column, not a parameter) -->
        <div v-if="nameWarning" class="name-warning" role="status">
          {{ nameWarning }}
        </div>
        
        <!-- Editor -->
        <div class="sql-editor-input__area">
          <SqlEditor
            v-model="sqlContent"
            :error="queryError ? 'Query error' : ''"
            @change="onQueryChange"
          />
          <div v-if="feedback" :class="['feedback', feedbackKind && `feedback--${feedbackKind}`]">
            {{ feedback }}
          </div>
        </div>
      </div>

      <!-- PC - divider between editor and output -->
      <ResizeHandle class="pc-view" orientation="horizontal"
        label="Resize the editor and the output"
        @start="startEditorDrag" @move="moveEditor"
        @end="persistLayout" @reset="resetLayout('editor')" />

      <!-- PC - Output section -->
      <div class="output-wrapper pc-view">
        <h2 class="section-table-title">Output</h2>
        <div class="output-area">
          <div class="output-area__table">
            <!-- User Query Result -->
            <div v-if="userResult && userResult.length" class="mt-4">
              <ResultDisplay :result="userResult" />
            </div>
          </div>
          <p class="success-message"></p>
        </div>
      </div>

      <!-- MOBILE - Tabs -->
      <div class="output__wrapper mobile-view">
        <!-- Tabs (WAI-ARIA tabs pattern): arrow keys / Home / End move between them -->
        <div role="tablist" aria-label="Output and tables" class="output-header__container">
          <button
            v-for="(tab, i) in OUTPUT_TABS"
            :key="tab.id"
            :id="`output-tab-${tab.id}`"
            type="button"
            role="tab"
            class="output-header"
            :aria-selected="activeTab === tab.id"
            :aria-controls="`output-panel-${tab.id}`"
            :tabindex="activeTab === tab.id ? 0 : -1"
            @click="activeTab = tab.id"
            @keydown="onTabKey($event, i)"
          >{{ tab.label }}</button>
        </div>

        <div class="output-panels">
          <!-- MOBILE - User Query Result -->
          <div v-show="activeTab === 'output'" id="output-panel-output" role="tabpanel"
            aria-labelledby="output-tab-output" class="output-table">
            <div class="output-area">
              <div class="output-area__table">
                <div v-if="userResult && userResult.length" class="mt-4">
                  <ResultDisplay :result="userResult" />
                </div>
              </div>
              <p class="success-message"></p>
            </div>
          </div>

          <!-- MOBILE - Available Tables Display -->
          <div v-show="activeTab === 'tables'" id="output-panel-tables" role="tabpanel"
            aria-labelledby="output-tab-tables" class="available-tables">
            <TablesDisplay :tables="currentDb.tables" />
          </div>
        </div>
      </div>
    </div>

    <!-- PC - divider between editor and available tables -->
    <ResizeHandle v-if="!rightCollapsed" class="pc-view" orientation="vertical"
      label="Resize the available tables"
      @start="startColumnDrag('right')" @move="(d) => moveColumn('right', d)"
      @end="persistLayout" @reset="resetLayout('right')" />

    <!-- PC RIGHT SIDE - Available Tables Display -->
    <div id="right-side" ref="rightSideEl" class="pc-view"
      :class="rightCollapsed ? 'hide-available-table__wrapper' : 'available-table__wrapper'">
      <h2 class="section-table-title header-bar">Available Tables</h2>
      <div class="available-tables">
        <TablesDisplay 
          :tables="currentDb.tables"
        />
      </div>
    </div>

  </div>
</template>

<script setup lang="ts">
// The SQL exercise page: header with the database select box, help and settings
// drawers, the editor with the Run SQL button and live indicator, the query output and
// the table panels (PC: three resizable columns; tablet/mobile: drawer and tabs).
// The query logic is in useQueryRunner, the resizable layout in useResizableLayout.
import { ref, computed, onMounted, watch, defineAsyncComponent } from 'vue';
import { Select as VueSelect } from 'vue3-select-component';
import 'vue3-select-component/styles.css'; // its look; see the box-sizing note in style.css
import AppDrawer from './AppDrawer.vue';
import TablesDisplay from './TablesDisplay.vue';
import TablesInfo from './TablesInfo.vue';
import ResultDisplay from './ResultDisplay.vue';
import LiveIndicator from './LiveIndicator.vue';
import EditorLoading from './EditorLoading.vue';
import EditorLoadError from './EditorLoadError.vue';
import ResizeHandle from './ResizeHandle.vue';
import HelpDrawer from './HelpDrawer.vue';
import SettingsDrawer from './SettingsDrawer.vue';
import ParameterDialog from './ParameterDialog.vue';
import ExamDialog from './ExamDialog.vue';
import { initDatabase, getDatabase } from '../utils/database';
import { isRunSqlDisabled } from '../utils/runButton';
import { releaseFocusInside } from '../utils/focus';
import { readItem, writeItem } from '../utils/storage';
import dbs, { type SampleDatabase } from '../utils/dbs';
import exams from '../utils/exams';
import { useQueryRunner } from '../composables/useQueryRunner';
import { useResizableLayout } from '../composables/useResizableLayout';

/**
 * The SQL editor (Monaco) is most of the app's JavaScript: loaded as its own file after
 * the page appears, so a slow phone shows the page instead of a blank screen. Its
 * placeholder has the editor's size; on a failed load (connection) a message asks to reload.
 */
const SqlEditor = defineAsyncComponent({
  loader: () => import('./SqlEditor.vue'),
  loadingComponent: EditorLoading,
  errorComponent: EditorLoadError,
  delay: 0,
});

/** The output tabs of the phone / tablet layout (replaced PrimeVue's Tabs). */
const OUTPUT_TABS = [
  { id: 'output', label: 'Output' },
  { id: 'tables', label: 'Available Tables' },
] as const;

/** The selected output tab. */
const activeTab = ref<(typeof OUTPUT_TABS)[number]['id']>('output');

/**
 * Keyboard on a tab: ← / → go to the previous / next tab (wrapping), Home / End to the
 * first / last; the tab reached is selected and focused.
 * @param event - The key event.
 * @param index - The position of the tab that has the focus.
 */
const onTabKey = (event: KeyboardEvent, index: number) => {
  const last = OUTPUT_TABS.length - 1;
  const target = { ArrowLeft: index === 0 ? last : index - 1, ArrowRight: index === last ? 0 : index + 1, Home: 0, End: last }[event.key];
  if (target === undefined) return;
  event.preventDefault();
  activeTab.value = OUTPUT_TABS[target].id;
  document.getElementById(`output-tab-${OUTPUT_TABS[target].id}`)?.focus();
};

/** Mobile/tablet drawer with the table structure, and the help drawer. */
const visibleLeft = ref(false);
const visibleHelp = ref(false);

/** The settings drawer, opened with its open() method. */
const settingsDrawer = ref<InstanceType<typeof SettingsDrawer> | null>(null);

/** Opens the settings drawer (if it is mounted). */
const openSettings = () => {
  settingsDrawer.value?.open();
};

/** The parameter dialog, opened with its open() method. */
const parameterDialog = ref<InstanceType<typeof ParameterDialog> | null>(null);

/** The selected sample database in the select box: its label. (Not its SQL script:
 *  the select box writes the selected value into the page as an attribute.) */
const selected = ref('');

/** The exam dialog, opened with its open() method. */
const examDialog = ref<InstanceType<typeof ExamDialog> | null>(null);

/** Label of the last entry of the select box, which opens the exam dialog. */
const EXAMS_LABEL = 'Exams…';

/** The exam loaded last, as a select box entry ("Exam: <name>"), or null. */
const examOption = ref<SampleDatabase | null>(null);

/**
 * The entries of the select box: the sample databases, the exam loaded last (so the box
 * can show it and it can be chosen again) and "Exams…" (only if there are exams).
 */
const dbOptions = computed<SampleDatabase[]>(() => [
  ...dbs,
  ...(examOption.value ? [examOption.value] : []),
  ...(exams.length ? [{ label: EXAMS_LABEL, value: '' }] : []),
]);

/** Label of the database loaded last ('' before the first one), restored by "Exams…". */
let loadedLabel = '';

/**
 * An entry of the select box was chosen. A database is loaded at once; "Exams…" opens
 * the exam dialog: the box shows the current database again meanwhile (the select box
 * has already switched to "Exams…"), and a chosen exam is loaded and shown as
 * "Exam: <name>"; on Cancel / Esc nothing changes.
 * @param option - The chosen entry.
 */
const onDatabaseOption = async (option: SampleDatabase) => {
  if (option.label !== EXAMS_LABEL) {
    loadedLabel = option.label;
    await selectDatabase(option.value);
    return;
  }
  selected.value = loadedLabel;
  const chosen = await examDialog.value?.open();
  if (!chosen) return;
  const label = `Exam: ${chosen.exam.name}`;
  examOption.value = { label, value: chosen.sql };
  selected.value = label;
  loadedLabel = label;
  await selectDatabase(chosen.sql);
};

// SQL editor content, restored from localStorage (default text if storage is blocked)
const sqlContent = ref(readItem('sqlQuery') || '-- Write your SQL query here\nSELECT ;');

// Save automatically on change (ignored if storage is blocked)
watch(sqlContent, (newVal) => {
  writeItem('sqlQuery', newVal);
});

const {
  feedback,
  feedbackKind,
  message,
  nameWarning,
  userResult,
  queryError,
  liveAutoDisabled,
  liveDisabledByUser,
  currentDb,
  runQuery,
  selectDatabase,
  onQueryChange,
  toggleLiveUpdates,
} = useQueryRunner({
  getSql: () => sqlContent.value,
  getDatabase,
  openDatabase: initDatabase,
  // not mounted yet: nothing to ask with, so the query counts as cancelled
  askParameters: (names, previous) =>
    parameterDialog.value?.open(names, previous) ?? Promise.resolve(null),
});

const {
  leftCollapsed,
  rightCollapsed,
  sqlContentEl,
  leftSideEl,
  rightSideEl,
  middleEl,
  editorAreaEl,
  layoutClasses,
  layoutStyle,
  startColumnDrag,
  moveColumn,
  startEditorDrag,
  moveEditor,
  persistLayout,
  resetLayout,
} = useResizableLayout();

onMounted(async () => {
  // Empty database until the user selects one (queries then report errors, not crash)
  await initDatabase('');
});
</script>

<style scoped>
.ml-2 {
  margin-left: 0.5rem;
}

.card{
  padding: 0;
}

#availableTables {
  overflow: auto;
    height: calc(100% - 20px);
    padding-top: 0;
    padding-bottom: 12px;
}

</style>
