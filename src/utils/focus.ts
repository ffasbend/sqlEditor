// src/utils/focus.ts
// Focus helpers for third-party components.

/** The part of an element this helper uses (a real HTMLElement, or a test fake). */
type FocusableElement = Pick<Element, 'closest'> & { blur?: () => void };

/**
 * Takes the focus off the focused element if it is inside an area (it is then on the
 * page body until something else is focused).
 *
 * Used when the database select box closes its menu: vue3-select-component hides the
 * menu (`aria-hidden`) before it moves the focus back to the select box, and Chrome
 * reports focus inside a hidden element ("Blocked aria-hidden on an element because its
 * descendant retained focus"). The component's menu-closed event comes before the page
 * update that hides the menu, so releasing the focus there avoids it; the component
 * still focuses the select box afterwards.
 *
 * @param selector - CSS selector of the area, e.g. '[data-select-popover]'.
 * @param doc - Where to find the focused element (default: the page's document).
 * @returns True if the focus was taken off an element.
 */
export const releaseFocusInside = (
  selector: string,
  doc: { activeElement: FocusableElement | null } = document,
): boolean => {
  const active = doc.activeElement;
  if (!active?.closest(selector) || typeof active.blur !== 'function') return false;
  active.blur();
  return true;
};
