<!-- src/components/SqlExercise.vue -->
<template>

  <!-- Header -->
  <header class="header-style flex-container">
    <div class="header-content header-content--maximized flex-item-fixed-width">
      <!-- MOBILE Header -->
      <div class="logo">
        <div class="mobile-navbar-logo-wrapper mobile-view">
          <span class="hamburger-wrapper" @click="visibleLeft = true">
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
          </span>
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
          inputId="select-db-input"
          :options="dbs"
          placeholder="Select a database"
          @option-selected="(option) => handleValueChange(option.value)"
        />
      </div>
    </div>
  </header>
  
  <!-- Help -->
  <Drawer v-model:visible="visibleHelp" :header="`Online SQL Editor Help (v${appVersion})`" position="top" style="height: auto" class="help-section">
  <a 
    href="https://github.com/ffasbend/sqlEditor"
    target="_blank"
    rel="noopener noreferrer"
  >
    View GitHub Repository
  </a>
    <h2>General Info</h2>
    <ul>
      <li>
        A single <strong>SELECT</strong> query (except parameterized queries) is executed
        automatically with live updates, including error messages.
      </li>
      <li>
        All other queries (e.g. <strong>INSERT</strong>, <strong>UPDATE</strong>, <strong>DELETE</strong>, ...)
        parameterized queries and several queries separated by <code>;</code> must be
        executed using the <strong>RUN SQL</strong> button.
        After an error, <strong>RUN SQL</strong> stays active, so e.g. a parameter query
        can be run again with other values.
      </li>
      <li>
        Decimal numbers in queries use a dot (<code>.</code>) as decimal separator;
        parameter values may also use a comma (<code>12,5</code>).
      </li>
      <li>
        To manually enable or disable live updates, click the status indicator (🟢).
      </li>  
      <li>
        The latest query is automatically saved and restored across page reloads using localStorage.
      </li>  
      <li>
        On a wide screen, drag the dividing lines to resize the areas: the lines left and
        right of the editor change the width of the side columns, the line between editor
        and output changes their heights. Double-click a line to reset it; the sizes are
        remembered. The arrow buttons (‹ ›) hide or show the side columns.
      </li>
    </ul> 

    <h2>Support for MS Access</h2>
    <ul>
      <li>
        Text may be written in single or double quotes (<code>'Muller'</code> or
        <code>"Muller"</code>); names may be written in brackets (<code>[Date de naissance]</code>).
      </li>
      <li>
        <strong>LIKE</strong> patterns accept MS Access wildcards <code>*</code> (any text),
        <code>?</code> (one character), <code>#</code> (one digit) or SQL wildcards
        <code>%</code> (any text), <code>_</code> (one character), but not both styles
        in one pattern. <code>[A-C]</code> and <code>[!A-C]</code> / <code>[^A-C]</code>
        match one character in / not in a range; <code>[%]</code>, <code>[*]</code>, …
        match the character itself. Patterns are case-insensitive.
      </li>
      <li>
        MS Access date literals are converted to the SQL date format:
        <code>#mm/dd/yyyy#</code> (month first, as in Access), <code>#yyyy-mm-dd#</code>,
        optionally with a time (<code>#12/31/2024 14:30#</code>, <code>#12/31/2024 2:30 PM#</code>).<br />
        The year may be entered with 2 or 4 digits
        (e.g. <code>#12/31/99#</code> or <code>#12/31/1999#</code>).
        Two-digit years &lt; 50 are interpreted as 20xx, and years ≥ 50 as 19xx.<br />
        Impossible dates (e.g. <code>#13/40/2023#</code>) are reported as an error.
      </li>
      <li>
        MS Access date functions <code>YEAR()</code>, <code>MONTH()</code>,
        <code>DAY()</code>, <code>DATE()</code>, <code>TIME()</code> and <code>NOW()</code>
        are supported (local time).
      </li>
      <li>
        Date arithmetic works as in MS Access: date − date gives the number of days
        (<code>DATE() - EntréeService &lt;= 15</code>), date ± number gives a date
        (<code>EntréeService &gt;= DATE() - 15</code>, <code>#12/31/2024# + 1</code>).
        A fraction of a day adds a time (<code>NOW() - 0.5</code> = 12 hours ago).
      </li>
      <li>
        In the result and table views, <span class="null-value">NULL</span> (no value) is
        shown greyed out; an empty text <code>''</code> is shown as an empty cell.
        Decimal numbers are shown with at most 12 significant digits
        (<code>33 * 1.1</code> shows 36.3, not 36.300000000000004); the stored value is
        not rounded. For a fixed number of decimals use <code>ROUND(x, 2)</code>.
      </li>
      <li>
        MS Access parameter queries (<code>[...]</code>) are supported; each parameter
        is asked once via a popup dialog (Cancel stops the query). Numbers, dates
        (<code>1/5/2024</code>) and text are recognised automatically.
      </li>
      <li>
        Accepts YES/NO as boolean values.
      </li>
    </ul>

    <h2>Small screen support</h2>
    <ul>
      <li>
        <strong>Menu button</strong> (top left): view information about all tables,
        including column data types.
      </li>
      <li>
        <strong>Output</strong> tab: displays the results of the current query.
      </li>
      <li>
        <strong>Available Tables</strong> tab: lists all tables and their records.
      </li>
    </ul>
  </Drawer>

  <!-- Settings -->
  <SettingsDrawer ref="settingsDrawer" />

  <!-- MOBILE - Table Info (left side drawer) -->
  <Drawer v-model:visible="visibleLeft" header="Table Infos">
    <TablesInfo 
      :tables="currentDb.tables"
    />
  </Drawer>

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
          <a @click="leftCollapsed = !leftCollapsed"
            id="shrink-btn-left"
            class="shrink-btn pc-view"
            :class="leftCollapsed ? 'shrink-btn--right-side' : 'shrink-btn--left'"
            :title="leftCollapsed ? 'Show the table structure' : 'Hide the table structure'"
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
          </a>
          <div class="input-tab">
            <h2>Input</h2>
          </div>

          <div class="editor-btn__wrapper header-bar">
            
            <!-- live indicator -->
            <div class="live-indicator-wrapper">
              <LiveIndicator 
                :isAutoDisabled="areLiveUpdatesAutoDisabled"
                :isUserDisabled="areLiveUpdatesDisabledByUser"
                @click="toggleManuallyEnabledLiveUpdates"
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
              <!-- <li class="editor-btn-list__item">
                <button class="editor-btn">
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 18 18"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      class="svg-view-stroke"
                      fill-rule="evenodd"
                      clip-rule="evenodd"
                      d="M8.88889 10.3704C9.70709 10.3704 10.3704 9.70715 10.3704 8.88895C10.3704 8.07075 9.70709 7.40747 8.88889 7.40747C8.07069 7.40747 7.40741 8.07075 7.40741 8.88895C7.40741 9.70715 8.07069 10.3704 8.88889 10.3704Z"
                      stroke-opacity="0.87"
                      stroke-width="1.77778"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    ></path>
                    <path
                      class="svg-view-stroke"
                      fill-rule="evenodd"
                      clip-rule="evenodd"
                      d="M8.88889 4.44441C9.70709 4.44441 10.3704 3.78113 10.3704 2.96293C10.3704 2.14473 9.70709 1.48145 8.88889 1.48145C8.07069 1.48145 7.40741 2.14473 7.40741 2.96293C7.40741 3.78113 8.07069 4.44441 8.88889 4.44441Z"
                      stroke-opacity="0.87"
                      stroke-width="1.77778"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    ></path>
                    <path
                      class="svg-view-stroke"
                      fill-rule="evenodd"
                      clip-rule="evenodd"
                      d="M8.88889 16.2963C9.70709 16.2963 10.3704 15.6331 10.3704 14.8149C10.3704 13.9967 9.70709 13.3334 8.88889 13.3334C8.07069 13.3334 7.40741 13.9967 7.40741 14.8149C7.40741 15.6331 8.07069 16.2963 8.88889 16.2963Z"
                      stroke-opacity="0.87"
                      stroke-width="1.77778"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    ></path>
                  </svg>                  
                </button>
              </li> -->
            </ul>
            <button 
              @click="() => runQuery(false)"
              :disabled="isRunSqlDisabled(areLiveUpdatesDisabledByUser, areLiveUpdatesAutoDisabled)"
              class="cta-btn" style=""
            >
              Run SQL 
            </button>
            <a @click="rightCollapsed = !rightCollapsed"
              id="shrink-btn-right"
              class="shrink-btn pc-view"
              :class="rightCollapsed ? 'shrink-btn--left-side' : 'shrink-btn--right'"
              :title="rightCollapsed ? 'Show the available tables' : 'Hide the available tables'"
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
            </a>
          </div>
        </div>

        <!-- Info Message -->
        <div class="info-message"
          :class="{ 'info-message-hidden': !message }"
        >
            {{ message }}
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
      <Tabs value="0" class="output__wrapper mobile-view">
        <TabList class="output-header__container">
            <Tab value="0" class="output-header">Output</Tab>
            <Tab value="1" class="output-header">Available Tables</Tab>
        </TabList>

        <TabPanels class="output-panels">
          <!-- MOBILE - User Query Result -->
          <TabPanel value="0" class="output-table">
            <div class="output-area">
              <div class="output-area__table">
                <div v-if="userResult && userResult.length" class="mt-4">
                  <ResultDisplay :result="userResult" />
                </div>
              </div>
              <p class="success-message"></p>
            </div>
            </TabPanel>

            <!-- MOBILE - Available Tables Display -->
            <TabPanel value="1" class="available-tables">
              <TablesDisplay 
                :tables="currentDb.tables"
              />
            </TabPanel>
        </TabPanels>
      </Tabs>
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

<script setup>
import { ref, onMounted, watch, computed } from 'vue';
import { initDatabase, getDatabase } from '../utils/database';
import {
  stripComments,
  liveBlockReason,
  isSelectQuery,
  findParameters,
  askParameters,
  fillParameters,
  toSqlite,
} from '../utils/accessSql';
import VueSelect from "vue3-select-component";
import TableDisplay from './TableDisplay.vue';
import TablesDisplay from './TablesDisplay.vue';
import TablesInfo from './TablesInfo.vue';
import ResultDisplay from './ResultDisplay.vue';
import LiveIndicator from './LiveIndicator.vue';
import SqlEditor from './SqlEditor.vue';
import ResizeHandle from './ResizeHandle.vue';
import { isRunSqlDisabled } from '../utils/runButton.js';
import { browserStorage, readItem, writeItem } from '../utils/storage.js';
import { clampColumnWidth, clampEditorRatio, loadLayout, saveLayout } from '../utils/layout.js';

/**
 * Settings drawer component and control
 * 
 * The reactive reference `settingsDrawer` will hold a reference to the SettingsDrawer component
 * instance once it is mounted. Initially, it is null because the component hasn’t been rendered yet.
 */
import SettingsDrawer from "./SettingsDrawer.vue";
const settingsDrawer = ref(null);

/**
 * Opens the settings drawer programmatically.
 * 
 * Uses the `settingsDrawer` component reference and calls its `open()` method.
 * The optional chaining (`?.`) ensures no error occurs if the component is not yet mounted.
 */
const openSettings = () => {
  settingsDrawer.value?.open();
};

import debounce from '../utils/debounce';
import dbs from '../utils/dbs';

// PrimeVue
import Drawer from 'primevue/drawer';
import Tabs from 'primevue/tabs';
import TabList from 'primevue/tablist';
import Tab from 'primevue/tab';
import TabPanels from 'primevue/tabpanels';
import TabPanel from 'primevue/tabpanel';

import { logger } from '../utils/logger';

// Classes
import { CurrentDB } from "../classes/CurrentDB";

/**
 * Reactive State variables
 */
// Reactive variables to show the left side panel or the help section
const visibleLeft = ref(false)
const visibleHelp = ref(false)

// App version, injected at build time from package.json (see vite.config.js)
const appVersion = __APP_VERSION__

// SQL Editor content, restored from localStorage (empty if storage is blocked)
const sqlContent = ref(readItem('sqlQuery')
  || '-- Write your SQL query here\nSELECT ;');

// Save automatically on change (ignored if storage is blocked)
watch(sqlContent, (newVal) => {
  writeItem('sqlQuery', newVal);
});


// Text below the editor and its colour: 'error' (red), 'warning' (orange),
// 'success' (green) or '' (neutral); styles .feedback--* in style.css
const feedback = ref('');
const feedbackKind = ref('');

/**
 * Shows a message below the editor.
 * @param {string} text - The message ('' hides it).
 * @param {'error'|'warning'|'success'|''} kind - Its colour.
 */
const showFeedback = (text, kind) => {
  feedback.value = text;
  feedbackKind.value = kind;
};
const userResult = ref(null);
let selected = ref('');     // sql to create selected db
const isDbSelected = ref(false); // has user selected a database?
// Whether the last run of the query failed (any error, not only syntax);
// marks the editor, but does not disable "Run SQL" (see utils/runButton.js)
const queryError = ref(false);
// Define a reactive variable to store the message from the child component
const message = ref('No Database selected');

// Whether live updates are auto-disabled due to parametrized or Non-SELECT queries
const areLiveUpdatesAutoDisabled = ref(false);

// Whether live updates are manually disabled by user
const areLiveUpdatesDisabledByUser = ref(false);

const currentDb = ref(new CurrentDB()); // current database object

// Store the last valid result
const lastValidResult = ref(null);


// Define a method to handle the emitted event
const handleValueChange = async (sql) => {
  await initDatabase(sql);
  isDbSelected.value = true;
  loadInitialTables(); // build currentDb → fills the table panels
  showFeedback('', '');
};

const toggleManuallyEnabledLiveUpdates = () => {
  areLiveUpdatesDisabledByUser.value = !areLiveUpdatesDisabledByUser.value;
  if (!areLiveUpdatesDisabledByUser.value) {
    // re-execute the last valid query
    executeDebouncedQuery();
  } else {
    message.value = 'Live updates manually disabled by user. Click "Run SQL".';
  }
  logger.info('Toggle live updates requested: ' + areLiveUpdatesDisabledByUser.value);
};


const onQueryChange = () => {
  showFeedback('', '');
  logger.debug('Query changed, executing debounced query...');
  executeDebouncedQuery();
};





/**
 * Debounced function to execute the query as the user types.
 */
const executeDebouncedQuery = debounce(() => {
  runQuery(true); // live updates
}, 500);

/**
 * Executes the current SQL query safely.
 * - Handles database not initialized.
 * - Checks if live updates are allowed for SELECT queries.
 * - Catches and reports errors.
 *
 * @param {boolean} liveEnabled Whether this execution is triggered by live updates
 */
const runQuery = (liveEnabled = false) => {

  // Check for valid database connection
  const db = getDatabase();
  if (!db) {
    showFeedback('Database not initialized.', 'error');
    return;
  }

  // Get query from editor
  var query = getSanitizedQuery();

  if (!liveEnabled && !query) {
    showFeedback('Query is empty.', 'warning');
    return;
  }

  // Live updates only support SELECT queries without parameters
  if (liveEnabled) {
    // check if query can be live executed (SELECT query without parameters)
    const blockReason = liveBlockReason(query, knownNames());
    if (blockReason) {
      // disable live updates
      logger.debug(`Live updates auto-disabled (${blockReason}).`, query);
      areLiveUpdatesAutoDisabled.value = true;
      userResult.value = null;
      queryError.value = false;

      if (areLiveUpdatesDisabledByUser.value) {
        message.value = 'Live updates manually disabled by user. Click "Run SQL".';
      } else if (blockReason === 'parameters') {
        message.value = 'Live updates do not support parameter queries. Click "Run SQL".';
      } else if (blockReason === 'multiple-statements') {
        message.value = 'Live updates only run a single query. Click "Run SQL".';
      } else {
        message.value = 'Live updates only support SELECT queries. Click "Run SQL".';
      }
      return;
    }

    // Before stopping (if live updates are disabled by user),
    // reset auto-enabled live updates and message
    areLiveUpdatesAutoDisabled.value = false;
    message.value = '';
    if (areLiveUpdatesDisabledByUser.value) {
      message.value = 'Live updates manually disabled by user. Click "Run SQL".';
      return;
    } else if (!isDbSelected.value) {
      message.value = 'No Database selected';
    }
  }

  try {
    if (!liveEnabled) {
      // MS Access parameter query ([..]): ask for each parameter once
      const params = findParameters(query, knownNames());
      if (params.length > 0) {
        const values = askParameters(params, (name) => prompt(`${name}:`));
        if (values === null) {
          showFeedback('Query cancelled.', 'warning');
          return;
        }
        query = fillParameters(query, values, knownNames());
      }
    }

    // Convert query from MS Access format to SQLite (may throw AccessSqlError)
    query = toSqlite(query);

    const result = db.exec(query);
    logger.success(query);
    logger.debug("Query result", result);
    userResult.value = result;
    lastValidResult.value = result;
    queryError.value = false;
    // check if SELECT query
    if (!isSelectQuery(query)) {
      // show number of affected rows
      showFeedback(db.getRowsModified() + ' row(s) affected', 'success');
      loadInitialTables(); // reload tables if no select
    } else {
      showFeedback('', '');
    }
  } catch (error) {
    queryError.value = true;
    showFeedback(error.message, 'error');
    logger.error(query, error);
    userResult.value = null;
  }
}

/**
 * Retrieves and sanitizes the current SQL query from the editor.
 * - Removes -- and block comments (but not "--" inside text such as 'a--b').
 * - Trims leading/trailing spaces.
 *
 * @returns {string} Sanitized SQL query, an empty string if no query is present.
 */
const getSanitizedQuery = () => {
  return stripComments(sqlContent.value).trim();
};

/**
 * Lowercase names of all tables and columns of the current database; [names] in
 * this set are not parameters.
 * @returns {Set<string>} The names.
 */
const knownNames = () => currentDb.value.allTableAndColumnNames;

const resetState = () => {
  sqlContent.value = '-- Write your SQL query here\nSELECT * FROM employees;';
  showFeedback('', '');
  userResult.value = null;
  queryError.value = false;
};

/**
 * Load the initial tables from the database.
 */
const loadInitialTables = () => {
  const db = getDatabase();

  if (db) {
    currentDb.value = new CurrentDB(db); // reload current db
    //message.value = '';
  }

  // reevaluate query if db has changed
  executeDebouncedQuery();
};

// ---------------------------------------------------------------------------
// Resizable PC layout: left / right column width and editor height
// (see src/utils/layout.js; the CSS uses the values only in the PC layout)
// ---------------------------------------------------------------------------

// Whether the left (table structure) / right (available tables) column is collapsed
// with the ◀ / ▶ buttons. Collapsing keeps the dragged width for reopening.
const leftCollapsed = ref(false);
const rightCollapsed = ref(false);

/** Dragged sizes; null = default size from the CSS. */
const layout = ref(loadLayout(browserStorage()));

const sqlContentEl = ref(null);
const leftSideEl = ref(null);
const rightSideEl = ref(null);
const middleEl = ref(null);
const editorAreaEl = ref(null);

/** Classes telling the CSS which sizes were set by dragging. */
const layoutClasses = computed(() => ({
  'has-left-width': layout.value.left !== null,
  'has-right-width': layout.value.right !== null,
  'has-editor-height': layout.value.editor !== null,
}));

/** CSS variables with the dragged sizes. */
const layoutStyle = computed(() => ({
  '--left-width': layout.value.left !== null ? `${layout.value.left}px` : undefined,
  '--right-width': layout.value.right !== null ? `${layout.value.right}px` : undefined,
  '--editor-height': layout.value.editor !== null ? `${layout.value.editor * 100}%` : undefined,
}));

// Sizes measured when a drag starts; moves are relative to them.
let dragStart = null;

/**
 * Measures the columns when a column divider drag starts.
 * @param {'left'|'right'} side - The column being resized.
 */
const startColumnDrag = (side) => {
  const own = side === 'left' ? leftSideEl.value : rightSideEl.value;
  const other = side === 'left' ? rightSideEl.value : leftSideEl.value;
  dragStart = {
    size: own.getBoundingClientRect().width,
    other: other.getBoundingClientRect().width,
    container: sqlContentEl.value.getBoundingClientRect().width,
  };
};

/**
 * Resizes a column while its divider is dragged.
 * @param {'left'|'right'} side - The column being resized.
 * @param {number} delta - Px moved to the right since the drag started.
 */
const moveColumn = (side, delta) => {
  if (!dragStart) return;
  // The right column grows when its (left-hand) divider moves to the left.
  const wanted = side === 'left' ? dragStart.size + delta : dragStart.size - delta;
  layout.value = { ...layout.value, [side]: clampColumnWidth(wanted, dragStart.container, dragStart.other) };
};

/** Measures the editor and the middle column when the editor/output divider drag starts. */
const startEditorDrag = () => {
  dragStart = {
    size: editorAreaEl.value.getBoundingClientRect().height,
    container: middleEl.value.getBoundingClientRect().height,
  };
};

/**
 * Resizes the editor (and the output below it) while the divider is dragged.
 * @param {number} delta - Px moved down since the drag started.
 */
const moveEditor = (delta) => {
  if (!dragStart || dragStart.container <= 0) return;
  layout.value = { ...layout.value, editor: clampEditorRatio((dragStart.size + delta) / dragStart.container) };
};

/** Remembers the sizes after a drag. */
const persistLayout = () => {
  dragStart = null;
  saveLayout(browserStorage(), layout.value);
};

/**
 * Double-click on a divider: back to the default size.
 * @param {'left'|'right'|'editor'} part - The size to reset.
 */
const resetLayout = (part) => {
  layout.value = { ...layout.value, [part]: null };
  saveLayout(browserStorage(), layout.value);
};


onMounted(async () => {
  // Create empty db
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
