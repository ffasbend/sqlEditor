// src/utils/exams.ts
// The old exam databases offered under "Exams…" in the database select box: every .sql
// file in src/databases/exams/ (no list to keep up to date; adding a file adds the exam).
// - names: read at build time from each file's first line `-- Exam: …` (the
//   `?exam-title` import of vite.config.js), so the list needs no download
// - SQL: each exam is its own file in the build, downloaded only when it is chosen
// - order: newest first, from the date in the file name (see examFiles.ts)
// The files are public on purpose: only old exams go there.
// The tests load every exam with foreign keys enforced (exams.test.ts).
import { sortExams, type ExamEntry } from './examFiles';

/** Each exam's name, by file path (built into the app: small). */
const titles = import.meta.glob<string>('../databases/exams/*.sql', {
  query: '?exam-title',
  import: 'default',
  eager: true,
});

/** Each exam's SQL script, by file path (loaded when chosen). */
const scripts = import.meta.glob<string>('../databases/exams/*.sql', {
  query: '?raw',
  import: 'default',
});

/** The exams, newest first. */
const exams: ExamEntry[] = sortExams(
  Object.entries(scripts).map(([path, load]) => ({
    file: path.slice(path.lastIndexOf('/') + 1),
    name: titles[path],
    load,
  })),
);

export default exams;
