<script>
  /**
   * @restProps {div | span | button}
   * @slot {{ describedby: string | undefined }} - The value that is proposed: a field, text, or nothing when what stands there would go. Give `describedby` to a field as its `aria-describedby`.
   */

  /**
   * Specify where the proposal stands. Only `"proposed"` draws the box. The
   * page changes it, and puts the value back when it is dismissed.
   * @type {"proposed" | "accepted" | "dismissed"}
   */
  export let status = "proposed";

  /**
   * Specify the value of today.
   * @type {string | number | undefined}
   */
  export let from = undefined;

  /**
   * Specify where the value of today is. Use `"none"` if the page shows it
   * elsewhere, such as in a margin. Screen readers get it either way.
   * Defaults to `"below"`, and to `"none"` with `inline`.
   * @type {"below" | "end" | "none" | undefined}
   */
  export let fromPosition = undefined;

  /** Set to `true` to tint the box, such as all that share one reason. */
  export let selected = false;

  /** Set to `true` to mark a proposal that isn't like the others. */
  export let warn = false;

  /** Specify what is different about it. */
  export let warnText = "";

  /** Set to `true` for words in a sentence. */
  export let inline = false;

  /**
   * Set to `true` to make the box a toggle button, for a value that has no
   * control of its own.
   */
  export let pressable = false;

  /**
   * Override what screen readers read after the value. `removed` is `true`
   * without content in the slot.
   * @type {(from: string | number | undefined, removed: boolean) => string}
   */
  export let descriptionText = (from, removed) => {
    const text = removed ? "Proposed to remove" : "Proposed";
    return from === undefined || from === "" ? text : `${text}, today ${from}`;
  };

  /** Set an id for the box */
  export let id = useId("proposed-change");

  import BuiltinWarningAltFilled from "../icons/WarningAltFilled.svelte";
  import { getIconContext } from "../utils/icon-context.js";
  import { createIdScope, useId } from "../utils/id-scope.js";

  const { WarningAltFilled = BuiltinWarningAltFilled } = getIconContext();

  createIdScope(id);

  $: proposed = status === "proposed";
  $: isButton = pressable && proposed;
  $: buttonAttributes = isButton
    ? { type: "button", "aria-pressed": selected }
    : {};
  $: tag = isButton ? "button" : inline ? "span" : "div";
  $: innerTag = isButton || inline ? "span" : "div";
  $: removed = !$$slots.default;
  $: position = fromPosition ?? (inline ? "none" : "below");
  $: hasFrom = from !== undefined && from !== "" && position !== "none";
  $: description = [descriptionText(from, removed), warn ? warnText : undefined]
    .filter(Boolean)
    .join(". ");
  $: rootClass = [
    "bx--proposed-change",
    inline && "bx--proposed-change--inline",
    proposed && "bx--proposed-change--proposed",
    isButton && "bx--proposed-change--pressable",
    proposed && selected && "bx--proposed-change--selected",
    proposed && removed && "bx--proposed-change--removed",
    proposed && hasFrom && position === "end" && "bx--proposed-change--end",
    $$restProps.class,
  ]
    .filter(Boolean)
    .join(" ");
</script>

<svelte:element
  this={tag}
  {...$$restProps}
  {id}
  {...buttonAttributes}
  class={rootClass}
  on:click
  on:mouseover
  on:mouseenter
  on:mouseleave
  on:focus
  on:blur
>
  {#if !removed}<svelte:element
      this={innerTag}
      class="bx--proposed-change__value"
      ><slot
        describedby={proposed ? `description-${id}` : undefined}
      /></svelte:element
    >{/if}{#if proposed}{#if hasFrom}<span
        class:bx--proposed-change__from={true}
        aria-hidden="true"><bdi>{from}</bdi></span
      >{/if}{#if warn}<span
        class:bx--proposed-change__warning={true}
        title={warnText || undefined}
        aria-hidden="true"><WarningAltFilled /></span
      >{/if}<span id="description-{id}" class:bx--visually-hidden={true}
      >{" "}{description}</span
    >{/if}
</svelte:element>
