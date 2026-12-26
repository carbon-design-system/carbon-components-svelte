<script>
  /**
   * A bar above the composer for work that takes an assistant minutes. It
   * stays in view wherever the reader is in the log, and opens upward into
   * the plan.
   *
   * @restProps {section}
   * @slot {{}} - What is done less often, such as "Stop after this node", at the end of the open plan.
   * @slot {{}} action - One `Button` for what is most likely to be done now, such as "Pause". In a bar narrower than 26rem, a button with an icon shows only the icon, and its text in a tooltip.
   */

  /**
   * Specify the steps of the plan, in order.
   * @type {ReadonlyArray<string>}
   */
  export let steps = [];

  /** Specify the index of the current step */
  export let currentIndex = 0;

  /**
   * Specify how much is done, from 0 to 1. Leave it unset when that is not
   * known.
   * @type {number | undefined}
   */
  export let value = undefined;

  /**
   * Specify the state of the task. `"waiting"` is for one that needs the
   * user before it can go on.
   * @type {"active" | "waiting" | "paused" | "error" | "finished"}
   */
  export let status = "active";

  /** Specify the second line, such as "About 8 min left, step 3 of 5" */
  export let detailText = "";

  /** Specify a line below the current step in the open plan, such as "Node 6 of 10" */
  export let stepText = "";

  /** Set to `true` to show the plan */
  export let open = false;

  /** Specify the accessible name of the bar, the plan and the progress */
  export let labelText = "Task";

  /**
   * Specify the first line, from the status and the current step.
   * @type {(status: "active" | "waiting" | "paused" | "error" | "finished", step: string) => string}
   */
  export let titleText = (status, step) => {
    if (status === "waiting") return `Needs you: ${step}`;
    if (status === "paused") return `Paused: ${step}`;
    if (status === "error") return `Stopped: ${step}`;
    if (status === "finished") return "All done";
    return step;
  };

  /** Specify the text that screen readers hear after a step that is done */
  export let completeText = "Done";

  /** Specify the text that screen readers hear after a step that has not started */
  export let incompleteText = "Not started";

  /** Set an id for the element */
  export let id = useId("chat-task");

  import { afterUpdate, onMount } from "svelte";
  import Loading from "../Loading/Loading.svelte";
  import PortalTooltip from "../Portal/PortalTooltip.svelte";
  import { iconTooltipPortalGaps } from "../Portal/icon-tooltip-portal-gaps.js";
  import BuiltinCheckmark from "../icons/Checkmark.svelte";
  import BuiltinCheckmarkFilled from "../icons/CheckmarkFilled.svelte";
  import BuiltinChevronDown from "../icons/ChevronDown.svelte";
  import BuiltinChevronUp from "../icons/ChevronUp.svelte";
  import BuiltinCircleDash from "../icons/CircleDash.svelte";
  import BuiltinErrorFilled from "../icons/ErrorFilled.svelte";
  import BuiltinPauseOutline from "../icons/PauseOutline.svelte";
  import BuiltinWarningAltFilled from "../icons/WarningAltFilled.svelte";
  import { createAnchoredTooltip } from "../utils/anchored-tooltip.js";
  import { createAnnouncerChannel } from "../utils/announcer.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { useId } from "../utils/id-scope.js";
  import { noop } from "../utils/noop.js";
  import { titleWhenTruncated } from "../utils/title-when-truncated.js";
  import { getTooltipGroup } from "../utils/tooltip-group.js";

  const {
    Checkmark = BuiltinCheckmark,
    CheckmarkFilled = BuiltinCheckmarkFilled,
    ChevronDown = BuiltinChevronDown,
    ChevronUp = BuiltinChevronUp,
    CircleDash = BuiltinCircleDash,
    ErrorFilled = BuiltinErrorFilled,
    PauseOutline = BuiltinPauseOutline,
    WarningAltFilled = BuiltinWarningAltFilled,
  } = getIconContext();

  /** @type {Record<string, import("../utils/icon-component.js").IconComponent>} */
  const statusIcons = {
    waiting: WarningAltFilled,
    paused: PauseOutline,
    error: ErrorFilled,
    finished: CheckmarkFilled,
  };

  /** @type {null | HTMLElement} */
  let element = null;
  /** @type {null | HTMLOListElement} */
  let listRef = null;
  let scrolls = false;

  /** @type {null | HTMLElement} */
  let actionButton = null;
  let actionText = "";
  let detachAction = noop;

  const tooltip = createAnchoredTooltip({
    group: getTooltipGroup(),
    // The style sheet decides when the text is hidden.
    enabled: () => {
      if (!actionButton || getComputedStyle(actionButton).fontSize !== "0px") {
        return false;
      }
      actionText = actionButton.textContent?.trim() ?? "";
      return actionText !== "";
    },
  });
  const { open: tooltipOpen } = tooltip;
  const tooltipGaps = iconTooltipPortalGaps("top", "end");

  // The page can swap the button in the slot at any time. In the capture
  // phase this runs before the button's own listeners, also for the event
  // that opens the tooltip.
  /** @param {Event} event */
  function attachAction({ target }) {
    const button =
      target instanceof Element
        ? /** @type {null | HTMLElement} */ (target.closest(".bx--btn"))
        : null;
    if (!button || button === actionButton) return;
    detachAction();
    actionButton = button;
    detachAction = tooltip.attach(button);
  }

  $: finished = status === "finished";
  $: current = finished ? steps.length : currentIndex;
  $: title = titleText(status, steps[currentIndex] ?? "");
  $: ratio = finished
    ? 1
    : value === undefined
      ? undefined
      : Math.min(Math.max(value, 0), 1);
  $: indeterminate = ratio === undefined && status === "active";

  // The steps in between are not announced: there can be many, and the
  // user is doing something else.
  const channel = createAnnouncerChannel(() => element);
  let announced = status;
  $: if (status !== announced) {
    announced = status;
    if (status === "waiting" || status === "error" || finished) {
      channel.announce(title);
    }
  }

  onMount(() => {
    const disconnect = channel.connect();
    return () => {
      disconnect();
      detachAction();
      tooltip.destroy();
    };
  });

  // A long plan scrolls, and needs a tab stop then.
  afterUpdate(() => {
    scrolls = !!listRef && listRef.scrollHeight > listRef.clientHeight;
    // A button that went away under the pointer sends no `mouseleave`.
    if (actionButton && !actionButton.isConnected) {
      detachAction();
      detachAction = noop;
      actionButton = null;
      tooltip.hide();
    }
  });
</script>

<section
  {...$$restProps}
  {id}
  aria-label={labelText}
  class:bx--chat-task={true}
  class:bx--chat-task--waiting={status === "waiting"}
  class:bx--chat-task--error={status === "error"}
  class:bx--chat-task--finished={finished}
  bind:this={element}
>
  {#if open}
    <div id="{id}-plan">
      <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
      <ol
        bind:this={listRef}
        aria-label={labelText}
        tabindex={scrolls ? 0 : undefined}
        class:bx--chat-task__steps={true}
      >
        <!-- eslint-disable svelte/no-index-key -- steps can have the same text -->
        {#each steps as step, index (index)}
          <li
            aria-current={index === current ? "step" : undefined}
            class:bx--chat-task__step={true}
            class:bx--chat-task__step--next={index > current}
          >
            <span
              class:bx--chat-task__icon={true}
              class:bx--chat-task__icon--status={index === current}
            >
              {#if index < current}
                <Checkmark />
              {:else if index > current}
                <CircleDash />
              {:else if status === "active"}
                <Loading small withOverlay={false} decorative />
              {:else}
                <svelte:component this={statusIcons[status]} />
              {/if}
            </span>
            <span class:bx--chat-task__text={true}>
              <span dir="auto">{step}</span>
              {#if index === current && stepText}
                <span class:bx--chat-task__detail={true} dir="auto"
                  >{stepText}</span
                >
              {/if}
              {#if index !== current}
                <span class:bx--visually-hidden={true}
                  >{index < current ? completeText : incompleteText}</span
                >
              {/if}
            </span>
          </li>
        {/each}
      </ol>
      {#if $$slots.default}
        <div class:bx--chat-task__more={true}><slot /></div>
      {/if}
    </div>
  {/if}
  <div
    role="progressbar"
    aria-label={labelText}
    aria-valuemin={ratio === undefined ? undefined : 0}
    aria-valuemax={ratio === undefined ? undefined : 100}
    aria-valuenow={ratio === undefined ? undefined : Math.round(ratio * 100)}
    class:bx--chat-task__track={true}
  >
    <div
      class:bx--chat-task__progress={true}
      class:bx--chat-task__progress--indeterminate={indeterminate}
      style:transform={indeterminate ? undefined : `scaleX(${ratio ?? 0})`}
    ></div>
  </div>
  <div class:bx--chat-task__bar={true}>
    <button
      type="button"
      aria-expanded={open}
      aria-controls={open ? `${id}-plan` : undefined}
      class:bx--chat-task__line={true}
      on:click={() => (open = !open)}
    >
      <span
        class:bx--chat-task__icon={true}
        class:bx--chat-task__icon--status={true}
      >
        {#if status === "active"}
          <Loading small withOverlay={false} decorative />
        {:else}
          <svelte:component this={statusIcons[status]} />
        {/if}
      </span>
      <span class:bx--chat-task__text={true}>
        <span
          use:titleWhenTruncated
          class:bx--chat-task__title={true}
          dir="auto">{title}</span
        >
        {#if detailText}
          <span
            use:titleWhenTruncated
            class:bx--chat-task__detail={true}
            dir="auto">{detailText}</span
          >
        {/if}
      </span>
      <span class:bx--chat-task__chevron={true}>
        <svelte:component this={open ? ChevronDown : ChevronUp} />
      </span>
    </button>
    {#if $$slots.action}
      <!-- svelte-ignore a11y-no-static-element-interactions -->
      <div
        class:bx--chat-task__action={true}
        on:mouseenter|capture={attachAction}
        on:focus|capture={attachAction}
      >
        <slot name="action" />
      </div>
    {/if}
  </div>
</section>

{#if $$slots.action}
  <PortalTooltip
    anchor={actionButton}
    direction="top"
    open={$tooltipOpen}
    text={actionText}
    tooltipType="icon"
    intrinsicAlign="end"
    {...tooltipGaps}
    on:mouseenter={tooltip.handleTooltipMouseenter}
    on:mouseleave={tooltip.handleTooltipMouseleave}
    on:cover={tooltip.handleTooltipCover}
  />
{/if}
