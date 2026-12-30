<script>
  /**
   * @restProps {li}
   */

  /** Set to `true` for the complete variant */
  export let complete = false;

  /**
   * Set to `true` to use the current variant.
   * @bindable writable
   */
  export let current = false;

  /** Set to `true` to disable the progress step */
  export let disabled = false;

  /** Set to `true` to indicate an invalid state */
  export let invalid = false;

  /** Specify the step description */
  export let description = "";

  /** Specify the step label */
  export let label = "";

  /** Specify the step secondary label */
  export let secondaryLabel = "";

  /** Set an id for the top-level element */
  export let id = useId("progress-step");

  import { getContext, onMount } from "svelte";
  import { readable, writable } from "svelte/store";
  import BuiltinCheckmarkOutline from "../icons/CheckmarkOutline.svelte";
  import BuiltinCircleDash from "../icons/CircleDash.svelte";
  import BuiltinErrorFilled from "../icons/ErrorFilled.svelte";
  import BuiltinIncomplete from "../icons/Incomplete.svelte";
  import BuiltinWarning from "../icons/Warning.svelte";
  import { splitAriaNaming } from "../utils/aria-naming.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { useId } from "../utils/id-scope.js";
  import { noop } from "../utils/noop.js";
  import { titleWhenTruncated } from "../utils/title-when-truncated.js";

  const {
    CheckmarkOutline = BuiltinCheckmarkOutline,
    CircleDash = BuiltinCircleDash,
    ErrorFilled = BuiltinErrorFilled,
    Incomplete = BuiltinIncomplete,
    Warning = BuiltinWarning,
  } = getIconContext();

  let step =
    /** @type {{ complete: boolean; current: boolean; index: number }} */ ({});

  // Naming and description belong on the step button, not the `li`.
  $: ({
    ariaLabel,
    ariaLabelledBy,
    ariaDescribedBy,
    rest: wrapperProps,
  } = splitAriaNaming($$restProps));

  /** @param {"complete" | "invalid"} status */
  function defaultStatusText(status) {
    return status;
  }

  const ctx = getContext("carbon:ProgressIndicator");
  const statusText = ctx?.statusText ?? writable(defaultStatusText);
  const stepsById = ctx?.stepsById ?? writable({});
  const add = ctx?.add ?? noop;
  const remove = ctx?.remove ?? noop;
  const change = ctx?.change ?? noop;
  const flush = ctx?.flush ?? readable(false);
  const shownId = ctx?.shownId ?? readable(undefined);
  const show = ctx?.show ?? noop;
  const preventChangeOnClick = ctx?.preventChangeOnClick ?? writable(false);

  $: status = invalid ? "invalid" : complete ? "complete" : undefined;

  // Current before the batched registration reports, so a server render
  // marks it (see `initial` in ProgressIndicator).
  if (ctx?.initial) {
    const { claimIndex, currentIndex, selectedId } = ctx.initial;
    const index = claimIndex();
    current =
      current ||
      (selectedId === undefined ? index === currentIndex : selectedId === id);
  }

  $: started = complete || current || invalid;
  $: shown = $flush && ($shownId === undefined ? current : $shownId === id);
  // A step that hasn't started has nothing to open.
  $: isDisabled = disabled || ($flush && !started);

  $: add({ id, complete, disabled });

  const unsubscribe = stepsById.subscribe(
    /** @param {Record<string, { complete: boolean; current: boolean; index: number }>} value */
    (value) => {
      if (value[id]) {
        step = value[id];
        if (current !== step.current) current = step.current;
      }
    },
  );

  onMount(() => {
    return () => {
      unsubscribe();
      remove(id);
    };
  });
</script>

<li
  {id}
  class:bx--progress-step={true}
  class:bx--progress-step--current={current}
  class:bx--progress-step--complete={complete}
  class:bx--progress-step--incomplete={!complete && !current}
  class:bx--progress-step--disabled={disabled}
  class:bx--progress-step--invalid={$flush && invalid}
  class:bx--progress-step--shown={shown}
  {...wrapperProps}
>
  <button
    type="button"
    disabled={isDisabled}
    aria-disabled={isDisabled}
    aria-current={current ? "step" : undefined}
    aria-pressed={$flush && !isDisabled ? shown : undefined}
    aria-label={ariaLabel}
    aria-labelledby={ariaLabelledBy}
    aria-describedby={ariaDescribedBy}
    tabindex={isDisabled ? -1 : 0}
    class:bx--progress-step-button={true}
    class:bx--progress-step-button--unclickable={current ||
      !complete ||
      $preventChangeOnClick}
    use:titleWhenTruncated={{ measure: ".bx--progress-label" }}
    on:click
    on:click={() => {
      if ($flush) {
        if (!shown) show(id);
        return;
      }
      if (!step.complete || step.current) return;
      change(step.index);
    }}
    on:mouseover
    on:mouseenter
    on:mouseleave
    on:keydown
    on:focus
    on:blur
  >
    <slot name="icon" {complete} {current} {invalid} {description}>
      {#if invalid && $flush}
        <ErrorFilled title={description} />
      {:else if invalid}
        <Warning class="bx--progress__warning" title={description} />
      {:else if current && !($flush && complete)}
        <Incomplete title={description} />
      {:else if complete}
        <CheckmarkOutline title={description} />
      {:else}
        <CircleDash title={description} />
      {/if}
    </slot>
    <div class:bx--progress-text={true}>
      <slot props={{ class: "bx--progress-label" }}>
        <span class:bx--progress-label={true}>{label}</span>
      </slot>
      {#if secondaryLabel}
        <span class:bx--progress-optional={true}>{secondaryLabel}</span>
      {/if}
    </div>
    {#if status}
      <span class:bx--visually-hidden={true}>, {$statusText(status)}</span>
    {/if}
    <span class:bx--progress-line={true}></span>
  </button>
</li>
