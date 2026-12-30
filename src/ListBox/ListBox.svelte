<script>
  /**
   * Set the size of the list box.
   * Also accepts Carbon v11's `"md"` (the 40px default). `"lg"` and `"xl"`
   * are both 48px.
   * @type {"xs" | "sm" | "md" | "lg" | "xl" | undefined}
   */
  export let size = undefined;

  /**
   * Set the type of the list box.
   * @type {"default" | "inline"}
   */
  export let type = "default";

  /** Set to `true` to open the list box */
  export let open = false;

  /** Set to `true` to disable the list box */
  export let disabled = false;

  /** Set to `true` to indicate an invalid state */
  export let invalid = false;

  /** Specify the invalid state text */
  export let invalidText = "";

  /**
   * Specify an id for the invalid state text
   * @type {string | undefined}
   */
  export let invalidId = undefined;

  /** Set to `true` to indicate a warning state */
  export let warn = false;

  /** Specify the warning state text */
  export let warnText = "";

  /**
   * Specify an id for the warning state text
   * @type {string | undefined}
   */
  export let warnId = undefined;

  import { isImeComposition } from "../utils/ime-composition.js";

  // Read in the capture phase, before the field's own handler closes the menu.
  let escapeClosesMenu = false;
</script>

<div
  tabindex="-1"
  data-invalid={invalid || undefined}
  class:bx--list-box={true}
  class:bx--list-box--xs={size === "xs"}
  class:bx--list-box--sm={size === "sm"}
  class:bx--list-box--lg={size === "lg"}
  class:bx--list-box--xl={size === "xl"}
  class:bx--list-box--inline={type === "inline"}
  class:bx--list-box--disabled={disabled}
  class:bx--list-box--expanded={open}
  class:bx--list-box--warning={!invalid && warn}
  {...$$restProps}
  on:keydown
  on:keydown|capture={(event) => {
    // Escape that cancels an IME composition does not close the menu.
    escapeClosesMenu =
      event.key === "Escape" && open && !isImeComposition(event);
  }}
  on:keydown={(event) => {
    // An Escape that closes the menu stops here so an ancestor (Modal) stays
    // open, and prevents the default so a native modal `<dialog>` does too,
    // since closing is Escape's default action there. A closed list box has
    // nothing to dismiss, so Escape bubbles on.
    if (event.key === "Escape" && escapeClosesMenu) {
      event.stopPropagation();
      event.preventDefault();
    }
  }}
  on:click={(event) => {
    // A link or a checkbox in the menu's footer does what it does elsewhere.
    const inFooter = /** @type {Element} */ (event.target).closest(
      ".bx--list-box__menu-footer",
    );
    if (!inFooter) event.preventDefault();
  }}
  on:click
>
  <slot />
</div>
{#if invalid && invalidText}
  <div id={invalidId} class:bx--form-requirement={true} role="alert">
    {invalidText}
  </div>
{/if}
{#if !invalid && warn && warnText}
  <div id={warnId} class:bx--form-requirement={true}>{warnText}</div>
{/if}
