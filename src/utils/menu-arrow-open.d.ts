/**
 * Let ArrowDown and ArrowUp on a closed menu's trigger open it on its first or
 * last item, as the APG menu button pattern allows. Call it while the
 * component initializes, and `listen` with the trigger whenever it may change.
 * `tryOpen` opens the menu and returns whether it did; the key's default is
 * prevented only then.
 */
export function createMenuArrowOpen(tryOpen: () => boolean): {
  listen: (trigger: HTMLElement | null) => void;
};
