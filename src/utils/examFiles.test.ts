// src/utils/examFiles.test.ts
// The rules for exam files: the name shown, the naming rule (date in the file name),
// the order of the list and the search of the exam dialog.
import { describe, it, expect } from 'vitest'
import { examTitle, examDateKey, sortExams, filterExams } from './examFiles'

describe('examTitle', () => {
  it('takes the name from a first line "-- Exam: …"', () => {
    expect(examTitle('2025-sept-hotel.sql', '-- Exam: 2025 GCG INFOR sept (hotel)\nCREATE TABLE x (a);'))
      .toBe('2025 GCG INFOR sept (hotel)')
  })

  it('accepts any case, spaces, Windows line ends and a byte order mark', () => {
    expect(examTitle('a.sql', '\uFEFF--exam :  Hôtel  \r\nSELECT 1;')).toBe('Hôtel')
    expect(examTitle('a.sql', '-- EXAM: Drones\n')).toBe('Drones')
  })

  it('falls back to the file name without .sql', () => {
    expect(examTitle('2025-09-hotel.sql', 'CREATE TABLE x (a);')).toBe('2025-09-hotel')
    // only the first line counts, and an empty name is no name
    expect(examTitle('2025-09-hotel.sql', '-- other\n-- Exam: Late')).toBe('2025-09-hotel')
    expect(examTitle('2025-09-hotel.sql', '-- Exam:   ')).toBe('2025-09-hotel')
  })
})

describe('examDateKey', () => {
  it('reads a month number or a month name (English or French)', () => {
    expect(examDateKey('2025-09-hotel.sql')).toBe(202509)
    expect(examDateKey('2025-sept-hotel.sql')).toBe(202509)
    expect(examDateKey('2026-juin-gestion-drones.sql')).toBe(202606)
    expect(examDateKey('2026-feb-x2.sql')).toBe(202602)
  })

  it('rejects names that break the naming rule', () => {
    for (const name of [
      'hotel_custom.sql', // no date
      '2025-13-hotel.sql', // no month 13
      '2025-00-hotel.sql',
      '2025-septembr-hotel.sql', // unknown month name
      '2025-09-Hotel.sql', // upper case
      '2025-09-hotel_custom.sql', // underscore
      '2025-09-.sql', // no description
      '2025-9-hotel.sql', // one-digit month
      '2025-09-hotel.SQL',
    ]) {
      expect(examDateKey(name), name).toBeNull()
    }
  })
})

describe('sortExams', () => {
  it('puts the newest first, months in calendar order, invalid names last', () => {
    const files = ['2026-feb-b.sql', 'other.sql', '2025-sept-a.sql', '2026-jan-c.sql', '2026-01-a.sql', '2025-12-z.sql']
    expect(sortExams(files.map((file) => ({ file }))).map((e) => e.file)).toEqual([
      '2026-feb-b.sql', '2026-01-a.sql', '2026-jan-c.sql', '2025-12-z.sql', '2025-sept-a.sql', 'other.sql',
    ])
  })
})

describe('filterExams', () => {
  const exams = [
    { file: '2025-sept-hotel.sql', name: '2025 GCG INFOR sept (hotel)' },
    { file: '2026-01-drones.sql', name: 'Gestion des réservations de drones' },
  ]

  it('keeps every exam for an empty search', () => {
    expect(filterExams(exams, '  ')).toEqual(exams)
  })

  it('needs every word in the name or file name, any case, without accents', () => {
    expect(filterExams(exams, 'HOTEL 2025')).toEqual([exams[0]])
    expect(filterExams(exams, 'reservation')).toEqual([exams[1]])
    expect(filterExams(exams, '2026-01')).toEqual([exams[1]])
    expect(filterExams(exams, 'hotel drones')).toEqual([])
  })
})
