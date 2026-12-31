<script>
  /**
   * Internal. The number and the time of an entry of `LogViewer`, a button
   * where the entry can be marked. Not a `<button>`: Firefox doesn't select
   * its text along with the rest of the line. `LogViewer` handles the presses.
   */

  export let pressable = false;

  export let label = "";

  /** @type {number | undefined} */
  export let number = undefined;

  export let time = "";

  export let hasNumber = false;

  export let hasTime = false;

  export let tabbable = false;

  /** @type {boolean | undefined} */
  export let pressed = undefined;

  /** @type {boolean | undefined} */
  export let expanded = undefined;

  /** @type {string | undefined} */
  export let controls = undefined;

  $: button = pressable
    ? {
        role: "button",
        tabindex: tabbable ? 0 : -1,
        "aria-label": label,
        "aria-pressed": pressed,
        "aria-expanded": expanded,
        "aria-controls": controls,
      }
    : {};
</script>

<!-- The spaces are text, so copied lines have them. -->
<span class:bx--log-viewer__entry={pressable} {...button}
  >{#if hasNumber}<span class:bx--log-viewer__number={true}
      >{`${number ?? ""}${hasTime ? " " : ""}`}</span
    >{/if}{#if hasTime}<span class:bx--log-viewer__time={true}>{time}</span
    >{/if}</span
>{" "}
