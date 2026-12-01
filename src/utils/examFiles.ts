// src/utils/examFiles.ts
// Rules for the old exam databases in src/databases/exams/ ("Exams…" in the database
// select box): the name shown for a file, the file naming rule, the order of the list
// and the search in the exam overlay. Pure functions without Vite or browser code, so
// vite.config.js (which reads the names at build time) and the tests can use them too.

/** One exam in the "Exams…" overlay. */
export type ExamEntry = {
  /** File name, e.g. `2025-sept-hotel.sql`. */
  file: string;
  /** Name shown in the list and in the select box (after "Exam: "). */
  name: string;
  /** Downloads the exam's SQL script (each exam is its own file in the build). */
  load: () => Promise<string>;
};

/**
 * Month names allowed in exam file names instead of the month number (English and
 * French, as written by teachers: `sept`, `juin`, `fevr` …), mapped to the month.
 * A month name is needed for sorting: alphabetical order would put feb before jan.
 */
const MONTH_NAMES: Record<string, number> = {
  jan: 1, janv: 1, january: 1, janvier: 1,
  feb: 2, fev: 2, fevr: 2, february: 2, fevrier: 2,
  mar: 3, mars: 3, march: 3,
  apr: 4, avr: 4, april: 4, avril: 4,
  may: 5, mai: 5,
  jun: 6, june: 6, juin: 6,
  jul: 7, july: 7, juil: 7, juillet: 7,
  aug: 8, aou: 8, aout: 8, august: 8,
  sep: 9, sept: 9, september: 9, septembre: 9,
  oct: 10, october: 10, octobre: 10,
  nov: 11, november: 11, novembre: 11,
  dec: 12, december: 12, decembre: 12,
};

/**
 * The naming rule: `YYYY-MM-description.sql` or `YYYY-<month>-description.sql`, all in
 * lower case, the description made of letters, digits and hyphens
 * (e.g. `2025-09-hotel.sql`, `2025-sept-hotel.sql`).
 * Groups: 1 = year, 2 = month (two digits or a name), 3 = description.
 */
const EXAM_FILE = /^(\d{4})-(\d{2}|[a-z]+)-([a-z0-9]+(?:-[a-z0-9]+)*)\.sql$/;

/**
 * The first line that names an exam: `-- Exam: <name>` (any case, spaces optional).
 * An optional byte order mark (some Windows editors write one) is allowed before it.
 */
const EXAM_TITLE_LINE = /^\uFEFF?--\s*exam\s*:\s*(.*?)\s*$/i;

/**
 * The name shown for an exam: the text after `-- Exam:` on the file's first line, else
 * the file name without `.sql`.
 * @param fileName - The file name, e.g. `2025-sept-hotel.sql`.
 * @param sql - The file's text.
 * @returns The exam's name (never empty).
 */
export const examTitle = (fileName: string, sql: string): string => {
  const firstLine = sql.split(/\r?\n/, 1)[0] ?? '';
  const title = EXAM_TITLE_LINE.exec(firstLine)?.[1];
  return title || fileName.replace(/\.sql$/i, '');
};

/**
 * The date of an exam file from its name, as a number that sorts by date
 * (year × 100 + month).
 * @param fileName - The file name.
 * @returns E.g. 202509 for `2025-sept-hotel.sql`, or null if the name does not follow
 *   the naming rule (wrong pattern, unknown month name or month outside 01–12).
 */
export const examDateKey = (fileName: string): number | null => {
  const match = EXAM_FILE.exec(fileName);
  if (!match) return null;
  const [, year, monthText] = match;
  const month = /^\d+$/.test(monthText) ? Number(monthText) : MONTH_NAMES[monthText];
  if (!month || month < 1 || month > 12) return null;
  return Number(year) * 100 + month;
};

/**
 * Sorts exams newest first (by the date in the file name); exams of the same month, and
 * files that do not follow the naming rule (at the end), by file name.
 * @param exams - The exams, in any order (not changed).
 * @returns A new, sorted array.
 */
export const sortExams = <T extends Pick<ExamEntry, 'file'>>(exams: readonly T[]): T[] =>
  [...exams].sort((a, b) => {
    const byDate = (examDateKey(b.file) ?? -1) - (examDateKey(a.file) ?? -1);
    return byDate || a.file.localeCompare(b.file);
  });

/**
 * Text in lower case without accents, so a search for "reservation" finds
 * "Réservation" and "SEPT" finds "sept".
 * @param text - Any text.
 * @returns The simplified text.
 */
const simplify = (text: string): string =>
  text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/**
 * The exams matching a search: every word of the search must appear in the exam's name
 * or file name (any case, accents ignored). An empty search keeps all exams.
 * @param exams - The exams (not changed).
 * @param search - What the user typed.
 * @returns The matching exams, in the same order.
 */
export const filterExams = <T extends Pick<ExamEntry, 'file' | 'name'>>(
  exams: readonly T[],
  search: string,
): T[] => {
  const words = simplify(search).split(/\s+/).filter(Boolean);
  return exams.filter((exam) => {
    const text = simplify(`${exam.name} ${exam.file}`);
    return words.every((word) => text.includes(word));
  });
};
