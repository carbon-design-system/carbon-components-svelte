<script>
  /**
   * Internal. The line at the bottom of a list box menu: how many items are
   * selected, and a button that clears them. A listbox exposes only options
   * and groups, so it is hidden from assistive tech, which reads the count
   * from the field's description.
   * @event {MouseEvent} clear
   * @event {MouseEvent} done
   */

  export let text = "";

  /** Text of the button. Without it, there is no button. */
  export let clearText = "";

  /** Text of the button that closes the menu. Without it, there is none. */
  export let doneText = "";

  import { createEventDispatcher } from "svelte";

  const dispatch = createEventDispatcher();
</script>

<div
  role="presentation"
  aria-hidden="true"
  class:bx--list-box__menu-summary={true}
  on:mousedown={(event) => {
    // Keep focus on the field, as options do.
    event.preventDefault();
  }}
>
  <span>{text}</span>
  {#if clearText}
    <button
      type="button"
      tabindex="-1"
      class:bx--list-box__menu-summary-clear={true}
      on:click|stopPropagation={(event) => dispatch("clear", event)}
    >
      {clearText}
    </button>
  {/if}
  {#if doneText}
    <button
      type="button"
      tabindex="-1"
      class:bx--list-box__menu-summary-done={true}
      on:click|stopPropagation={(event) => dispatch("done", event)}
    >
      {doneText}
    </button>
  {/if}
</div>
