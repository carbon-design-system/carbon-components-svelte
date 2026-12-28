<script>
  /**
   * @template {import("../utils/plan.js").RunPlanStep} [Step=import("../utils/plan.js").RunPlanStep]
   */

  /**
   * @slot {{ step: Step }}
   * @slot {{ group: import("../utils/plan.js").RunPlanGroup<Step> }} group
   */

  /** @type {import("../utils/plan.js").RunPlanNode<Step>} */
  export let node;

  /** Set to `false` when a line comes to the node */
  export let first = true;

  /** Set to `false` when a line goes on from the node */
  export let last = true;

  /**
   * Specify the accessible name of the list of a sequence.
   * @type {string | undefined}
   */
  export let label = undefined;

  /**
   * What is the same for every node.
   * @type {import("../utils/plan.js").PlanView<Step>}
   */
  export let view;

  import BuiltinReset from "../../icons/Reset.svelte";
  import { getIconContext } from "../../utils/icon-context.js";
  import { overflowTitle } from "../../utils/overflow-title.js";
  import { isDone, isStarted, planBranches, planForks } from "../utils/plan.js";
  import RunPlanLine from "./RunPlanLine.svelte";

  const { Reset = BuiltinReset } = getIconContext();

  $: branches = node.type === "parallel" ? planBranches(node.children) : [];
  $: value = (node.type === "loop" && node.value) || 0;
  $: max = (node.type === "loop" && node.max) || 0;
  $: rounds = Array.from({ length: max }, (_, id) => ({
    id,
    used: id < value,
  }));

  /**
   * @param {import("../utils/plan.js").RunPlanNode<Step>} child
   * @param {number} index
   */
  const keyOf = (child, index) =>
    child.type === undefined ? `step ${child.id}` : `${child.type} ${index}`;
</script>

{#if node.type === undefined}
  {@const { id, status = "incomplete" } = node}
  {@const { selectable, selected, highlighted, tabStop } = view}
  <svelte:element
    this={selectable ? "button" : "div"}
    role={selectable ? "button" : undefined}
    type={selectable ? "button" : undefined}
    class:bx--viz-plan__step={true}
    class:bx--viz-plan__step--incomplete={status === "incomplete"}
    class:bx--viz-plan__step--active={status === "active"}
    class:bx--viz-plan__step--invalid={status === "invalid"}
    class:bx--viz-plan__step--highlighted={highlighted.has(id)}
    class:bx--viz-plan__step--selected={selectable && id === selected}
    aria-pressed={selectable ? id === selected : undefined}
    aria-current={status === "active" ? "step" : undefined}
    tabindex={selectable ? (id === tabStop ? 0 : -1) : undefined}
    on:click={selectable
      ? (/** @type {Event} */ event) => view.onSelect(node, event)
      : undefined}
    on:focus={selectable ? () => view.onFocus(node) : undefined}
  >
    <slot step={node} />
    <span class:bx--viz-plan__text={true}>
      <span class:bx--viz-plan__label={true} use:overflowTitle
        >{node.label}</span
      ><span class:bx--visually-hidden={true}>, {view.words[status]}</span>
      {#if node.secondaryLabel}
        <span class:bx--viz-plan__secondary={true} use:overflowTitle
          >{node.secondaryLabel}</span
        >
      {/if}
    </span>
  </svelte:element>
{:else if node.type === "parallel"}
  {#if !first}
    <RunPlanLine line={isStarted(node) ? "taken" : "open"} />
  {/if}
  <ul class:bx--viz-plan__branches={true} aria-label={view.words.parallel}>
    {#each node.children as child, i (keyOf(child, i))}
      {@const branch = branches[i]}
      <li class:bx--viz-plan__branch={true}>
        {#if !first}
          <RunPlanLine
            line={branch.into}
            up={branch.intoUp}
            down={branch.intoDown}
          />
        {/if}
        <div class:bx--viz-plan__item={true}>
          <svelte:self node={child} {first} {last} {view} let:step>
            <slot {step} />
            <slot name="group" slot="group" let:group {group} />
          </svelte:self>
        </div>
        {#if !last}
          <RunPlanLine
            out
            line={branch.out}
            up={branch.outUp}
            down={branch.outDown}
          />
        {/if}
      </li>
    {/each}
  </ul>
  {#if !last}
    <RunPlanLine line={isDone(node) ? "taken" : "open"} />
  {/if}
{:else if node.type === "group"}
  <div class:bx--viz-plan__group={true} role="group" aria-label={node.label}>
    <div class:bx--viz-plan__head={true}>
      <slot name="group" group={node} />
      <span class:bx--viz-plan__text={true}>
        <span class:bx--viz-plan__label={true} aria-hidden="true"
          >{node.label}</span
        >
        {#if node.secondaryLabel}
          <span class:bx--viz-plan__secondary={true}>{node.secondaryLabel}</span
          >
        {/if}
      </span>
    </div>
    <div class:bx--viz-plan__body={true}>
      {#if !first}
        <RunPlanLine line={isStarted(node) ? "taken" : "open"} />
      {/if}
      <svelte:self
        node={{ type: "sequence", children: node.children }}
        {first}
        {last}
        {view}
        let:step
      >
        <slot {step} />
        <slot name="group" slot="group" let:group {group} />
      </svelte:self>
      {#if !last}
        <RunPlanLine line={isDone(node) ? "taken" : "open"} />
      {/if}
    </div>
  </div>
{:else if node.type === "loop"}
  <div
    class:bx--viz-plan__loop={true}
    style:--bx-viz-into={first ? 0 : planForks(node, 0)}
    style:--bx-viz-out={last ? 0 : planForks(node, -1)}
  >
    <div
      class:bx--viz-plan__back={true}
      class:bx--viz-plan__back--taken={value > 0}
    >
      <svelte:self
        node={{ type: "sequence", children: node.children }}
        label={max > 0
          ? view.words.round(Math.min(value + 1, max), max)
          : undefined}
        {first}
        {last}
        {view}
        let:step
      >
        <slot {step} />
        <slot name="group" slot="group" let:group {group} />
      </svelte:self>
    </div>
    <span class:bx--viz-plan__rounds={true} aria-hidden="true">
      <Reset />
      {#each rounds as { id, used } (id)}
        <span
          class:bx--viz-plan__round={true}
          class:bx--viz-plan__round--used={used}
        ></span>
      {/each}
    </span>
  </div>
{:else}
  <ol class:bx--viz-plan__sequence={true} aria-label={label}>
    {#each node.children as child, i (keyOf(child, i))}
      <li class:bx--viz-plan__link={true}>
        {#if i > 0}
          <RunPlanLine line={isStarted(child) ? "taken" : "open"} />
        {/if}
        <div class:bx--viz-plan__item={true}>
          <svelte:self
            node={child}
            first={first && i === 0}
            last={last && i === node.children.length - 1}
            {view}
            let:step
          >
            <slot {step} />
            <slot name="group" slot="group" let:group {group} />
          </svelte:self>
        </div>
      </li>
    {/each}
  </ol>
{/if}
