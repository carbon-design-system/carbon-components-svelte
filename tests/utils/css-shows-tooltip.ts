/**
 * `true` when the stylesheet shows `trigger`'s inline tooltip while the
 * trigger is hovered or focused. jsdom applies no CSS, and a component that
 * tracks the tooltip as closed still shows it there without the hidden class.
 */
export function cssShowsTooltip(trigger: Element) {
  return trigger.matches(
    ".bx--tooltip__trigger:not(.bx--tooltip--hidden, .bx--tooltip--portal-active)",
  );
}
