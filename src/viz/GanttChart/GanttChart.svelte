<script>
  /**
   * @template [T=any]
   */

  /**
   * @event {{ id: string; label: string; group: string; from: number | null; to: number | null; duration: number | null; progress: number | null; state: "done" | "running" | "planned" | "late"; daysLate: number; waitsFor: string[]; datum: T; index: number } | null} hover Fires when the pointer or the focus enters a task, and with `null` when it leaves.
   * @event {{ id: string; label: string; group: string; from: number | null; to: number | null; duration: number | null; progress: number | null; state: "done" | "running" | "planned" | "late"; daysLate: number; waitsFor: string[]; datum: T; index: number; originalEvent: Event }} select Fires when a task is activated by click, Enter, or Space. Requires `selectable`.
   */

  /** @typedef {import("../utils/side-columns.js").SideColumn} GanttColumn */

  /** @typedef {import("../utils/closed-time.js").ClosedTime} ClosedTime */

  /**
   * @slot {{ task: { id: string; label: string; group: string; from: number | null; to: number | null; duration: number | null; progress: number | null; state: "done" | "running" | "planned" | "late"; daysLate: number; waitsFor: string[]; datum: T; index: number }; column: GanttColumn; value: any; formattedValue: string }} cell
   */

  /** @restProps {figure} */

  /**
   * Specify the tasks, one entry for each row.
   * @type {ReadonlyArray<T>}
   */
  export let data = [];

  /**
   * Specify how to read when a task starts: a `Date`, a timestamp, or an ISO
   * date string.
   * @type {(keyof T & string) | ((row: T, index: number) => Date | number | string | null | undefined)}
   */
  export let start;

  /**
   * Specify how to read when a task ends. A day without a time counts to its
   * end. A task that starts and ends on the same day is a diamond, and one
   * without a start or an end has no bar.
   * @type {(keyof T & string) | ((row: T, index: number) => Date | number | string | null | undefined)}
   */
  export let end;

  /**
   * Specify how to read the id of a task, which `dependsOn` refers to.
   * Defaults to its index.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number) | undefined}
   */
  export let id = undefined;

  /**
   * Specify how to read the name of a task. Defaults to its id.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number) | undefined}
   */
  export let label = undefined;

  /**
   * Specify how to read the workstream of a task. Its name is above its
   * tasks.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number) | undefined}
   */
  export let group = undefined;

  /**
   * Specify how to read how much of a task is done, from 0 to 1.
   * @type {(keyof T & string) | ((row: T, index: number) => number | null | undefined) | undefined}
   */
  export let progress = undefined;

  /**
   * Specify how to read the id, or the ids, of the tasks that have to be over
   * before a task starts.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number | ReadonlyArray<string | number> | null | undefined) | undefined}
   */
  export let dependsOn = undefined;

  /**
   * Specify the current time, which gets a line. With `progress`, a task that
   * should be done by then is late.
   * @type {Date | number | string | undefined}
   */
  export let today = undefined;

  /**
   * Specify the time that is shown. Defaults to whole days around all tasks.
   * @type {readonly [Date | number | string, Date | number | string] | undefined}
   */
  export let domain = undefined;

  /** Set to `true` to read dates and place ticks in UTC, not in local time */
  export let utc = false;

  /**
   * Specify columns to write beside the bars, such as who does a task. `key`
   * names the field of the data to read, and `place: "start"` puts a column
   * before the bars. In a chart below 480 pixels, they are in the tooltip.
   * @type {ReadonlyArray<GanttColumn>}
   */
  export let columns = [];

  /**
   * Specify the time in which nobody works, such as weekends: a band behind
   * all rows. A day without a time counts to its end.
   * @type {ReadonlyArray<ClosedTime>}
   */
  export let closed = [];

  /**
   * Specify the tasks or the workstreams that matter, a task as its id or its
   * name. The bars of the rest turn gray.
   * @type {ReadonlyArray<string | number> | undefined}
   */
  export let highlight = undefined;

  /** Specify the title, shown above the chart and used as its accessible name */
  export let title = "";

  /** Specify the subtitle */
  export let subtitle = "";

  /** Specify the height of a row, in pixels */
  export let rowHeight = 28;

  /**
   * Specify the room for the names, in pixels. Defaults to the longest name,
   * and to 40% of the width at most. In a chart below 480 pixels, the names
   * are above the bars.
   * @type {number | undefined}
   */
  export let labelWidth = undefined;

  /** Set to `false` to hide the legend, which names the states in the plan */
  export let legend = true;

  /**
   * Override the words of the chart, such as the names of the states.
   * @type {Partial<import("./gantt-words.js").GanttWords>}
   */
  export let words = {};

  /** Set to `true` to make tasks selectable */
  export let selectable = false;

  /**
   * Specify the id of the selected task.
   * @type {string | number | null}
   */
  export let selected = null;

  /**
   * Set to `true` to show a toolbar with a data table view and a download,
   * or pass the toolbar's own props, such as `filename` or `copy`.
   * @type {boolean | Partial<import("../Chart/ChartToolbar.svelte").ChartToolbarProps>}
   */
  export let toolbar = false;

  /**
   * Specify whether to show the chart or its data as a table.
   * @type {"chart" | "table"}
   */
  export let view = "chart";

  /** Specify the number of rows to hold the place of before there is data */
  export let placeholderRows = 4;

  /** Set to `true` to show a skeleton while the data is on its way */
  export let loading = false;

  /** Set to `true` to show the error state instead of the data */
  export let error = false;

  /** Specify the text shown in the error state */
  export let errorText = "Could not load this chart";

  /** Specify the text shown when there is no data */
  export let emptyText = "No data";

  /**
   * Specify the locale.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /**
   * Obtain a reference to the figure element.
   * @bindable readonly
   * @type {null | HTMLElement}
   */
  export let ref = null;

  import { createEventDispatcher } from "svelte";
  import { useId } from "../../utils/id-scope.js";
  import { getDateTimeFormatter } from "../../utils/intl-formatter-cache.js";
  import { getLocaleContext } from "../../utils/locale-context.js";
  import { overflowTitle } from "../../utils/overflow-title.js";
  import ChartFrame from "../Chart/ChartFrame.svelte";
  import { labelWidth as textWidth } from "../Chart/label-layout.js";
  import { toAccessor } from "../utils/accessor.js";
  import { closedBands, hasRoomForName } from "../utils/closed-time.js";
  import { formatDuration, formatPercent } from "../utils/format-compact.js";
  import { rovingButtons } from "../utils/roving-buttons.js";
  import { scrollRegion } from "../utils/scroll-region.js";
  import {
    guessTime,
    measureCell,
    readCell,
    writeCell,
  } from "../utils/side-columns.js";
  import { toTime } from "../utils/time-value.js";
  import { placePlan, planTicks, readPlan } from "./gantt-geometry.js";
  import { GANTT_WORDS } from "./gantt-words.js";

  const localeContext = getLocaleContext();

  const dispatch = createEventDispatcher();
  const closedId = useId("ccs-viz-closed");
  const NARROW = 480;
  /** Where the plot of a `Chart` ends too, so the times line up. */
  const END = 16;
  const AXIS = 44;
  const BAR = 16;
  const GROUP = 32;
  /** Between a name and the bars, and around the text of a late task. */
  const GAP = 16;
  const DAY = 86_400_000;
  /** In a cell of the table without a value. */
  const NONE = "–";
  const STATES = /** @type {const} */ (["done", "running", "planned", "late"]);
  /** @type {Record<typeof STATES[number], { color: string; shape?: import("../utils/state-shape.js").StateShape }>} */
  const LOOKS = {
    done: { color: "var(--cds-viz-muted)" },
    running: { color: "var(--cds-viz-interactive)", shape: "half" },
    planned: { color: "var(--cds-viz-interactive)", shape: "outline" },
    late: { color: "var(--cds-viz-error)" },
  };

  let measured = 0;
  let focusedId = "";
  /** The cells of the bars, once they are drawn. @type {{ start: number; size: number; row: number } | null} */
  let bars = null;
  let scrolled = 0;
  /** The task under the pointer or the keys. @type {string | null} */
  let activeId = null;

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: texts = { ...GANTT_WORDS, ...words };
  $: now = today === undefined ? undefined : toTime(today, utc);
  // What a hover changes isn't read here, so it never lays out again.
  $: plan = readPlan(
    data,
    {
      id: id && toAccessor(id),
      label: label && toAccessor(label),
      group: group && toAccessor(group),
      start: toAccessor(start),
      end: toAccessor(end),
      progress: progress && toAccessor(progress),
      dependsOn: dependsOn && toAccessor(dependsOn),
    },
    { today: now, domain, utc },
  );
  $: ready = !loading && !error && plan.tasks.length > 0;
  $: width = measured || 720;
  $: isNarrow = width < NARROW;
  $: side = isNarrow
    ? 0
    : (labelWidth ??
      Math.min(
        width * 0.4,
        Math.max(
          columns.length > 0 ? textWidth(texts.task) + GAP : 0,
          ...plan.tasks.map((task) => textWidth(task.label) + GAP),
          ...plan.groups.map(({ key }) => textWidth(key) + GAP),
        ),
      ));
  $: before = columns.filter(({ place }) => place === "start");
  $: after = columns.filter(({ place }) => place !== "start");
  $: hasColumns = columns.length > 0 && !isNarrow;
  $: guessed = hasColumns
    ? guessTime({
        columns,
        rows: plan.tasks.map(({ datum }) => datum),
        side,
        width,
        end: END,
        locale: effectiveLocale,
      })
    : { start: side, size: Math.max(40, width - side - END) };
  $: plotStart = hasColumns && bars ? bars.start : guessed.start;
  $: plotWidth = hasColumns && bars ? bars.size - END : guessed.size;
  $: isScrolling = hasColumns && bars !== null && bars.row > width + 1;
  $: rowSize = isNarrow ? rowHeight + BAR : rowHeight;
  $: barTop = isNarrow ? rowSize - BAR - 4 : (rowSize - BAR) / 2;
  $: placed = placePlan(plan, {
    width: plotWidth,
    rowHeight: rowSize,
    groupHeight: GROUP,
    barTop,
  });
  $: marked = markedTasks(plan.tasks, highlight);
  $: byGroup = plan.groups.map(({ key }) => ({
    key,
    tasks: placed.tasks.filter((task) => task.group === key),
  }));
  $: hasAxis =
    domain !== undefined || plan.tasks.some(({ hasDates }) => hasDates);
  $: ticks = hasAxis
    ? planTicks(plan.domain, plotWidth, { locale: effectiveLocale, utc })
    : [];
  $: todayAt =
    now === undefined || now < plan.domain[0] || now > plan.domain[1]
      ? null
      : ((now - plan.domain[0]) / (plan.domain[1] - plan.domain[0])) * 100;
  $: isTodayBefore =
    todayAt !== null && (1 - todayAt / 100) * plotWidth + END < flagSize;
  $: flagSize = textWidth(texts.today) + 8;
  $: flagEnd =
    ((todayAt ?? 0) / 100) * plotWidth + (isTodayBefore ? 0 : flagSize);
  $: flag =
    todayAt === null
      ? null
      : /** @type {const} */ ([flagEnd - flagSize, flagEnd]);
  $: allBands = closedBands(closed, plan.domain, utc);
  $: bands = allBands
    .filter(({ label: name }) => name || !isNarrow)
    .map((band) => ({
      ...band,
      hasName: hasRoomForName(band, plotWidth, flag),
    }));
  $: drawnNames = bands.flatMap((band) => (band.hasName ? [band.label] : []));
  $: listedBands = [...new Set(bands.map((band) => band.label))].filter(
    (name) => name && !drawnNames.includes(name),
  );
  $: tabStop = Math.max(
    0,
    [focusedId, String(selected)]
      .map((key) => placed.tasks.findIndex((task) => task.id === key))
      .find((index) => index >= 0) ?? 0,
  );
  $: shownStates = STATES.filter((state) =>
    placed.tasks.some((task) => task.hasDates && task.state === state),
  );
  $: names = new Map(plan.tasks.map((task) => [task.id, task.label]));
  $: active = placed.tasks.find((task) => task.id === activeId) ?? null;
  // A task with what it waits for, and what waits for it.
  $: near = active
    ? new Set([
        active.id,
        ...placed.links.flatMap(({ from, to }) =>
          from === activeId || to === activeId ? [from, to] : [],
        ),
      ])
    : null;
  // Two links to one task share an end. The red one is on top there, and those
  // of the active task are above all others.
  $: links = placed.links
    .map((link) => ({
      ...link,
      isNear: link.from === activeId || link.to === activeId,
      isRed:
        link.isEarly &&
        (marked.size === 0 || marked.has(link.from) || marked.has(link.to)),
    }))
    .sort(
      (a, b) =>
        Number(a.isNear) - Number(b.isNear) ||
        Number(a.isRed) - Number(b.isRed),
    );

  $: isShort = plan.domain[1] - plan.domain[0] < 2 * DAY;
  $: dateFormat = getDateTimeFormatter(effectiveLocale, {
    month: "short",
    day: "numeric",
    ...(isShort && {
      hour: "numeric",
      minute: "numeric",
    }),
    ...(utc && { timeZone: "UTC" }),
  });
  $: closedText = allBands
    .filter((band) => band.label)
    .map(
      ({ label: name, from, last }) =>
        `${name}, ${dateFormat.formatRange(from, last)}`,
    )
    .join("; ");
  $: write = {
    /** @param {typeof placed.tasks[number]} task */
    dates: ({ hasDates, from, last, isPoint }) => {
      if (!hasDates) return texts.noDates;
      return isPoint
        ? dateFormat.format(from)
        : dateFormat.formatRange(from, last);
    },
    /** @param {typeof placed.tasks[number]} task */
    state: ({ state, daysLate }) =>
      state === "late" ? texts.lateBy(daysLate) : texts[state],
    /** @param {typeof placed.tasks[number]} task */
    share: ({ progress: share }) =>
      share !== null && share > 0 && share < 1
        ? formatPercent(share, { locale: effectiveLocale, digits: 0 })
        : "",
    /** @param {typeof placed.tasks[number]} task */
    waitsFor: ({ waitsFor }) =>
      waitsFor.map((each) => names.get(each) ?? each).join(", "),
    // With "; ", as "a, b, not over yet" doesn't say of which.
    /** @param {typeof placed.tasks[number]} task */
    waitsHow: ({ waitsFor, tooSoon }) =>
      waitsFor
        .map((each) => {
          const name = names.get(each) ?? each;
          return tooSoon.includes(each) ? texts.notOver(name) : name;
        })
        .join(tooSoon.length > 0 ? "; " : ", "),
  };
  $: describe = (/** @type {typeof placed.tasks[number]} */ task) =>
    [
      write.dates(task),
      write.state(task),
      write.share(task),
      task.waitsFor.length > 0 && `${texts.waitsFor} ${write.waitsHow(task)}`,
    ]
      .filter(Boolean)
      .join(", ");
  $: tip = active && {
    x: tipShare(active.left, plotStart, plotWidth, scrolled, width),
    y: /** @type {[number, number]} */ ([
      AXIS + active.y + barTop,
      AXIS + active.y + barTop + BAR,
    ]),
    title: active.label,
    rows: [
      { label: write.state(active), value: write.share(active) },
      {
        label: write.dates(active),
        value:
          active.isPoint || !active.hasDates
            ? ""
            : formatDuration(active.duration, {
                locale: effectiveLocale,
                largest: 1,
              }),
      },
      ...(active.waitsFor.length > 0
        ? [{ label: texts.waitsFor, value: write.waitsHow(active) }]
        : []),
      ...(isNarrow ? columns : [])
        .map((column) => ({
          label: column.header,
          value: writeCell(
            column,
            readCell(column, active.datum),
            effectiveLocale,
          ),
        }))
        .filter(({ value }) => value),
    ],
  };
  $: heads = [
    texts.task,
    ...(group === undefined ? [] : [texts.group]),
    texts.start,
    texts.end,
    texts.state,
    ...(progress === undefined ? [] : [texts.progress]),
    ...(dependsOn === undefined ? [] : [texts.waitsFor]),
    ...columns.map(({ header }) => header),
  ];
  // With the year, which the axis has only once.
  $: longDate = getDateTimeFormatter(effectiveLocale, {
    dateStyle: "medium",
    ...(isShort && { timeStyle: "short" }),
    ...(utc && { timeZone: "UTC" }),
  });
  $: writeTable = () => ({
    columns: heads,
    textColumns: [
      true,
      ...(group === undefined ? [] : [true]),
      true,
      true,
      true,
      ...(progress === undefined ? [] : [false]),
      ...(dependsOn === undefined ? [] : [true]),
      ...columns.map(({ align }) => align !== "end"),
    ],
    rows: placed.tasks.map((task) => ({
      key: task.id,
      name: task.label,
      cells: [
        ...(group === undefined ? [] : [task.group]),
        task.hasDates ? longDate.format(task.from) : NONE,
        task.hasDates ? longDate.format(task.last) : NONE,
        write.state(task),
        ...(progress === undefined
          ? []
          : [
              task.progress === null
                ? NONE
                : formatPercent(task.progress, {
                    locale: effectiveLocale,
                    digits: 0,
                  }),
            ]),
        ...(dependsOn === undefined ? [] : [write.waitsFor(task) || NONE]),
        ...columns.map(
          (column) =>
            writeCell(column, readCell(column, task.datum), effectiveLocale) ||
            NONE,
        ),
      ],
    })),
  });
  $: readRows = () => ({
    columns: heads,
    rows: placed.tasks.map((task) => [
      task.label,
      ...(group === undefined ? [] : [task.group]),
      task.hasDates ? new Date(task.from).toISOString() : "",
      task.hasDates ? new Date(task.last).toISOString() : "",
      write.state(task),
      ...(progress === undefined ? [] : [task.progress]),
      ...(dependsOn === undefined ? [] : [write.waitsFor(task)]),
      ...columns.map((column) => readCell(column, task.datum) ?? ""),
    ]),
  });

  /**
   * Where the tooltip points, as a share of what is in view.
   * @param {number} left
   * @param {number} start
   * @param {number} size
   * @param {number} scrolled
   * @param {number} width
   */
  function tipShare(left, start, size, scrolled, width) {
    const at = start + (left / 100) * size - scrolled;
    return Math.max(0, Math.min(1, at / width));
  }

  /**
   * Where the text of a late task has room: after its stripes, before its
   * bar, or nowhere, as in a plan of one long task.
   * @param {typeof placed.tasks[number]} task
   * @param {string} text
   * @param {number} room
   */
  function lateSide({ left, over }, text, room) {
    const needed = textWidth(text) + GAP;
    if ((1 - over / 100) * room + END >= needed) return "after";
    return (left / 100) * room >= needed ? "before" : null;
  }

  /**
   * The ids of the tasks that are named. None for a typo.
   * @param {ReadonlyArray<{ id: string; label: string; group: string }>} tasks
   * @param {typeof highlight} names
   */
  function markedTasks(tasks, names) {
    const wanted = new Set((names ?? []).map(String));
    return new Set(
      tasks
        .filter((task) =>
          [task.id, task.label, task.group].some((name) => wanted.has(name)),
        )
        .map((task) => task.id),
    );
  }

  /** @param {typeof placed.tasks[number]} task */
  function detailOf(task) {
    const { hasDates, state, daysLate, waitsFor, datum, index } = task;
    return {
      id: task.id,
      label: task.label,
      group: task.group,
      from: hasDates ? task.from : null,
      to: hasDates ? task.to : null,
      duration: hasDates ? task.duration : null,
      progress: task.progress,
      state,
      daysLate,
      waitsFor,
      datum,
      index,
    };
  }

  /** @param {typeof placed.tasks[number]} task */
  function enter(task) {
    if (activeId === task.id) return;
    activeId = task.id;
    dispatch("hover", detailOf(task));
  }

  function leave() {
    if (activeId === null) return;
    activeId = null;
    dispatch("hover", null);
  }

  /**
   * Leaves a dialog around the chart open while the tooltip shows.
   * @param {KeyboardEvent} event
   */
  function onKeydown(event) {
    if (event.key !== "Escape" || activeId === null) return;
    event.stopPropagation();
    leave();
  }

  /**
   * @param {typeof placed.tasks[number]} task
   * @param {Event} originalEvent
   */
  function select(task, originalEvent) {
    selected = String(selected) === task.id ? null : task.id;
    focusedId = task.id;
    dispatch("select", { ...detailOf(task), originalEvent });
  }
</script>

<ChartFrame
  bind:ref
  bind:view
  drawn={false}
  {title}
  {subtitle}
  {toolbar}
  {loading}
  {error}
  empty={plan.tasks.length === 0}
  height={ready ? 0 : AXIS + placeholderRows * rowSize}
  {tip}
  table={writeTable}
  read={readRows}
  legend={legend && ready
    ? [
        ...(shownStates.length > 1 ? shownStates : []).map((state) => ({
          label: texts[state],
          ...LOOKS[state],
        })),
        ...listedBands.map((name) => ({
          label: name,
          color: "",
          shape: /** @type {const} */ ("closed"),
        })),
      ]
    : []}
  {...$$restProps}
  on:resize={({ detail: next }) => (measured = next.width)}
>
  <!-- Time runs left to right in every direction, as in Chart. -->
  <div
    class:bx--viz-gantt={true}
    class:bx--viz-gantt--narrow={isNarrow}
    class:bx--viz-gantt--columns={columns.length > 0}
    class:bx--viz-gantt--beside={hasColumns}
    class:bx--viz-gantt--scrolls={isScrolling}
    dir="ltr"
    use:scrollRegion={{ enabled: isScrolling, label: title }}
    on:scroll={(event) => {
      scrolled = event.currentTarget.scrollLeft;
    }}
    style:--bx-viz-side="{plotStart}px"
    style:--bx-viz-plot="{plotWidth}px"
    style:--bx-viz-name="{isNarrow ? plotWidth : side - GAP}px"
    style:--bx-viz-row="{rowSize}px"
    style:--bx-viz-bar-top="{barTop}px"
  >
    {#if closedText}
      <p id={closedId} class:bx--visually-hidden={true}>{closedText}</p>
    {/if}
    <div class:bx--viz-gantt__back={true} aria-hidden="true">
      {#each bands as { key, left, size } (key)}
        <span
          class:bx--viz-gantt__closed={true}
          style:left="{left}%"
          style:width="{size}%"
        ></span>
      {/each}
      {#each ticks as { value, at, label: name } (value)}
        <span class:bx--viz-gantt__tick={true} style:left="{at}%">{name}</span>
      {/each}
      {#each bands as { key, left, label: name, hasName } (key)}
        {#if hasName}
          <span class:bx--viz-gantt__closed-name={true} style:left="{left}%"
            ><bdi>{name}</bdi></span
          >
        {/if}
      {/each}
      {#if todayAt !== null}
        <span class:bx--viz-gantt__today={true} style:left="{todayAt}%">
          <span
            class:bx--viz-gantt__flag={true}
            class:bx--viz-gantt__flag--before={isTodayBefore}
            >{texts.today}</span
          >
        </span>
      {/if}
      <svg
        class:bx--viz-gantt__links={true}
        width={plotWidth}
        height={placed.height}
      >
        {#each links as link (link.id)}
          <g
            class:bx--viz-gantt__link={true}
            class:bx--viz-gantt__link--near={link.isNear}
            class:bx--viz-gantt__link--early={link.isRed}
            class:bx--viz-gantt__faded={active !== null && !link.isNear}
          >
            <path class:bx--viz-gantt__line={true} d={link.line} />
            <path class:bx--viz-gantt__head={true} d={link.head} />
          </g>
        {/each}
      </svg>
    </div>
    <table
      class:bx--viz-gantt__table={true}
      aria-label={title || undefined}
      aria-describedby={closedText ? closedId : undefined}
      use:rovingButtons={{
        enabled: selectable,
        selector: ".bx--viz-gantt__button",
        orientation: "both",
        getActiveIndex: () => tabStop,
        onMove: (index) => {
          focusedId = placed.tasks[index].id;
        },
      }}
    >
      <colgroup>
        <col style:width="{side}px" />
        <col />
      </colgroup>
      <thead class:bx--visually-hidden={!hasColumns}>
        <tr>
          <th scope="col" class:bx--viz-gantt__header={true}>{texts.task}</th>
          {#each before as { key, header, align } (key)}
            <th
              scope="col"
              class:bx--viz-gantt__header={true}
              class:bx--viz-gantt__header--end={align === "end"}
              ><bdi>{header}</bdi></th
            >
          {/each}
          <th
            scope="col"
            class:bx--viz-gantt__header={true}
            use:measureCell={(place) => {
              bars = place;
            }}><span class:bx--visually-hidden={true}>{texts.dates}</span></th
          >
          {#each after as { key, header, align } (key)}
            <th
              scope="col"
              class:bx--viz-gantt__header={true}
              class:bx--viz-gantt__header--end={align === "end"}
              class:bx--viz-gantt__header--after={true}><bdi>{header}</bdi></th
            >
          {/each}
        </tr>
      </thead>
      {#each byGroup as { key, tasks } (key)}
        <tbody>
          {#if key}
            <tr class:bx--viz-gantt__group={true}>
              <th
                class:bx--viz-gantt__heading={true}
                scope="rowgroup"
                colspan={2 + before.length + after.length}><bdi>{key}</bdi></th
              >
            </tr>
          {/if}
          {#each tasks as task (task.id)}
            {@const isSelected = selectable && String(selected) === task.id}
            {@const lateText =
              task.state === "late" ? texts.lateBy(task.daysLate) : ""}
            {@const late = lateText && lateSide(task, lateText, plotWidth)}
            <tr
              class:bx--viz-gantt__task={true}
              class:bx--viz-gantt__task--done={task.state === "done"}
              class:bx--viz-gantt__task--late={task.state === "late"}
              class:bx--viz-gantt__task--marked={marked.has(task.id)}
              class:bx--viz-gantt__task--context={marked.size > 0 &&
                !marked.has(task.id)}
              class:bx--viz-gantt__task--selected={isSelected}
              class:bx--viz-gantt__faded={near !== null && !near.has(task.id)}
              on:mouseenter={() => enter(task)}
              on:mouseleave={leave}
            >
              <th class:bx--viz-gantt__side={true} scope="row">
                <span class:bx--viz-gantt__name={true} use:overflowTitle
                  ><bdi>{task.label}</bdi></span
                >
              </th>
              {#each before as column (column.key)}
                {@const value = readCell(column, task.datum)}
                {@const formattedValue = writeCell(
                  column,
                  value,
                  effectiveLocale,
                )}
                <td
                  class:bx--viz-gantt__column={true}
                  class:bx--viz-gantt__column--end={column.align === "end"}
                >
                  {#if isNarrow}
                    <span class:bx--visually-hidden={true}
                      >{formattedValue}</span
                    >
                  {:else}
                    <div class:bx--viz-gantt__value={true}>
                      <slot
                        name="cell"
                        task={detailOf(task)}
                        {column}
                        {value}
                        {formattedValue}><bdi>{formattedValue}</bdi></slot
                      >
                    </div>
                  {/if}
                </td>
              {/each}
              <td class:bx--viz-gantt__cell={true}>
                <div class:bx--viz-gantt__track={true}>
                  {#if !task.isOut}
                    {#if task.over > task.right}
                      <span
                        class:bx--viz-gantt__over={true}
                        style:left="{task.right}%"
                        style:width="{task.over - task.right}%"
                      ></span>
                    {/if}
                    {#if task.isPoint}
                      <span
                        class:bx--viz-gantt__point={true}
                        style:left="{task.left}%"
                      ></span>
                    {:else}
                      <span
                        class:bx--viz-gantt__bar={true}
                        style:left="{task.left}%"
                        style:width="{task.right - task.left}%"
                      >
                        <span
                          class:bx--viz-gantt__part={true}
                          style:width="{(task.progress ?? 0) * 100}%"
                        ></span>
                      </span>
                    {/if}
                    {#if late}
                      <span
                        class:bx--viz-gantt__late={true}
                        class:bx--viz-gantt__late--before={late === "before"}
                        style:left="{late === 'before'
                          ? task.left
                          : task.over}%"
                        aria-hidden="true">{lateText}</span
                      >
                    {/if}
                  {/if}
                  {#if selectable}
                    <button
                      type="button"
                      class:bx--viz-gantt__button={true}
                      class:bx--viz-gantt__button--point={task.isPoint}
                      style:left="{task.left}%"
                      style:width="{task.over - task.left}%"
                      tabindex={placed.tasks[tabStop] === task ? 0 : -1}
                      aria-pressed={isSelected}
                      aria-label="{task.label}, {describe(task)}"
                      on:click={(event) => select(task, event)}
                      on:focus={() => {
                        focusedId = task.id;
                        enter(task);
                      }}
                      on:blur={leave}
                      on:keydown={onKeydown}
                    ></button>
                  {:else}
                    <span class:bx--visually-hidden={true}
                      >{describe(task)}</span
                    >
                  {/if}
                </div>
              </td>
              {#each after as column (column.key)}
                {@const value = readCell(column, task.datum)}
                {@const formattedValue = writeCell(
                  column,
                  value,
                  effectiveLocale,
                )}
                <td
                  class:bx--viz-gantt__column={true}
                  class:bx--viz-gantt__column--end={column.align === "end"}
                  class:bx--viz-gantt__column--after={true}
                >
                  {#if isNarrow}
                    <span class:bx--visually-hidden={true}
                      >{formattedValue}</span
                    >
                  {:else}
                    <div class:bx--viz-gantt__value={true}>
                      <slot
                        name="cell"
                        task={detailOf(task)}
                        {column}
                        {value}
                        {formattedValue}><bdi>{formattedValue}</bdi></slot
                      >
                    </div>
                  {/if}
                </td>
              {/each}
            </tr>
          {/each}
        </tbody>
      {/each}
    </table>
  </div>
  <svelte:fragment slot="actions"><slot name="actions" /></svelte:fragment>
  <svelte:fragment slot="empty">
    <slot name="empty">{emptyText}</slot>
  </svelte:fragment>
  <svelte:fragment slot="error">
    <slot name="error">{errorText}</slot>
  </svelte:fragment>
</ChartFrame>
