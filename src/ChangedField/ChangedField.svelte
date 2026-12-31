<script>
  /**
   * @event {null} undo - Dispatched by the undo button. Put the saved value back; focus then goes to the field.
   * @restProps {div}
   * @slot {{}} - One field.
   */

  /** Set to `true` while the value differs from the saved one */
  export let changed = false;

  /**
   * Specify the saved value as people read it, such as "90 days". An empty
   * text reads "Was empty". Without one, as for a password, the field only
   * says "Changed".
   * @type {string | undefined}
   */
  export let savedText = undefined;

  /** Specify the label of the field, for the name of the undo button */
  export let labelText = "";

  /** Set to `true` while the field shows an error, which takes the place of the saved value */
  export let invalid = false;

  /** Set to `true` for a field the user can't change, to leave out the undo button */
  export let readonly = false;

  /**
   * Return the text under a changed field.
   * @type {(saved: string) => string}
   */
  export let wasText = (saved) => `Was ${saved}`;

  /** Specify what to call an empty saved value */
  export let emptyText = "empty";

  /** Specify the text under a changed field without a `savedText` */
  export let changedText = "Changed";

  /** Specify the text of the undo button */
  export let undoText = "Undo";

  /**
   * Return the name of the undo button for screen readers. It has to include
   * `undoText`.
   * @type {(label: string) => string}
   */
  export let undoDescription = (label) => `${undoText} ${label}`;

  import { createEventDispatcher, tick } from "svelte";
  import { resolveControl } from "../ErrorSummary/focus-field.js";
  import { focusClosed, opensKeyboard } from "../utils/focus.js";
  import { overflowTitle } from "../utils/overflow-title.js";

  const dispatch = createEventDispatcher();

  /** @type {null | HTMLDivElement} */
  let ref = null;
  let touched = false;
  let focusable = false;

  $: text =
    savedText === undefined ? changedText : wasText(savedText || emptyText);

  /** @param {MouseEvent} event */
  async function undo({ detail }) {
    const byTouch = touched && detail > 0;
    dispatch("undo");
    await tick();
    const control = ref && resolveControl(ref);
    if (!control) return;
    if (byTouch && opensKeyboard(control)) {
      focusable = true;
      await tick();
      ref?.focus({ preventScroll: true });
    } else {
      focusClosed(control);
    }
  }
</script>

<!-- svelte-ignore a11y-no-noninteractive-tabindex -->
<div
  tabindex={focusable ? -1 : undefined}
  {...$$restProps}
  bind:this={ref}
  class={[
    "bx--changed-field",
    changed && "bx--changed-field--changed",
    $$restProps.class,
  ]
    .filter(Boolean)
    .join(" ")}
  on:blur={() => (focusable = false)}
>
  <slot />
  {#if changed && !invalid}
    <!-- Not a `div`: a lone `Checkbox` before it stays the last of its type. -->
    <p class:bx--changed-field__saved={true}>
      <span dir="auto" use:overflowTitle={{ lazy: true }}>{text}</span>
      {#if !readonly}
        <button
          type="button"
          aria-label={labelText ? undoDescription(labelText) : undefined}
          class:bx--changed-field__undo={true}
          on:pointerdown={({ pointerType }) =>
            (touched = pointerType === "touch")}
          on:click={undo}>{undoText}</button
        >
      {/if}
    </p>
  {/if}
</div>
