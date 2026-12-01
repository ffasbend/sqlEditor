// src/utils/debounce.ts

/**
 * Creates a debounced function that delays invoking the provided function until after
 * wait milliseconds have elapsed since the last time the debounced function was invoked.
 *
 * @param fn - The function to debounce.
 * @param wait - The number of milliseconds to delay.
 * @returns The debounced function (same arguments, no return value).
 */
export default function debounce<Args extends unknown[]>(
  fn: (...args: Args) => void,
  wait = 300
): (...args: Args) => void {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  return (...args: Args) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => fn(...args), wait);
  };
}
