<script>
  /**
   * @template [T=any]
   */

  /**
   * @event {import("./org-geometry.js").OrgItem<T> | null} hover Fires when the pointer or a key moves to another card, and with `null` when it leaves.
   * @event {import("./org-geometry.js").OrgItem<T> & { originalEvent: Event }} select Fires when a card is activated by click, Enter or Space. Requires `selectable`.
   * @event {{ id: string; collapsed: boolean }} toggle Fires when the reports of a card are folded away or shown.
   * @event {{ series: string | number; hidden: boolean }} legend:toggle Fires when a team is shown or hidden.
   */

  /**
   * @slot {{}} actions - Controls at the end of the title row, before the toolbar.
   * @slot {{}} error - What to show when `error` is `true`, such as a button to try again.
   * @slot {{}} empty - What to show without `data`.
   */

  /** @restProps {figure} */

  /**
   * Specify the people or the units, one row each.
   * @type {ReadonlyArray<T>}
   */
  export let data = [];

  /**
   * Specify how to read the id of a row: a property name or a function.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number)}
   */
  export let id;

  /**
   * Specify how to read the id of the manager. A row without one is at the
   * top.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number | null | undefined)}
   */
  export let parent;

  /**
   * Specify how to read the name. Defaults to the id.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number) | undefined}
   */
  export let label = undefined;

  /**
   * Specify how to read the second line of a card, such as a job.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number | null | undefined) | undefined}
   */
  export let sublabel = undefined;

  /**
   * Specify how to read the team, which colors the square on a card.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number | null | undefined) | undefined}
   */
  export let group = undefined;

  /** Specify the title, shown above the chart and used as its accessible name */
  export let title = "";

  /** Specify the subtitle, such as the date */
  export let subtitle = "";

  /**
   * Set to `false` to stand all reports beside each other. By default, reports
   * who lead no one stand in a column under their manager. All cards do when
   * the chart is wider than its place.
   */
  export let compact = true;

  /** Specify the width of a card, in pixels. A longer name is cut. */
  export let cardWidth = 168;

  /**
   * Specify the ids of the managers whose reports are folded away.
   * @type {ReadonlyArray<string | number>}
   */
  export let collapsed = [];

  /**
   * Set to `true` to make cards selectable. A click on a card then selects
   * it, and a click on its arrow folds its reports.
   */
  export let selectable = false;

  /**
   * Specify the id of the selected card.
   * @type {string | null}
   */
  export let selected = null;

  /**
   * Specify the colors of the teams: `"distinct"`, or one of Carbon's
   * categorical palettes.
   * @type {number | "distinct"}
   */
  export let palette = "distinct";

  /**
   * Specify a fixed color per team.
   * @type {Record<string, import("../utils/tokens.js").VizColor> | undefined}
   */
  export let colors = undefined;

  /** Set to `false` to hide the legend, which shows and hides the teams */
  export let legend = true;

  /** Specify the accessible name of the legend */
  export let legendLabel = "Teams";

  /**
   * Specify the hidden teams. The last one that shows can't be hidden.
   * @type {ReadonlyArray<string | number>}
   */
  export let hidden = [];

  /**
   * Set to `true` to show a toolbar with a data table view and downloads,
   * or pass the toolbar's own props, such as `filename` or `copy`.
   * @type {boolean | Partial<import("../Chart/ChartToolbar.svelte").ChartToolbarProps>}
   */
  export let toolbar = false;

  /**
   * Specify whether to show the chart or its data as a table.
   * @type {"chart" | "table"}
   */
  export let view = "chart";

  /**
   * Override the headers of the table and of the CSV file.
   * @type {{ label?: string; sublabel?: string; group?: string; parent?: string }}
   */
  export let headerLabels = {};

  /**
   * Set to `false` to leave out the sentences that tell a screen reader what
   * the chart shows, or pass your own words for them.
   * @type {boolean | Partial<import("../utils/describe-tree.js").OrgWords>}
   */
  export let summary = true;

  /** Set to `true` to show a skeleton while the data is on its way */
  export let loading = false;

  /** Set to `true` to show the error state instead of the data */
  export let error = false;

  /** Specify the text shown in the error state */
  export let errorText = "Could not load this chart";

  /** Specify the text shown when there is no data */
  export let emptyText = "No data";

  /**
   * Obtain a reference to the figure element.
   * @bindable readonly
   * @type {null | HTMLElement}
   */
  export let ref = null;

  import { createEventDispatcher } from "svelte";
  import { getLocaleContext } from "../../utils/locale-context.js";
  import ChartNodes from "../Chart/ChartNodes.svelte";
  import { fitLabel, labelWidth } from "../Chart/label-layout.js";
  import { toAccessor } from "../utils/accessor.js";
  import { describeTree, ORG_WORDS } from "../utils/describe-tree.js";
  import { foldTree } from "../utils/fold-tree.js";
  import {
    colorGroups,
    dropGroups,
    listGroups,
    toggleHidden,
  } from "../utils/group-legend.js";
  import { measureLabels } from "../utils/label-measure.js";
  import { getPageColors } from "../utils/page-colors.js";
  import { CARD_HEIGHT, layoutOrg, LOW_CARD_HEIGHT } from "./org-geometry.js";

  const dispatch = createEventDispatcher();
  const localeContext = getLocaleContext();
  const pageColors = getPageColors();

  const PADDING = 12;
  /** A square and the room after it. */
  const SWATCH = 16;
  /** From the end of a card to the middle of its arrow, and to its count. */
  const TO_ARROW = 14;
  const TO_COUNT = 24;
  /** From the middle of a card to its first and its second line. */
  const TO_LINE = 9;

  /** The height to leave room for while there is no data. */
  const PLACEHOLDER = 240;

  let measured = 0;
  /** @type {import("../utils/label-measure.js").LabelMeasure} */
  let nameWidth = (text) => labelWidth(text, 7.5);
  /** @type {import("../utils/label-measure.js").LabelMeasure} */
  let widthOf = labelWidth;

  $: labelOf = toAccessor(label ?? id);
  $: sublabelOf = sublabel === undefined ? () => "" : toAccessor(sublabel);
  $: groupOf = group === undefined ? () => "" : toAccessor(group);
  $: nameOf = (
    /** @type {import("../utils/fold-tree.js").FoldNode<T>} */ node,
  ) => String(labelOf(node.row, node.index));
  $: lineOf = (
    /** @type {import("../utils/fold-tree.js").FoldNode<T>} */ { row, index },
  ) => ({
    job: String(sublabelOf(row, index) ?? ""),
    team: String(groupOf(row, index) ?? ""),
  });
  $: teams = listGroups(data, groupOf);
  $: teamColors = colorGroups(teams, palette, { ...$pageColors, ...colors });
  $: hiddenKeys = new Set(hidden.map(String));
  $: read = { id: toAccessor(id), parent: toAccessor(parent) };
  $: rows = dropGroups(data, groupOf, hiddenKeys, read);
  $: all = foldTree(rows, { ...read, collapsed: [] });
  $: nodes =
    collapsed.length > 0 ? foldTree(rows, { ...read, collapsed }) : all;
  $: cardHeight = sublabel === undefined ? LOW_CARD_HEIGHT : CARD_HEIGHT;
  // Depends on the data, the size and what is folded, so hover never places
  // the cards again.
  $: org = layoutOrg(nodes, {
    cardWidth,
    cardHeight,
    room: measured || 640,
    compact,
  });
  $: words = { ...ORG_WORDS, ...(typeof summary === "object" && summary) };
  $: described = describeTree(all, nameOf, words, $localeContext.locale);
  $: headers = {
    label: "Name",
    sublabel: "Job",
    group: "Team",
    parent: "Reports to",
    ...headerLabels,
  };
  $: cards = nodes.map((node) => {
    const name = nameOf(node);
    const { job, team } = lineOf(node);
    const color = teamColors.get(team);
    const count = node.count > 0 ? String(node.count) : "";
    const room =
      cardWidth -
      PADDING -
      (count ? TO_COUNT + widthOf(count) + PADDING / 2 : PADDING);
    // The square stands before the job, or before the name without one.
    const isLow = sublabel === undefined;
    const text = {
      name: fitLabel(name, room - (isLow && color ? SWATCH : 0), nameWidth),
      job: fitLabel(job, room - (color ? SWATCH : 0), widthOf),
    };
    const manager = node.parent && nameOf(node.parent);
    return {
      id: node.id,
      parentId: node.parent && node.parent.id,
      count: node.count,
      isFolded: node.isFolded,
      color,
      text,
      stop: [
        name,
        job,
        team,
        manager ? words.reportsTo(manager) : "",
        node.count > 0 ? words.reports(node.count, $localeContext.locale) : "",
      ].filter(Boolean),
      whole:
        text.name === name && text.job === job
          ? undefined
          : {
              title: name,
              rows: job ? [{ label: headers.sublabel, value: job }] : [],
            },
    };
  });
  $: columns = [
    headers.label,
    ...(sublabel === undefined ? [] : [headers.sublabel]),
    ...(group === undefined ? [] : [headers.group]),
    headers.parent,
  ];
  $: lines = all.map((node) => {
    const { job, team } = lineOf(node);
    return [
      nameOf(node),
      ...(sublabel === undefined ? [] : [job]),
      ...(group === undefined ? [] : [team]),
      node.parent ? nameOf(node.parent) : "",
    ];
  });

  /** @param {number} index */
  function itemOf(index) {
    const node = nodes[index];
    const { job, team } = lineOf(node);
    return {
      id: node.id,
      label: nameOf(node),
      sublabel: job,
      group: team,
      parent: node.parent && node.parent.id,
      depth: node.depth,
      count: node.count,
      datum: node.row,
      index: data.indexOf(node.row),
    };
  }

  /**
   * @param {string} key
   * @param {boolean} isolate
   */
  function toggleTeam(key, isolate) {
    const next = toggleHidden(teams, hidden, key, isolate);
    hidden = next.hidden;
    for (const change of next.changes) dispatch("legend:toggle", change);
  }
</script>

<ChartNodes
  bind:ref
  bind:view
  bind:collapsed
  bind:selected
  nodes={cards}
  {title}
  {subtitle}
  {toolbar}
  {loading}
  {error}
  {errorText}
  {emptyText}
  empty={nodes.length === 0}
  width={org.width}
  height={nodes.length > 0 ? org.height : PLACEHOLDER}
  {selectable}
  {words}
  size={described.size}
  summary={summary ? described.summary : ""}
  groups={legend && teams.length > 0
    ? teams.map((key) => ({
        key,
        label: key,
        color: teamColors.get(key) ?? "",
        hidden: hiddenKeys.has(key),
      }))
    : null}
  groupsLabel={legendLabel}
  table={() => ({
    columns,
    textColumns: columns.length,
    rows: lines.map(([name, ...cells], i) => ({ key: all[i].id, name, cells })),
  })}
  read={() => ({ columns, rows: lines })}
  {...$$restProps}
  on:resize={({ detail }) => {
    measured = detail.width;
  }}
  on:hover={({ detail: { index } }) =>
    dispatch("hover", index < 0 ? null : itemOf(index))}
  on:select={({ detail: { index, originalEvent } }) =>
    dispatch("select", { ...itemOf(index), originalEvent })}
  on:fold={({ detail }) => dispatch("toggle", detail)}
  on:toggle={({ detail: { key, isolate } }) => toggleTeam(String(key), isolate)}
  let:active
  let:setActive
  let:press
  let:fold
>
  <text
    class:bx--viz-org__name={true}
    use:measureLabels={(measure) => (nameWidth = measure)}
  />
  <text
    class:bx--viz-org__job={true}
    use:measureLabels={(measure) => (widthOf = measure)}
  />
  {#each org.links as { id: key, d } (key)}
    <path class:bx--viz-org__link={true} {d} />
  {/each}
  <!-- Again on top, as links share a part of their way. -->
  {#each org.links.filter( ({ id: key, parentId }) => [key, parentId].includes(cards[active]?.id ?? "") ) as { id: key, d } (key)}
    <path
      class:bx--viz-org__link={true}
      class:bx--viz-org__link--active={true}
      {d}
    />
  {/each}
  {#each cards as { id: key, count, isFolded, color, text }, index (key)}
    {@const { x, y } = org.spots[index]}
    {@const isSelected = selectable && key === selected}
    {@const line = isSelected ? 2 : 1}
    {@const middle = cardHeight / 2}
    {@const start = PADDING + (color ? SWATCH : 0)}
    <!-- svelte-ignore a11y-click-events-have-key-events -->
    <!-- svelte-ignore a11y-no-static-element-interactions -->
    <g
      class:bx--viz-org__node={true}
      class:bx--viz-org__node--active={index === active}
      class:bx--viz-org__node--selected={isSelected}
      class:bx--viz-org__node--pressable={selectable || count > 0}
      data-active={index === active ? "" : undefined}
      transform="translate({x} {y})"
      on:mouseenter={() => setActive(index)}
      on:mouseleave={() => setActive(-1)}
      on:click={(event) => press(index, event)}
    >
      <rect
        class:bx--viz-org__card={true}
        x={line / 2}
        y={line / 2}
        width={cardWidth - line}
        height={cardHeight - line}
      />
      {#if color}
        <rect
          class:bx--viz-org__swatch={true}
          style:--bx-viz-color={color}
          x={PADDING}
          y={middle + (sublabel === undefined ? 0 : TO_LINE) - 4}
          width="8"
          height="8"
        />
      {/if}
      {#if sublabel === undefined}
        <text class:bx--viz-org__name={true} x={start} y={middle} dy="0.32em"
          >{text.name}</text
        >
      {:else}
        <text
          class:bx--viz-org__name={true}
          x={PADDING}
          y={middle - TO_LINE}
          dy="0.32em">{text.name}</text
        >
        <text
          class:bx--viz-org__job={true}
          x={start}
          y={middle + TO_LINE}
          dy="0.32em">{text.job}</text
        >
      {/if}
      {#if count > 0}
        {@const width = TO_COUNT + widthOf(String(count)) + PADDING / 2}
        <!-- svelte-ignore a11y-click-events-have-key-events -->
        <!-- svelte-ignore a11y-no-static-element-interactions -->
        <g
          class:bx--viz-org__fold={true}
          transform="translate({cardWidth} {middle})"
          on:click|stopPropagation={() => fold(index)}
        >
          <rect
            class:bx--viz-org__target={true}
            x={-width}
            y={line - middle}
            width={width - line}
            height={cardHeight - 2 * line}
          />
          <text
            class:bx--viz-org__count={true}
            x={-TO_COUNT}
            dy="0.32em"
            text-anchor="end">{count}</text
          >
          <path
            class:bx--viz-org__arrow={true}
            transform="translate({-TO_ARROW} 0)"
            d={isFolded ? "M-2,-4L2,0L-2,4" : "M-4,-2L0,2L4,-2"}
          />
        </g>
      {/if}
    </g>
  {/each}
  <svelte:fragment slot="actions"><slot name="actions" /></svelte:fragment>
  <svelte:fragment slot="empty">
    <slot name="empty">{emptyText}</slot>
  </svelte:fragment>
  <svelte:fragment slot="error">
    <slot name="error">{errorText}</slot>
  </svelte:fragment>
</ChartNodes>
