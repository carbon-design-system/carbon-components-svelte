<script>
  /**
   * @template {Record<string, any>} [Row=Record<string, any>]
   */

  /**
   * @event {{ path: import("../utils/breakdown.js").BreakdownStep[]; next: string | undefined }} change Fires when the user picks a group, goes back, or changes a split.
   */

  /**
   * @slot {{}} error - What to show when `error` is `true`, such as a button to try again.
   * @slot {{}} empty - What to show without `rows`.
   */

  /** @restProps {div} */

  /**
   * Specify the rows. Their values are added up in each group.
   * @type {ReadonlyArray<Row>}
   */
  export let rows = [];

  /**
   * Specify where the value of a row is: a property name or a function. For
   * a rate, pass the share of the change that the row makes up, since only
   * those add up.
   * @type {import("../utils/accessor.js").Accessor<Row, number>}
   */
  export let value = "value";

  /**
   * Specify what the rows can be split by. A dimension is offered once, and
   * only where it has more than one group.
   * @type {ReadonlyArray<import("../utils/breakdown.js").BreakdownDimension>}
   */
  export let dimensions = [];

  /**
   * Specify the picked groups, from the first column on. A step whose group
   * isn't in `rows` ends the path.
   * @type {ReadonlyArray<import("../utils/breakdown.js").BreakdownStep>}
   * @bindable writable
   */
  export let path = [];

  /**
   * Specify the `key` of the last column's dimension. By default, it is the
   * first of `dimensions` that divides the column.
   * @type {string | undefined}
   * @bindable writable
   */
  export let next = undefined;

  /**
   * Specify how many groups a column shows. The smallest of the others become
   * one last row with their sum. The picked group always stays.
   * @type {number | undefined}
   */
  export let limit = undefined;

  /** Specify the name of the whole, above the first column */
  export let labelText = "";

  /**
   * Specify the kind. Set to `"danger"` where more of the value is bad.
   * Groups that go against the whole are gray in both.
   * @type {"default" | "danger"}
   */
  export let kind = "default";

  /**
   * Specify how values are written: `Intl.NumberFormat` options or a
   * function. Numbers are exact by default.
   * @type {import("../utils/format-compact.js").NumberFormat | undefined}
   */
  export let format = undefined;

  /**
   * Override the text of the row with the smallest groups.
   * `locale` is the one of this component or of `setLocaleContext`.
   * @type {(count: number, locale?: string) => string}
   */
  export let othersText = (count, locale) =>
    `${count.toLocaleString(locale)} others`;

  /** Set to `true` while the data loads */
  export let loading = false;

  /** Set to `true` when the data could not load */
  export let error = false;

  /** Specify the text to show when `error` is `true` */
  export let errorText = "Could not load this chart";

  /** Specify the text to show without `rows` */
  export let emptyText = "No data";

  /**
   * Override the name of a group without a value, and the words that only
   * screen readers read: the label of the menu, and what a picked group says
   * in a narrow place.
   * @type {{ none?: string; split?: string; back?: string }}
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

  import { createEventDispatcher, tick } from "svelte";
  import Dropdown from "../../Dropdown/Dropdown.svelte";
  import SkeletonText from "../../SkeletonText/SkeletonText.svelte";
  import BuiltinChevronDown from "../../icons/ChevronDown.svelte";
  import BuiltinUndo from "../../icons/Undo.svelte";
  import { getIconContext } from "../../utils/icon-context.js";
  import { createIdScope } from "../../utils/id-scope.js";
  import {
    inlineKey,
    resolveLayoutDirection,
  } from "../../utils/inline-direction.js";
  import { getLocaleContext } from "../../utils/locale-context.js";
  import { overflowTitle } from "../../utils/overflow-title.js";
  import { getBreakdown } from "../utils/breakdown.js";
  import { resolveFormat } from "../utils/format-compact.js";
  import { rovingButtons } from "../utils/roving-buttons.js";

  const localeContext = getLocaleContext();

  const SKELETON_WIDTHS = [100, 60, 30, 15];

  const dispatch = createEventDispatcher();
  const { ChevronDown = BuiltinChevronDown, Undo = BuiltinUndo } =
    getIconContext();

  createIdScope($$restProps.id, "viz-breakdown");

  /** @type {ReadonlySet<string>} */
  let opened = new Set();

  /**
   * The row that has the tab stop, by column id.
   * @type {Record<string, number>}
   */
  let focused = {};

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: words = {
    none: "None",
    split: "Split by",
    back: "Back to",
    ...translations,
  };
  $: formatValue = resolveFormat(format ?? {}, effectiveLocale);
  $: columns = getBreakdown({
    rows,
    value,
    dimensions,
    path,
    next,
    limit,
    opened,
  });
  $: ready = !loading && !error && rows.length > 0;
  $: write = (/** @type {string} */ key, /** @type {any} */ group) => {
    if (group === undefined || group === null || group === "") {
      return words.none;
    }
    const dimension = dimensions.find((item) => item.key === key);
    return dimension?.format ? dimension.format(group) : String(group);
  };
  $: names = columns.map(({ step }) =>
    step ? write(step.key, step.value) : labelText,
  );
  $: tabStops = columns.map(({ id, groups, others, picked }) =>
    Math.min(
      focused[id] ?? Math.max(0, picked),
      groups.length + (others ? 1 : 0) - 1,
    ),
  );

  /**
   * @param {import("../utils/breakdown.js").BreakdownStep[]} nextPath
   * @param {string | undefined} nextSplit
   */
  function change(nextPath, nextSplit) {
    path = nextPath;
    next = nextSplit;
    dispatch("change", { path: nextPath, next: nextSplit });
  }

  /** @param {number} depth */
  function splitOf(depth) {
    return columns[depth]?.dimension?.key;
  }

  /**
   * @param {number} depth
   * @param {any} group
   */
  function pick(depth, group) {
    const key = splitOf(depth);
    if (key === undefined) return;
    change(
      [...path.slice(0, depth), { key, value: group }],
      splitOf(depth + 1),
    );
  }

  /** @param {number} depth */
  function goBack(depth) {
    change(path.slice(0, depth), splitOf(depth));
  }

  /** @param {number} depth */
  function columnAt(depth) {
    return ref?.querySelectorAll(".bx--viz-breakdown__column")[depth];
  }

  /**
   * @param {number} depth
   * @param {number} index
   */
  function buttonAt(depth, index) {
    return columnAt(depth)?.querySelectorAll(".bx--viz-breakdown__row")[index];
  }

  /** @param {number} depth */
  function focusColumn(depth) {
    const button = buttonAt(depth, tabStops[depth]);
    if (button instanceof HTMLElement) button.focus();
  }

  /** @param {number} depth */
  function isHidden(depth) {
    const column = columnAt(depth);
    return column ? getComputedStyle(column).display === "none" : false;
  }

  /**
   * @param {number} depth
   * @param {any} group
   * @param {boolean} picked
   */
  async function press(depth, group, picked) {
    if (picked) {
      const button = document.activeElement;
      goBack(depth);
      await tick();
      // Below the limit, the group is one of the others again.
      if (button && !button.isConnected) focusColumn(depth);
      return;
    }
    pick(depth, group);
    await tick();
    if (columns.length <= depth + 1) return;
    // In a narrow place, the next column takes the place of this one.
    if (isHidden(depth)) {
      focusColumn(depth + 1);
    } else if (ref) {
      const end = ref.scrollWidth;
      ref.scrollLeft =
        resolveLayoutDirection(undefined, ref) === "rtl" ? -end : end;
    }
  }

  /** @param {number} depth */
  async function stepBack(depth) {
    goBack(depth);
    await tick();
    focusColumn(depth);
  }

  /**
   * @param {number} depth
   * @param {string} id
   */
  async function open(depth, id) {
    const before = new Set(columns[depth].groups.map((group) => group.value));
    opened = new Set([...opened, id]);
    await tick();
    const index = columns[depth].groups.findIndex(
      (group) => !before.has(group.value),
    );
    focused = { ...focused, [id]: index };
    const button = buttonAt(depth, index);
    if (button instanceof HTMLElement) button.focus();
  }

  /**
   * @param {KeyboardEvent} event
   * @param {number} depth
   */
  async function handleKeydown(event, depth) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
      return;
    }
    const { target } = event;
    if (!(target instanceof HTMLElement)) return;
    const key = inlineKey(event.key, undefined, target);
    if (key === "ArrowLeft" && depth > 0) {
      event.preventDefault();
      if (isHidden(depth - 1)) goBack(depth - 1);
      await tick();
      focusColumn(depth - 1);
    } else if (key === "ArrowRight") {
      const { groups, picked } = columns[depth];
      const group = groups[tabStops[depth]];
      if (!group) return;
      event.preventDefault();
      if (tabStops[depth] !== picked) pick(depth, group.value);
      await tick();
      focusColumn(depth + 1);
    }
  }
</script>

<div class:bx--viz-breakdown__box={true}>
  <div
    bind:this={ref}
    role="group"
    aria-label={labelText || undefined}
    aria-busy={loading ? "true" : undefined}
    {...$$restProps}
    class:bx--viz-breakdown={true}
    class:bx--viz-breakdown--danger={kind === "danger"}
  >
    {#if ready}
      <div class:bx--viz-breakdown__way={true}>
        <div class:bx--viz-breakdown__head={true}>
          <span class:bx--viz-breakdown__name={true}>{names[0]}</span>
          <bdi>{formatValue(columns[0].total)}</bdi>
        </div>
        {#each columns.slice(1) as column, i (column.id)}
          {#if column.step}
            <button
              type="button"
              class:bx--viz-breakdown__step={true}
              on:click={() => stepBack(i)}
            >
              <span class:bx--viz-breakdown__split-name={true}>
                <span class:bx--visually-hidden={true}>{words.back}</span>
                {columns[i].dimension?.text}
              </span>
              <span class:bx--viz-breakdown__name={true}>{names[i + 1]}</span>
              <bdi>{formatValue(column.total)}</bdi>
              <Undo />
            </button>
          {/if}
        {/each}
      </div>
      <!-- Another split keeps the menu, which has the focus. -->
      {#each columns as column, depth (column.place)}
        <div class:bx--viz-breakdown__column={true}>
          <div class:bx--viz-breakdown__head={true}>
            <span class:bx--viz-breakdown__name={true} use:overflowTitle
              >{names[depth]}</span
            >
            <bdi>{formatValue(column.total)}</bdi>
          </div>
          {#if column.dimension}
            {#if column.options.length > 1}
              <Dropdown
                class="bx--viz-breakdown__split"
                size="sm"
                hideLabel
                labelText="{words.split}: {names[depth]}"
                items={column.options.map(({ key, text }) => ({
                  id: key,
                  text,
                }))}
                selectedId={column.dimension.key}
                on:select={({ detail }) =>
                  change(path.slice(0, depth), detail.selectedId)}
              />
            {:else}
              <div
                class:bx--viz-breakdown__split={true}
                class:bx--viz-breakdown__split--only={true}
              >
                {column.dimension.text}
              </div>
            {/if}
            <!-- svelte-ignore a11y-no-noninteractive-element-interactions -->
            <ul
              class:bx--viz-breakdown__rows={true}
              aria-label="{names[depth]}: {column.dimension.text}"
              use:rovingButtons={{
                enabled: true,
                selector: ".bx--viz-breakdown__row",
                orientation: "vertical",
                getActiveIndex: () => tabStops[depth],
                onMove: (index) => {
                  focused = { ...focused, [column.id]: index };
                },
              }}
              on:keydown={(event) => handleKeydown(event, depth)}
            >
              {#each column.groups as group, i (group.value)}
                <li>
                  <button
                    type="button"
                    class:bx--viz-breakdown__row={true}
                    class:bx--viz-breakdown__row--picked={i === column.picked}
                    class:bx--viz-breakdown__row--against={group.against}
                    aria-pressed={i === column.picked}
                    tabindex={i === tabStops[depth] ? 0 : -1}
                    style:--bx-viz-pct={group.pct}
                    on:focus={() => {
                      focused = { ...focused, [column.id]: i };
                    }}
                    on:click={() =>
                      press(depth, group.value, i === column.picked)}
                  >
                    <span class:bx--viz-breakdown__name={true} use:overflowTitle
                      >{write(column.dimension.key, group.value)}</span
                    >
                    <bdi>{formatValue(group.total)}</bdi>
                    <span class:bx--viz-breakdown__bar={true}></span>
                  </button>
                </li>
              {/each}
              {#if column.others}
                <li>
                  <button
                    type="button"
                    class:bx--viz-breakdown__row={true}
                    class:bx--viz-breakdown__row--against={column.others
                      .against}
                    aria-expanded="false"
                    tabindex={column.groups.length === tabStops[depth] ? 0 : -1}
                    style:--bx-viz-pct={column.others.pct}
                    on:focus={() => {
                      focused = {
                        ...focused,
                        [column.id]: column.groups.length,
                      };
                    }}
                    on:click={() => open(depth, column.id)}
                  >
                    <span class:bx--viz-breakdown__others={true}>
                      <ChevronDown />
                      <bdi
                        >{othersText(column.others.count, effectiveLocale)}</bdi
                      >
                    </span>
                    <bdi>{formatValue(column.others.total)}</bdi>
                    <span class:bx--viz-breakdown__bar={true}></span>
                  </button>
                </li>
              {/if}
            </ul>
          {/if}
        </div>
      {/each}
    {:else}
      <div class:bx--viz-breakdown__column={true}>
        <div class:bx--viz-breakdown__head={true}>
          <span class:bx--viz-breakdown__name={true}>{labelText}</span>
        </div>
        {#if loading}
          {#each SKELETON_WIDTHS as width (width)}
            <div
              class:bx--viz-breakdown__row={true}
              aria-hidden="true"
              style:--bx-viz-pct={width}
            >
              <SkeletonText noMargin width="96px" />
              <span
                class:bx--viz-breakdown__skeleton={true}
                class:bx--skeleton__placeholder={true}
              ></span>
            </div>
          {/each}
        {:else}
          <div
            class:bx--viz-breakdown__state={true}
            class:bx--viz-state={true}
            class:bx--viz-state--error={error}
          >
            {#if error}
              <slot name="error">{errorText}</slot>
            {:else}
              <slot name="empty">{emptyText}</slot>
            {/if}
          </div>
        {/if}
      </div>
    {/if}
  </div>
</div>
