<!-- src/components/HelpDrawer.vue -->
<template>
  <AppDrawer v-model:visible="visible" :header="`Online SQL Editor Help (v${appVersion})`" position="top" class="help-section">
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
        <strong>Exams…</strong>, the last entry of the database select box, lists old exam
        databases, newest first. Type a year or a topic to search, then click an exam (or press
        Enter for the first one listed); the select box then shows <em>Exam: &lt;name&gt;</em>.
        <strong>Cancel</strong> or <kbd>Esc</kbd> keeps the current database.
      </li>
      <li>
        A single <strong>SELECT</strong> query (except parameterized queries) is executed
        automatically with live updates, including error messages.
      </li>
      <li>
        All other queries (e.g. <strong>INSERT</strong>, <strong>UPDATE</strong>, <strong>DELETE</strong>, ...)
        parameterized queries and several queries separated by <code>;</code> must be
        executed using the <strong>RUN SQL</strong> button. Their syntax errors (e.g. a typo
        such as <code>DELET</code> or a misplaced <code>;</code>) are still shown at once,
        without running the query.
        After an error, <strong>RUN SQL</strong> stays active, so e.g. a parameter query
        can be run again with other values.
      </li>
      <li>
        Decimal numbers in queries use a dot (<code>.</code>) as decimal separator;
        parameter values may also use a comma (<code>12,5</code>).
      </li>
      <li>
        To manually enable or disable live updates, click the status indicator (🟢), or reach it
        with <kbd>Tab</kbd> and press <kbd>Enter</kbd>. On a phone it
        shows just <strong>Live</strong> or <strong>Live off</strong>: 🔴 means off for this query
        (it needs <strong>RUN SQL</strong>), ⚪ means switched off by you.
      </li>  
      <li>
        To make all text larger or smaller (also in the SQL editor), open the settings (⚙) and
        choose a <strong>Font size</strong>: Small, Normal, Large or Extra large. It is remembered
        after a reload. To zoom only the SQL editor, hold <kbd>Ctrl</kbd> (Mac: <kbd>Cmd</kbd>) and turn
        the mouse wheel over it (or pinch on a trackpad); a reload or a new font size undoes it.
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
        MS Access parameter queries (<code>[...]</code>) are supported: <strong>RUN SQL</strong>
        opens a dialog with one field per parameter (each name once). Enter moves to the
        next field and runs the query from the last one; Cancel or Esc stops the query.
        Numbers, dates (<code>1/5/2024</code>) and text are recognised automatically; an
        invalid date is shown under its field. Running the same query again fills in the
        last values (until the page is reloaded).<br />
        A parameter name must not be a table or column name: <code>Prix &gt; [Prix]</code>
        compares the column with itself (a note above the editor points this out);
        <code>Prix &gt; [Prix minimum]</code> asks for a value.
      </li>
      <li>
        Accepts YES/NO as boolean values.
      </li>
      <li>
        Foreign keys are enforced (referential integrity, as in MS Access): a value must
        refer to an existing record of the related table, and a record that another table
        still refers to cannot be deleted or have its key changed.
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
  </AppDrawer>
</template>

<script setup lang="ts">
// Help drawer (opened with the ? button): usage notes, MS Access support, small screen
// layout, link to the repository and the app version.
import AppDrawer from './AppDrawer.vue';

/** Whether the drawer is open (v-model:visible). */
const visible = defineModel<boolean>('visible', { default: false });

/** App version, injected at build time from package.json (see vite.config.js). */
const appVersion = __APP_VERSION__;
</script>
