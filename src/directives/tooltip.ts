// src/directives/tooltip.ts
// The v-tooltip directive (replaces PrimeVue's Tooltip, option C): a short hint in a
// dark bubble above (v-tooltip.top, default) or below (v-tooltip.bottom) an element.
// - shown on mouse hover and on keyboard focus, hidden on leave, blur and Esc
// - the bubble is added to <body> with role="tooltip" and linked to the element with
//   aria-describedby, so screen readers read it as the element's description; inside an
//   open modal <dialog> (the drawers) it goes into that dialog, because a modal dialog
//   lies above everything else on the page (the browser's top layer)
// - an empty value (null, undefined, '') shows nothing; a changed value updates a shown
//   bubble; the bubble is removed when the element disappears
// Styles: .app-tooltip in style.css.
import type { Directive } from 'vue';

/** Where the bubble sits relative to its element. */
type Placement = 'top' | 'bottom';

/** What the directive keeps per element. */
interface TooltipState {
  text: string | null;
  placement: Placement;
  tip: HTMLElement | null;
  show: () => void;
  hide: () => void;
  onKey: (event: KeyboardEvent) => void;
}

/** Space between element and bubble (the arrow's length), and minimum distance to the window edge, in px. */
const GAP = 5;
const EDGE = 4;

const states = new WeakMap<HTMLElement, TooltipState>();
let nextId = 1;

/**
 * Places the bubble above or below the element, centred, kept inside the window; if
 * there is no room above, it goes below. The arrow keeps pointing at the element.
 * @param el - The element.
 * @param tip - The bubble.
 * @param placement - The wanted side.
 */
const position = (el: HTMLElement, tip: HTMLElement, placement: Placement) => {
  const container = tip.parentElement;
  const inDialog = container instanceof HTMLDialogElement;
  const origin = inDialog ? container.getBoundingClientRect() : { top: -window.scrollY, left: -window.scrollX };
  const target = el.getBoundingClientRect();
  const bubble = tip.getBoundingClientRect();
  const side: Placement = placement === 'top' && target.top - bubble.height - GAP < 0 ? 'bottom' : placement;
  const top = side === 'top' ? target.top - bubble.height - GAP : target.bottom + GAP;
  const centre = target.left + target.width / 2;
  const left = Math.min(Math.max(centre - bubble.width / 2, EDGE), window.innerWidth - bubble.width - EDGE);
  tip.classList.add(`app-tooltip--${side}`);
  tip.style.top = `${top - origin.top}px`;
  tip.style.left = `${left - origin.left}px`;
  tip.style.setProperty('--arrow-left', `${centre - left}px`);
};

/**
 * Creates the state and event handlers of one element.
 * @param el - The element with v-tooltip.
 * @param text - The hint (empty: nothing is shown).
 * @param placement - Above or below.
 * @returns The state.
 */
const createState = (el: HTMLElement, text: string | null, placement: Placement): TooltipState => {
  const state: TooltipState = {
    text,
    placement,
    tip: null,
    show: () => {
      state.hide();
      if (!state.text) return;
      const tip = document.createElement('div');
      tip.id = `app-tooltip-${nextId++}`;
      tip.setAttribute('role', 'tooltip');
      tip.className = 'app-tooltip';
      tip.textContent = state.text;
      (el.closest('dialog[open]') ?? document.body).appendChild(tip);
      position(el, tip, state.placement);
      el.setAttribute('aria-describedby', tip.id);
      state.tip = tip;
      document.addEventListener('keydown', state.onKey);
    },
    hide: () => {
      if (!state.tip) return;
      state.tip.remove();
      state.tip = null;
      el.removeAttribute('aria-describedby');
      document.removeEventListener('keydown', state.onKey);
    },
    onKey: (event) => {
      if (event.key === 'Escape') state.hide();
    },
  };
  return state;
};

/** The directive: `v-tooltip.top="text"` or `v-tooltip.bottom="text"`. */
export const tooltip: Directive<HTMLElement, string | null | undefined> = {
  mounted(el, binding) {
    const state = createState(el, binding.value || null, binding.modifiers.bottom ? 'bottom' : 'top');
    states.set(el, state);
    el.addEventListener('mouseenter', state.show);
    el.addEventListener('focus', state.show);
    el.addEventListener('mouseleave', state.hide);
    el.addEventListener('blur', state.hide);
  },
  updated(el, binding) {
    const state = states.get(el);
    if (!state) return;
    state.text = binding.value || null;
    if (!state.tip) return;
    if (state.text) state.tip.textContent = state.text;
    else state.hide();
  },
  beforeUnmount(el) {
    const state = states.get(el);
    if (!state) return;
    state.hide();
    el.removeEventListener('mouseenter', state.show);
    el.removeEventListener('focus', state.show);
    el.removeEventListener('mouseleave', state.hide);
    el.removeEventListener('blur', state.hide);
    states.delete(el);
  },
};
