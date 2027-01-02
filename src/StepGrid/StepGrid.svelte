<script>
  /**
   * @typedef {string | number} StepGridId
   * @typedef {object} StepGridItem
   * @property {StepGridId} id
   * @property {StepGridId} [group] - The id of its group
   * @property {ReadonlyArray<number>} shares - How much of each step is done, from 0 to 1, in the order of `steps`
   * @typedef {object} StepGridStep
   * @property {StepGridId} id
   * @property {string} text
   * @typedef {object} StepGridGroup
   * @property {StepGridId} id
   * @property {string} text
   * @typedef {object} StepGridBox
   * @property {ReadonlyArray<StepGridId>} itemIds
   * @property {ReadonlyArray<StepGridId>} stepIds
   * @typedef {object} StepGridCounts
   * @property {number} done
   * @property {number} partial
   * @property {number} empty
   * @event {{ selectedGroupId: StepGridId | undefined }} change - A group was pressed. `undefined` when it was pressed again, which clears it.
   * @restProps {div}
   */

  /**
   * Specify the items, a column each. Works up to about 160 items: below
   * 6 pixels, a column can't be told from the next one.
   * @type {ReadonlyArray<StepGridItem>}
   */
  export let items = [];

  /**
   * Specify the steps, a row each.
   * @type {ReadonlyArray<StepGridStep>}
   */
  export let steps = [];

  /**
   * Specify the groups, from start to end. Each is a button over its items
   * with their number. A group without items is left out.
   * @type {ReadonlyArray<StepGridGroup>}
   */
  export let groups = [];

  /**
   * Specify the id of the selected group.
   * @bindable writable
   * @type {StepGridId | undefined}
   */
  export let selectedGroupId = undefined;

  /**
   * Specify what would change: a dashed box around the squares of these
   * items in these steps. Items or steps that aren't neighbors get a box of
   * their own.
   * @type {StepGridBox | undefined}
   */
  export let box = undefined;

  /** Specify the accessible name of the grid. */
  export let labelText = "";

  /**
   * Override what screen readers read for a row of squares.
   * `locale` is the one of `setLocaleContext`.
   * @type {(step: StepGridStep, counts: StepGridCounts, locale?: string) => string}
   */
  export let stepDescription = function stepDescription(
    step,
    { done, partial, empty },
    locale,
  ) {
    const parts = [
      `${done.toLocaleString(locale)} done`,
      partial > 0 ? `${partial.toLocaleString(locale)} partly done` : "",
      `${empty.toLocaleString(locale)} not begun`,
    ];
    return `${step.text}: ${parts.filter(Boolean).join(", ")}`;
  };

  import { createEventDispatcher } from "svelte";
  import { getLocaleContext } from "../utils/locale-context.js";
  import {
    countStep,
    getStepColumns,
    getStretches,
  } from "../utils/step-grid.js";

  /** @type {import("svelte").EventDispatcher<{ change: { selectedGroupId: StepGridId | undefined } }>} */
  const dispatch = createEventDispatcher();
  const localeContext = getLocaleContext();

  // The least width of a column that shows a square: its borders, a gap, and
  // what is in it.
  const MIN_COLUMN = 5;

  /** @type {number[]} */
  const widths = [];

  /** @param {StepGridId} id */
  function select(id) {
    selectedGroupId = id === selectedGroupId ? undefined : id;
    dispatch("change", { selectedGroupId });
  }

  $: ({ columns, runs } = getStepColumns(items, groups));
  $: dense = widths[0] > 0 && widths[0] < columns.length * MIN_COLUMN;
  $: runStarts = new Set(runs.slice(1).map((run) => run.start));
  $: hasHeads = runs.some((run) => run.group !== undefined);
  $: boxes = box
    ? getStretches(columns, box.itemIds).flatMap((across) =>
        getStretches(steps, box.stepIds).map((down) => ({
          across,
          down,
          gapsBefore: runs.filter(
            ({ start }) => start > 0 && start <= across.start,
          ).length,
          gapsInside: runs.filter(
            ({ start }) => start > across.start && start < across.end,
          ).length,
        })),
      )
    : [];
</script>

<div
  role={labelText || $$restProps["aria-label"] || $$restProps["aria-labelledby"]
    ? "group"
    : undefined}
  aria-label={labelText || undefined}
  class:bx--step-grid={true}
  class:bx--step-grid--heads={hasHeads}
  class:bx--step-grid--dense={dense}
  style:--ccs-step-grid-columns={columns.length}
  style:--ccs-step-grid-runs={runs.length}
  {...$$restProps}
  on:click
  on:mouseover
  on:mouseenter
  on:mouseleave
>
  {#if hasHeads}
    <div class:bx--step-grid__heads={true}>
      <div class:bx--step-grid__groups={true}>
        {#each runs as { group, count } (group?.id)}
          {#if group}
            <button
              type="button"
              aria-pressed={group.id === selectedGroupId}
              class:bx--step-grid__group={true}
              class:bx--step-grid__group--selected={group.id ===
                selectedGroupId}
              style:--ccs-step-grid-count={count}
              on:click={() => select(group.id)}
            >
              <span class:bx--step-grid__count={true}
                >{count.toLocaleString($localeContext.locale)}</span
              >
              <span>{group.text}</span>
            </button>
          {:else}
            <span
              class:bx--step-grid__group={true}
              style:--ccs-step-grid-count={count}
            ></span>
          {/if}
        {/each}
      </div>
      <div aria-hidden="true" class:bx--step-grid__lines={true}>
        {#each runs as { group, count } (group?.id)}
          <span
            class:bx--step-grid__line={group !== undefined}
            class:bx--step-grid__line--selected={group !== undefined &&
              group.id === selectedGroupId}
            style:--ccs-step-grid-count={count}
          ></span>
        {/each}
      </div>
    </div>
  {/if}
  {#each steps as step, index (step.id)}
    <span
      aria-hidden="true"
      class:bx--step-grid__step={true}
      style:--ccs-step-grid-row={index}>{step.text}</span
    >
    <div
      bind:clientWidth={widths[index]}
      role="img"
      aria-label={stepDescription(
        step,
        countStep(columns, index),
        $localeContext.locale,
      )}
      class:bx--step-grid__squares={true}
      style:--ccs-step-grid-row={index}
    >
      {#each columns as item, column (item.id)}
        {@const share = item.shares[index] ?? 0}
        <span
          class:bx--step-grid__square={true}
          class:bx--step-grid__square--first={runStarts.has(column)}
          class:bx--step-grid__square--done={share >= 1}
          class:bx--step-grid__square--partial={share > 0 && share < 1}
          style:--ccs-step-grid-share={share > 0 && share < 1
            ? `${share * 100}%`
            : undefined}
        ></span>
      {/each}
    </div>
  {/each}
  {#each boxes as { across, down, gapsBefore, gapsInside } (`${across.start}-${down.start}`)}
    <span
      aria-hidden="true"
      class:bx--step-grid__box={true}
      style:--ccs-step-grid-start={across.start}
      style:--ccs-step-grid-count={across.end - across.start}
      style:--ccs-step-grid-gaps-before={gapsBefore}
      style:--ccs-step-grid-gaps-inside={gapsInside}
      style:--ccs-step-grid-row={down.start}
      style:--ccs-step-grid-row-end={down.end}
    ></span>
  {/each}
</div>
