<script>
  /**
   * @template {string | number} [Id=string]
   */

  /**
   * @event {{ stage: { id: Id; label: string }; values: [number, number]; change: number; originalEvent: Event }} select Fires when a stage is activated by click or keyboard. Requires `selectable`.
   */

  /**
   * @slot {{}} error - What to show when `error` is `true`, such as a button to try again.
   * @slot {{}} empty - What to show without two runs.
   */

  /** @restProps {div} */

  /**
   * Specify the two runs to compare, the earlier one first. Stages are
   * matched by `id`. One that only a single run has ends in a point.
   * @type {ReadonlyArray<import("../utils/stages.js").StageRun<Id>>}
   */
  export let data = [];

  /** Specify the accessible name */
  export let label = "";

  /**
   * Specify the ids of the stages in color. The rest are gray. Defaults to the
   * stage that changed most. Pass an empty array for none.
   * @type {ReadonlyArray<Id> | undefined}
   */
  export let highlight = undefined;

  /**
   * Specify how values, changes and totals are written: `Intl.NumberFormat`
   * options or a function. A change gets its sign from the component.
   * @type {import("../utils/format-compact.js").NumberFormat | undefined}
   */
  export let format = undefined;

  /** Set to `true` to make stages selectable */
  export let selectable = false;

  /**
   * Specify the selected stage id.
   * @type {Id | undefined}
   */
  export let selected = undefined;

  /** Set to `true` while the data loads */
  export let loading = false;

  /** Set to `true` when the data could not load */
  export let error = false;

  /** Specify the text to show when `error` is `true` */
  export let errorText = "Could not load this chart";

  /** Specify the text to show without two runs */
  export let emptyText = "No data";

  /**
   * Override the words that only screen readers read: the headers of the
   * table, and what it says for a stage that a run doesn't have.
   * @type {{ stage?: string; change?: string; total?: string; none?: string }}
   */
  export let translations = {};

  /**
   * Specify the locale.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /**
   * Obtain a reference to the HTML element.
   * @bindable readonly
   * @type {null | HTMLDivElement}
   */
  export let ref = null;

  import { createEventDispatcher } from "svelte";
  import { getLocaleContext } from "../../utils/locale-context.js";
  import { resolveFormat } from "../utils/format-compact.js";
  import { pressStrip } from "../utils/press-strip.js";
  import { rovingButtons } from "../utils/roving-buttons.js";
  import { bandRoom, compareStages } from "../utils/stages.js";

  const localeContext = getLocaleContext();

  // A line of 16px in a band of 72px, as in the stylesheet.
  const TEXT_SHARE = 16 / 72;

  const dispatch = createEventDispatcher();

  let focusedIndex = 0;

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: runs = data.slice(0, 2);
  $: ready = !loading && !error && runs.length === 2;
  $: comparison = compareStages(runs[0]?.stages ?? [], runs[1]?.stages ?? []);
  $: formatValue = resolveFormat(format, effectiveLocale);
  $: signed = (/** @type {number} */ change) =>
    `${change > 0 ? "+" : change < 0 ? "\u2212" : ""}${formatValue(Math.abs(change))}`;
  $: colored = new Set(
    highlight ?? (comparison.largest === null ? [] : [comparison.largest]),
  );
  $: stages = comparison.stages.map((stage) => ({
    ...stage,
    strong: colored.has(stage.id),
    changeText: signed(stage.change),
    room: stage.change === 0 ? null : bandRoom(stage.parts, TEXT_SHARE),
  }));
  $: bars = runs.map((run, r) => ({
    run,
    total: formatValue(comparison.totals[r]),
    totalPct: comparison.totalPcts[r],
    segments: stages
      .filter((stage) => !stage.parts[r].missing)
      .map((stage) => ({
        stage,
        part: stage.parts[r],
        text: formatValue(stage.parts[r].value),
      }))
      .sort((a, b) => a.part.startPct - b.part.startPct),
  }));
  $: firstCount = bars[0]?.segments.length ?? 0;
  $: buttonCount = firstCount + (bars[1]?.segments.length ?? 0);
  $: tabStopIndex = Math.min(focusedIndex, Math.max(buttonCount - 1, 0));
  $: words = {
    stage: "Stage",
    change: "Change",
    total: "Total",
    none: "None",
    ...translations,
  };

  /** @param {number} index */
  function moveTo(index) {
    focusedIndex = index;
  }

  /**
   * @param {(typeof stages)[number]} stage
   * @param {number} index
   * @param {Event} originalEvent
   */
  function select(stage, index, originalEvent) {
    selected = selected === stage.id ? undefined : stage.id;
    focusedIndex = index;
    dispatch("select", {
      stage: { id: stage.id, label: stage.label },
      values: stage.parts.map(({ value }) => value),
      change: stage.change,
      originalEvent,
    });
  }
</script>

<div
  bind:this={ref}
  class:bx--viz-stage-compare={true}
  role={selectable || !ready ? "group" : undefined}
  aria-label={((selectable || !ready) && label) || undefined}
  aria-busy={loading ? "true" : undefined}
  {...$$restProps}
>
  {#if loading}
    {#each ["first", "second"] as run (run)}
      <div
        class:bx--viz-stage-compare__skeleton={true}
        class:bx--skeleton__placeholder={true}
      ></div>
    {/each}
  {:else if error}
    <div class:bx--viz-state={true} class:bx--viz-state--error={true}>
      <slot name="error">{errorText}</slot>
    </div>
  {:else if !ready}
    <div class:bx--viz-state={true}>
      <slot name="empty">{emptyText}</slot>
    </div>
  {:else}
    {#if !selectable}
      <table class:bx--visually-hidden={true}>
        {#if label}
          <caption>{label}</caption>
        {/if}
        <thead>
          <tr>
            <th scope="col">{words.stage}</th>
            {#each runs as run (run.id)}
              <th scope="col">{run.label}</th>
            {/each}
            <th scope="col">{words.change}</th>
          </tr>
        </thead>
        <tbody>
          {#each stages as stage (stage.id)}
            <tr>
              <th scope="row">{stage.label}</th>
              {#each runs as run, r (run.id)}
                <td>
                  {stage.parts[r].missing
                    ? words.none
                    : formatValue(stage.parts[r].value)}
                </td>
              {/each}
              <td>{stage.changeText}</td>
            </tr>
          {/each}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">{words.total}</th>
            {#each bars as bar (bar.run.id)}
              <td>{bar.total}</td>
            {/each}
            <td>{signed(comparison.totals[1] - comparison.totals[0])}</td>
          </tr>
        </tfoot>
      </table>
    {/if}
    <div
      class:bx--viz-stage-compare__plot={true}
      aria-hidden={selectable ? undefined : "true"}
      use:rovingButtons={{
        enabled: selectable,
        selector: ".bx--viz-stage-compare__segment",
        orientation: "grid",
        getActiveIndex: () => tabStopIndex,
        onMove: moveTo,
      }}
    >
      {#each bars as bar, r (bar.run.id)}
        <div class:bx--viz-stage-compare__name={true} title={bar.run.label}>
          <bdi>{bar.run.label}</bdi>
        </div>
        <div
          class:bx--viz-stage-compare__bar={true}
          use:pressStrip={{
            enabled: selectable,
            selector: ".bx--viz-stage-compare__segment",
            onHold: () => {},
            onPress: (index, event) =>
              select(
                bar.segments[index].stage,
                index + (r === 0 ? 0 : firstCount),
                event,
              ),
          }}
        >
          {#each bar.segments as { stage, part, text }, i (stage.id)}
            {@const index = i + (r === 0 ? 0 : firstCount)}
            <svelte:element
              this={selectable ? "button" : "span"}
              role={selectable ? "button" : undefined}
              type={selectable ? "button" : undefined}
              class:bx--viz-stage-compare__segment={true}
              class:bx--viz-stage-compare__segment--strong={stage.strong}
              class:bx--viz-stage-compare__segment--selected={selectable &&
                stage.id === selected}
              tabindex={selectable
                ? index === tabStopIndex
                  ? 0
                  : -1
                : undefined}
              aria-pressed={selectable ? stage.id === selected : undefined}
              aria-label={selectable
                ? `${bar.run.label}, ${stage.label}: ${text}, ${stage.changeText}`
                : undefined}
              title="{stage.label}: {text}, {stage.changeText}"
              style:--bx-viz-start={part.startPct}
              style:--bx-viz-pct={part.endPct - part.startPct}
              on:click={selectable
                ? (/** @type {Event} */ event) => select(stage, index, event)
                : undefined}
              on:focus={selectable ? () => moveTo(index) : undefined}
            >
              <!-- What doesn't fit wraps out of the box. The name alone then
                   takes the place of the name with its value. -->
              <span
                class:bx--viz-stage-compare__label={true}
                aria-hidden={selectable ? "true" : undefined}
              >
                <span class:bx--viz-stage-compare__full={true}>
                  <b>{stage.label}</b>
                  <bdi>{text}</bdi>
                </span>
                <span class:bx--viz-stage-compare__short={true}>
                  <span>{stage.label}</span>
                </span>
              </span>
            </svelte:element>
          {/each}
          <span
            class:bx--viz-stage-compare__total={true}
            style:--bx-viz-start={bar.totalPct}><bdi>{bar.total}</bdi></span
          >
        </div>
        <!-- Keeps room for the total at the end of the longest bar. -->
        <span class:bx--viz-stage-compare__room={true} aria-hidden="true"
          >{bar.total}</span
        >
        {#if r === 0}
          <div class:bx--viz-stage-compare__bands={true} aria-hidden="true">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none">
              {#each stages as { id, strong, parts: [top, bottom] } (id)}
                <path
                  class:bx--viz-stage-compare__band={true}
                  class:bx--viz-stage-compare__band--strong={strong}
                  d="M{top.startPct} 0H{top.endPct}L{bottom.endPct} 100H{bottom.startPct}Z"
                />
              {/each}
            </svg>
            {#each stages as { id, strong, room, changeText } (id)}
              {#if room}
                <span
                  class:bx--viz-stage-compare__change={true}
                  class:bx--viz-stage-compare__change--strong={strong}
                  style:--bx-viz-start={room.startPct}
                  style:--bx-viz-pct={room.endPct - room.startPct}
                >
                  <bdi>{changeText}</bdi>
                </span>
              {/if}
            {/each}
          </div>
        {/if}
      {/each}
    </div>
  {/if}
</div>
