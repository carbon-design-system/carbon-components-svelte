<script>
  /**
   * @template {import("../utils/icon-component.js").IconComponent} [Icon=any]
   * @restProps {button}
   * @event {{ selected: boolean }} "change"
   */

  /**
   * Set to `true` to select the tag. In a `SelectableTagGroup`, the group's
   * `selected` decides.
   * @bindable writable
   */
  export let selected = false;

  /**
   * Specify the type of tag.
   * @type {"red" | "magenta" | "purple" | "blue" | "cyan" | "teal" | "green" | "gray" | "cool-gray" | "warm-gray" | "high-contrast" | "outline" | undefined}
   */
  export let type = undefined;

  /**
   * Specify the size of the tag. Defaults to `"default"`, or to the `size`
   * of a parent `SelectableTagGroup` or `TagSet`.
   * Also accepts Carbon v11's `"md"` (`"default"`).
   * @type {"xs" | "sm" | "default" | "lg" | "md" | undefined}
   */
  export let size = undefined;

  /** Set to `true` to disable the tag */
  export let disabled = false;

  /**
   * Specify the icon to render.
   * @type {Icon | undefined}
   */
  export let icon = /** @type {Icon | undefined} */ (undefined);

  /**
   * Specify a value that identifies the tag inside a `SelectableTagGroup` or
   * a `TagSet`. The group has it in `selected`, and the set returns it as
   * `tag.value` in its `close:tag` event. Defaults to the `id` in a group.
   * @type {string | number | undefined}
   */
  export let value = undefined;

  /** Set an id for the tag */
  export let id = useId("selectable-tag");

  import { createEventDispatcher, getContext, onMount } from "svelte";
  import { get, readable } from "svelte/store";
  import AnchoredTooltip from "../Portal/AnchoredTooltip.svelte";
  import { joinTagSet } from "../TagSet/join-tag-set.js";
  import { fieldsetDisabled } from "../utils/fieldset-disabled.js";
  import { useId } from "../utils/id-scope.js";
  import { noop } from "../utils/noop.js";
  import { normalizeTagSize } from "../utils/size-aliases.js";
  import { isTruncated, observeTruncation } from "../utils/truncation.js";

  // A disabled `<fieldset>` around the component disables it too.
  let inDisabledFieldset = false;
  $: effectiveDisabled = disabled || inDisabledFieldset || $choiceDisabled;

  const dispatch = createEventDispatcher();

  // The parent `SelectableTagGroup`, which owns the selection.
  const choice = getContext("carbon:SelectableTagGroup");
  const choiceValues = choice?.selectedValues ?? readable(new Set());
  const choiceDisabled = choice?.disabled ?? readable(false);
  const choiceSize = choice?.size ?? readable(undefined);
  const choiceTabStop = choice?.tabStop ?? readable(null);
  const isInitialTabStop = choice?.claimInitialTabStop(
    value ?? id,
    disabled || get(choiceDisabled),
  );
  $: if (choice) {
    const isChosen = $choiceValues.has(value ?? id);
    if (selected !== isChosen) selected = isChosen;
  }
  $: isTabStop =
    $choiceTabStop === null ? isInitialTabStop : $choiceTabStop === buttonRef;

  /** @type {null | HTMLButtonElement} */
  let buttonRef = null;
  /** @type {null | HTMLSpanElement} */
  let labelRef = null;
  let truncated = false;
  let truncationLabel = "";
  let stopObservingLabel = noop;

  // Inside a `TagSet`, register like `Tag` does.
  const group = joinTagSet(() => ({
    node: /** @type {HTMLElement} */ (buttonRef),
    label: buttonRef?.textContent?.trim() ?? "",
    value,
    type,
    size: resolvedSize,
    disabled: effectiveDisabled,
    filter: false,
  }));
  const {
    size: groupSize,
    overflow: groupOverflow,
    tabindex: rovingTabindex,
  } = group;

  $: resolvedSize =
    normalizeTagSize(size) ?? $choiceSize ?? $groupSize ?? "default";
  $: group.update({
    value,
    type,
    size: resolvedSize,
    disabled: effectiveDisabled,
  });
  $: hasIcon = Boolean(icon || $$slots.icon);

  // A truncated label shows its full text in a tooltip on the tag. A
  // disabled tag gets no hover or focus, so it falls back to `title`.
  $: {
    stopObservingLabel();
    stopObservingLabel = labelRef
      ? observeTruncation(labelRef, measureLabel)
      : noop;
  }

  function measureLabel() {
    if (!labelRef) return;
    truncated = isTruncated(labelRef);
    truncationLabel = truncated ? (labelRef.textContent?.trim() ?? "") : "";
    group.syncLabel();
  }

  let isMounted = false;
  $: if (isMounted) choice?.updateTabStop(effectiveDisabled);

  onMount(() => {
    isMounted = true;
    return () => {
      stopObservingLabel();
      choice?.updateTabStop();
    };
  });

  function toggle() {
    if (effectiveDisabled) return;
    if (choice) {
      const isChosen = choice.toggle(value ?? id);
      if (isChosen !== null) dispatch("change", { selected: isChosen });
      return;
    }
    selected = !selected;
    dispatch("change", { selected });
  }
</script>

<button
  use:fieldsetDisabled={(value) => (inDisabledFieldset = value)}
  bind:this={buttonRef}
  type="button"
  aria-pressed={selected ? "true" : "false"}
  data-overflow={$groupOverflow ? "true" : undefined}
  {id}
  disabled={effectiveDisabled}
  aria-disabled={effectiveDisabled ? "true" : "false"}
  tabindex={effectiveDisabled || (choice && !isTabStop)
    ? -1
    : choice
      ? 0
      : $rovingTabindex}
  title={effectiveDisabled && truncated ? truncationLabel : undefined}
  class:bx--tag={true}
  class:bx--tag--selectable={true}
  class:bx--tag--selectable-selected={selected}
  class:bx--tag--disabled={effectiveDisabled}
  class:bx--tag--with-icon={hasIcon}
  class:bx--tag--xs={resolvedSize === "xs"}
  class:bx--tag--sm={resolvedSize === "sm"}
  class:bx--tag--lg={resolvedSize === "lg"}
  class:bx--tag--red={type === "red"}
  class:bx--tag--magenta={type === "magenta"}
  class:bx--tag--purple={type === "purple"}
  class:bx--tag--blue={type === "blue"}
  class:bx--tag--cyan={type === "cyan"}
  class:bx--tag--teal={type === "teal"}
  class:bx--tag--green={type === "green"}
  class:bx--tag--gray={type === "gray"}
  class:bx--tag--cool-gray={type === "cool-gray"}
  class:bx--tag--warm-gray={type === "warm-gray"}
  class:bx--tag--high-contrast={type === "high-contrast"}
  class:bx--tag--outline={type === "outline"}
  {...$$restProps}
  on:click
  on:click={toggle}
  on:mouseover
  on:mouseenter
  on:mouseleave
  on:keydown
>
  {#if $$slots.icon || icon}
    <div class:bx--tag__custom-icon={true}>
      <slot name="icon"><svelte:component this={icon} /></slot>
    </div>
  {/if}
  <span bind:this={labelRef} class:bx--tag__label={true}> <slot /> </span>
</button>
<AnchoredTooltip
  passEscapeWhenFocused
  anchor={buttonRef}
  text={truncationLabel}
  enabled={truncated && !effectiveDisabled}
/>
