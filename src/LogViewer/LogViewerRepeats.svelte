<script>
  /**
   * Internal. How many equal entries a row of `LogViewer` stands for, a button
   * that shows each of them. `LogViewer` handles the presses.
   */

  export let count = "";

  export let open = false;

  export let label = "";

  export let tabbable = false;
</script>

<button
  type="button"
  class:bx--log-viewer__repeats={true}
  data-count={`×${count}`}
  tabindex={tabbable ? 0 : -1}
  aria-expanded={open}
  aria-label={label}
  title={label}
></button>
