<script>
  /**
   * @template {import("../utils/plan.js").RunPlanStep} [Step=import("../utils/plan.js").RunPlanStep]
   */

  /**
   * @event {{ step: Step; originalEvent: Event }} select Fires when a step is activated by click or keyboard. Requires `selectable`.
   */

  /**
   * @slot {{ step: Step }} - The picture of a step, in place of the icon of its status.
   * @slot {{ group: import("../utils/plan.js").RunPlanGroup<Step> }} group - The picture before the name of a group.
   * @slot {{}} error - What to show when `error` is `true`, such as a button to try again.
   * @slot {{}} empty - What to show without steps.
   */

  /** @restProps {div} */

  /**
   * Specify the steps as a tree. A `"sequence"` runs its children after each
   * other, a `"parallel"` at the same time, a `"loop"` can go back to the
   * first, and a `"group"` draws a named field around them. A node without a
   * `type` is a step.
   * @type {import("../utils/plan.js").RunPlanNode<Step> | undefined}
   */
  export let plan = undefined;

  /** Specify the accessible name */
  export let label = "";

  /** Set to `true` to run from top to bottom, such as on a phone */
  export let vertical = false;

  /** Set to `true` to make steps selectable */
  export let selectable = false;

  /**
   * Specify the selected step id.
   * @type {Step["id"] | undefined}
   */
  export let selected = undefined;

  /**
   * Specify the ids of the steps to give a strong frame, such as what is new
   * since the last run. Their status and lines stay.
   * @type {ReadonlyArray<Step["id"]> | undefined}
   */
  export let highlight = undefined;

  /** Set to `true` while the plan loads */
  export let loading = false;

  /** Set to `true` when the plan could not load */
  export let error = false;

  /** Specify the text to show when `error` is `true` */
  export let errorText = "Could not load this plan";

  /** Specify the text to show without steps */
  export let emptyText = "No steps";

  /**
   * Override the words that only screen readers read: the status of a step,
   * the steps at the same time, and the round of a loop.
   * @type {{ parallel?: string; round?: (value: number, max: number) => string; incomplete?: string; active?: string; waiting?: string; complete?: string; invalid?: string; stopped?: string }}
   */
  export let translations = {};

  /**
   * Obtain a reference to the HTML element.
   * @bindable readonly
   * @type {null | HTMLDivElement}
   */
  export let ref = null;

  import { createEventDispatcher } from "svelte";
  import BuiltinCheckmarkOutline from "../../icons/CheckmarkOutline.svelte";
  import BuiltinCircleDash from "../../icons/CircleDash.svelte";
  import BuiltinIncomplete from "../../icons/Incomplete.svelte";
  import BuiltinStopFilledAlt from "../../icons/StopFilledAlt.svelte";
  import BuiltinTime from "../../icons/Time.svelte";
  import BuiltinWarning from "../../icons/Warning.svelte";
  import { getIconContext } from "../../utils/icon-context.js";
  import { planSteps } from "../utils/plan.js";
  import { rovingButtons } from "../utils/roving-buttons.js";
  import { scrollRegion } from "../utils/scroll-region.js";
  import RunPlanNode from "./RunPlanNode.svelte";

  const {
    CheckmarkOutline = BuiltinCheckmarkOutline,
    CircleDash = BuiltinCircleDash,
    Incomplete = BuiltinIncomplete,
    StopFilledAlt = BuiltinStopFilledAlt,
    Time = BuiltinTime,
    Warning = BuiltinWarning,
  } = getIconContext();
  const icons = {
    incomplete: CircleDash,
    active: Incomplete,
    waiting: Time,
    complete: CheckmarkOutline,
    invalid: Warning,
    stopped: StopFilledAlt,
  };
  const dispatch = createEventDispatcher();

  /** @type {Step["id"] | undefined} */
  let focused;

  $: steps = plan ? planSteps(plan) : [];
  $: ready = !loading && !error && steps.length > 0;
  $: words = {
    parallel: "At the same time",
    round: (/** @type {number} */ value, /** @type {number} */ max) =>
      `Round ${value} of ${max}`,
    incomplete: "Incomplete",
    active: "Active",
    waiting: "Waiting",
    complete: "Complete",
    invalid: "Invalid",
    stopped: "Stopped",
    ...translations,
  };
  $: tabStop = [focused, selected, steps[0]?.id].find((id) =>
    steps.some((step) => step.id === id),
  );
  $: view = {
    selectable,
    selected,
    highlighted: new Set(highlight),
    tabStop,
    words,
    onSelect,
    onFocus,
  };

  /** @param {Step} step */
  function onFocus(step) {
    focused = step.id;
  }

  /**
   * @param {Step} step
   * @param {Event} originalEvent
   */
  function onSelect(step, originalEvent) {
    selected = selected === step.id ? undefined : step.id;
    focused = step.id;
    dispatch("select", { step, originalEvent });
  }
</script>

<div
  bind:this={ref}
  class:bx--viz-plan={true}
  class:bx--viz-plan--vertical={vertical}
  class:bx--viz-plan--selectable={selectable}
  class:bx--viz-plan--pictures={$$slots.default}
  role="group"
  aria-label={label || undefined}
  aria-busy={loading ? "true" : undefined}
  {...$$restProps}
>
  {#if loading}
    <div class:bx--viz-plan__skeletons={true}>
      {#each ["first", "second", "third"] as step (step)}
        <div
          class:bx--viz-plan__skeleton={true}
          class:bx--skeleton__placeholder={true}
        ></div>
      {/each}
    </div>
  {:else if error}
    <div class:bx--viz-state={true} class:bx--viz-state--error={true}>
      <slot name="error">{errorText}</slot>
    </div>
  {:else if !ready || !plan}
    <div class:bx--viz-state={true}>
      <slot name="empty">{emptyText}</slot>
    </div>
  {:else}
    <div
      class:bx--viz-plan__scroll={true}
      use:scrollRegion={{ enabled: !selectable, label: "" }}
      use:rovingButtons={{
        enabled: selectable,
        selector: ".bx--viz-plan__step",
        orientation: "grid",
        getActiveIndex: () => steps.findIndex(({ id }) => id === tabStop),
        onMove: (index) => {
          focused = steps[index].id;
        },
      }}
    >
      <div class:bx--viz-plan__item={true}>
        <RunPlanNode node={plan} {view} let:step>
          <slot {step}>
            <svelte:component
              this={icons[step.status ?? "incomplete"]}
              class="bx--viz-plan__icon bx--viz-plan__icon--{step.status ??
                'incomplete'}"
            />
          </slot>
          <slot name="group" slot="group" let:group {group} />
        </RunPlanNode>
      </div>
    </div>
  {/if}
</div>
