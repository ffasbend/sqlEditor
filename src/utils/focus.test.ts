// src/utils/focus.test.ts
// Unit tests for releaseFocusInside (fake elements: the tests run in Node, no DOM).
import { describe, it, expect, vi } from 'vitest'
import { releaseFocusInside } from './focus'

/**
 * A fake focused element.
 * @param inside - Whether it is inside the area (closest() finds an ancestor).
 * @returns The element and its blur spy.
 */
const fakeElement = (inside: boolean) => {
  const blur = vi.fn()
  return { element: { closest: vi.fn(() => (inside ? {} : null)), blur }, blur }
}

describe('releaseFocusInside', () => {
  // The select box's menu is hidden (aria-hidden) while its list still has the focus,
  // which Chrome reports as "Blocked aria-hidden on an element because its descendant
  // retained focus". Taking the focus off first avoids that.
  it('takes the focus off an element inside the area', () => {
    const { element, blur } = fakeElement(true)
    expect(releaseFocusInside('[data-select-popover]', { activeElement: element })).toBe(true)
    expect(element.closest).toHaveBeenCalledWith('[data-select-popover]')
    expect(blur).toHaveBeenCalledOnce()
  })

  it('leaves the focus alone outside the area', () => {
    const { element, blur } = fakeElement(false)
    expect(releaseFocusInside('[data-select-popover]', { activeElement: element })).toBe(false)
    expect(blur).not.toHaveBeenCalled()
  })

  it('does nothing when nothing has the focus', () => {
    expect(releaseFocusInside('[data-select-popover]', { activeElement: null })).toBe(false)
  })
})
