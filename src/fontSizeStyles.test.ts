// src/fontSizeStyles.test.ts
// The font size setting (src/utils/fontSize.ts) scales the root font size, so every text
// size in style.css must be in rem; text fields must stay at least 16 px (iOS Safari
// zooms in on smaller ones). Node environment: happy-dom's URL cannot read files.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

describe('stylesheet', () => {
  const styles = readFileSync(fileURLToPath(new URL('./style.css', import.meta.url)), 'utf-8')
    .replace(/\/\*[\s\S]*?\*\//g, '') // without comments

  it('sizes all text in rem, so the font size setting scales it', () => {
    const pxSizes = styles.match(/font-size:\s*\d+(\.\d+)?px/g) ?? []
    expect(pxSizes).toEqual([])
  })

  it('scales the root font size with --font-scale', () => {
    expect(styles).toMatch(/html\s*\{\s*font-size:\s*calc\(100% \* var\(--font-scale, 1\)\);/)
  })

  it('never makes the text fields smaller than 16 px (iOS Safari would zoom in)', () => {
    // the two input fields of the dialogs (not the select box's --vs-font-size, checked below)
    expect(styles.match(/(?<!-)font-size:\s*max\(16px, 1rem\)/g)).toHaveLength(2)
    expect(styles).toContain('--vs-font-size: max(16px, 1rem)')
  })
})
