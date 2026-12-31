<script>
  /**
   * @restProps {div}
   * @slot {{}} start - Content before the text, such as an avatar or icon.
   * @slot {{}} end - Content after the text, such as a tag or date. Moves below the text when there is no room.
   * @slot {{}} titleChildren - Custom title content.
   * @slot {{}} subtitleChildren - Custom subtitle content.
   */

  /** Specify the title, the first line. */
  export let titleText = "";

  /** Specify the subtitle, the smaller second line. */
  export let subtitleText = "";

  /**
   * Specify an href to make the title a link.
   * @type {string | undefined}
   */
  export let href = undefined;

  /**
   * Specify the look of the title.
   * Use `"heading"` for a semibold title that names a whole tile or card.
   * It doesn't add a heading element.
   * @type {"body" | "heading"}
   */
  export let variant = "body";

  /**
   * Set to `true` to keep the title and the subtitle on one line each.
   * Text that is cut off ends in an ellipsis and shows in full in a
   * native tooltip. By default, text wraps.
   */
  export let truncate = false;

  import Link from "../Link/Link.svelte";
  import { overflowTitle } from "../utils/overflow-title.js";

  /** @type {null | HTMLAnchorElement} */
  let linkRef = null;

  $: hasSubtitle = !!subtitleText || $$slots.subtitleChildren;
</script>

<div
  class:bx--item-label={true}
  class:bx--item-label--two-line={hasSubtitle}
  class:bx--item-label--heading={variant === "heading"}
  class:bx--item-label--truncate={truncate}
  {...$$restProps}
>
  {#if $$slots.start}
    <div class:bx--item-label__start={true}>
      <slot name="start" />
    </div>
  {/if}
  <div class:bx--item-label__main={true}>
    <div class:bx--item-label__text={true}>
      <div
        class:bx--item-label__title={true}
        dir="auto"
        use:overflowTitle={{ lazy: true, measure: linkRef ?? undefined }}
      >
        {#if href}
          <Link bind:ref={linkRef} {href} on:click>
            <slot name="titleChildren">{titleText}</slot>
          </Link>
        {:else}
          <slot name="titleChildren">{titleText}</slot>
        {/if}
      </div>
      {#if hasSubtitle}
        <div
          class:bx--item-label__subtitle={true}
          dir="auto"
          use:overflowTitle={{ lazy: true }}
        >
          <slot name="subtitleChildren">{subtitleText}</slot>
        </div>
      {/if}
    </div>
    {#if $$slots.end}
      <div class:bx--item-label__end={true}>
        <slot name="end" />
      </div>
    {/if}
  </div>
</div>
