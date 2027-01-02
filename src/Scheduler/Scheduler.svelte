<script>
  /**
   * @template {SchedulerItem} [Item=SchedulerItem]
   * @template {SchedulerRow} [Row=SchedulerRow]
   */

  /**
   * @typedef {"item" | "done" | "active" | "error" | "hint" | "taken" | "place" | "noPlace" | "dropped" | "returned"} SchedulerTranslationId
   * @typedef {{ item?: string; row?: string; from?: string; to?: string }} SchedulerTranslationParams
   */

  /**
   * @typedef {object} SchedulerRow
   * @property {string | number} id
   * @property {string} text
   * @property {string} [detail] - What kind of place it is, after its name
   * @property {string} [off] - Why nothing can go here, such as "Broken". The row is hatched.
   *
   * @typedef {object} SchedulerItem
   * @property {string | number} id
   * @property {string | number} row - The `id` of its row
   * @property {number} from
   * @property {number} to
   * @property {string} text
   * @property {string} [detail] - A second text at its end, such as an amount
   * @property {string} [label] - What screen readers read in place of `text` and `detail`
   * @property {boolean} [movable] - Whether the user can move it, and it can make room for another. Leave it out for what has begun.
   * @property {number} [was] - When it was to start, for one that waits. Stripes fill the time up to `from`.
   * @property {"done" | "active" | "neutral" | "error"} [kind] - How it's drawn. `"neutral"` is gray.
   * @property {boolean} [deadline] - Draws a thick line at an end that can't be later
   *
   * @typedef {object} SchedulerSpan
   * @property {number} from
   * @property {number} to
   * @property {boolean} [closed] - Draws it as a narrow hatched strip
   *
   * @typedef {object} SchedulerPlace
   * @property {string | number} id - The `id` of the block
   * @property {string | number} row
   * @property {number} from
   * @property {number} [to]
   */

  /**
   * @event {{ id: Item["id"]; item: Item }} select
   * @event {{ id: Item["id"]; item: Item; row: Row["id"]; from: number; to: number }} move Fires when the user puts a block down in another place. Give the block its new place in `items`.
   * @slot {{ item: Item; held: boolean; width: number }} item - The content of a block. `width` is in pixels, and 0 before the plan is measured.
   * @slot {{ row: Row }} row - The content of the first column
   * @slot {{ time: number; text: string }} tick
   * @restProps {div}
   */

  /**
   * Specify the places, from top to bottom.
   * @type {ReadonlyArray<Row>}
   */
  export let rows = [];

  /**
   * Specify the blocks.
   * @type {ReadonlyArray<Item>}
   */
  export let items = [];

  /**
   * Specify the time that is shown, in minutes from midnight or any other
   * unit. The spans are drawn next to each other: time between two, such as
   * a night, has no width.
   * @type {ReadonlyArray<SchedulerSpan>}
   */
  export let spans = [{ from: 480, to: 1080 }];

  /**
   * Specify the current time. A line marks it.
   * @type {number | undefined}
   */
  export let now = undefined;

  /** Specify how far one press of an arrow key moves a block */
  export let step = 15;

  /** Specify the time that stays free between two blocks */
  export let gap = 0;

  /**
   * Specify which rows suit a block. The others are hatched and skipped
   * while it is held.
   * @type {((item: Item, row: Row) => boolean) | undefined}
   */
  export let fits = undefined;

  /**
   * Specify where a block can start, from the time to try. For example,
   * not before `now`.
   * @type {((time: number, item: Item, row: Row) => number) | undefined}
   */
  export let snap = undefined;

  /**
   * Specify the times with a line and a text. Defaults to the starts of the
   * open spans, or with a single one to at most 12 round times in it.
   * @type {ReadonlyArray<number> | undefined}
   */
  export let ticks = undefined;

  /**
   * Specify the smallest distance between two ticks in pixels. The plan
   * scrolls sideways where they don't fit.
   */
  export let tickWidth = 72;

  /**
   * Specify how a time is written. Defaults to the time of day, from minutes.
   * @type {((time: number) => string) | undefined}
   */
  export let format = undefined;

  /**
   * Specify the locale of the default `format`.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /**
   * Specify the id of the selected block.
   * @type {Item["id"] | undefined}
   * @bindable writable
   */
  export let selectedId = undefined;

  /**
   * Where the held block would land, or `null`. Read it to work out who has
   * to wait, and set it to show a place without a drag.
   * @type {SchedulerPlace | null}
   * @bindable writable
   */
  export let held = null;

  /** Specify the accessible name */
  export let labelText = "";

  /** Specify the width of the first column */
  export let rowWidth = "7rem";

  /**
   * Specify the height of the rows.
   * @type {"sm" | "md" | "lg"}
   */
  export let size = "md";

  /** Default translation ids */
  export const translationIds = /** @type {const} */ ({
    item: "item",
    done: "done",
    active: "active",
    error: "error",
    hint: "hint",
    taken: "taken",
    place: "place",
    noPlace: "noPlace",
    dropped: "dropped",
    returned: "returned",
  });

  /**
   * Override the texts for screen readers. Unset, it uses
   * `setTranslateContext`, which receives the same id and `params`, then
   * English.
   * @type {(id: SchedulerTranslationId, params: SchedulerTranslationParams) => string}
   */
  export let translateWithId = function translateWithId(id, params) {
    return (
      translate?.(id, params) ??
      defaultTranslations[id].replace(/\{(\w+)\}/g, (_, key) =>
        String(params[/** @type {keyof typeof params} */ (key)] ?? ""),
      )
    );
  };

  /** Set an id for the element */
  export let id = useId("scheduler");

  /**
   * Obtain a reference to the element that scrolls.
   * @bindable readonly
   * @type {null | HTMLDivElement}
   */
  export let ref = null;

  import {
    afterUpdate,
    beforeUpdate,
    createEventDispatcher,
    onMount,
    tick,
  } from "svelte";
  import BuiltinWarningFilled from "../icons/WarningFilled.svelte";
  import { createAnnouncerChannel } from "../utils/announcer.js";
  import { hasModifierKey } from "../utils/has-modifier-key.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { useId } from "../utils/id-scope.js";
  import {
    inlineKey,
    resolveLayoutDirection,
  } from "../utils/inline-direction.js";
  import { getDateTimeFormatter } from "../utils/intl-formatter-cache.js";
  import { getLayoutDirection } from "../utils/layout-direction.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { edgeSpeed, pressDrag } from "../utils/press-drag.js";
  import {
    endAfter,
    findPlace,
    lengthBetween,
    lengthTo,
    nextBlock,
    openAt,
    pixelsBefore,
    pixelsTo,
    planTicks,
    stepPlace,
    timeAtPixel,
    toPieces,
  } from "../utils/schedule.js";
  import { observeResize } from "../utils/shared-observer.js";
  import { getTranslateContext } from "../utils/translate-context.js";

  const localeContext = getLocaleContext();

  const { WarningFilled = BuiltinWarningFilled } = getIconContext();
  const translate = getTranslateContext();
  const layoutDirection = getLayoutDirection();
  const dispatch = createEventDispatcher();
  const announcer = createAnnouncerChannel(() => ref);

  /** @type {Record<SchedulerTranslationId, string>} */
  const defaultTranslations = {
    [translationIds.item]: "{item}, {row}, {from} to {to}",
    [translationIds.done]: "done",
    [translationIds.active]: "in progress",
    [translationIds.error]: "has a problem",
    [translationIds.hint]: "Press Enter to move",
    [translationIds.taken]:
      "{item} taken. Arrow keys move it, Enter puts it down, Escape puts it back.",
    [translationIds.place]: "{row}, {from} to {to}",
    [translationIds.noPlace]: "No place there",
    [translationIds.dropped]: "Put down: {row}, {from} to {to}",
    [translationIds.returned]: "Put back: {row}, {from} to {to}",
  };

  /** The text of a tick or of now, in pixels. */
  const TICK_TEXT = 48;
  const FRAME = 1 / 60;
  /** A narrower block shows its text alone, in pixels. */
  const DETAIL_WIDTH = 48;

  /** @type {null | HTMLDivElement} */
  let axis = null;
  let width = 0;

  /** @type {Item["id"] | undefined} */
  let focusedId;

  /**
   * The held block and the others as they were when it was taken. The page
   * moves the others while it is held, and a move is worked out from here.
   * @type {{ item: Item; items: ReadonlyArray<Item>; length: number } | null}
   */
  let origin = null;

  /**
   * The items before one was held. A page that sets `held` itself has moved
   * the others by then.
   * @type {ReadonlyArray<Item>}
   */
  let itemsAtRest = [];

  /** From the start of the block to the pointer, in pixels. */
  let grabbedAt = 0;
  let dragging = false;

  $: plan = toPieces(spans);
  $: shownTicks = ticks ?? planTicks(plan);
  $: effectiveLocale = locale ?? $localeContext.locale;
  $: formatTime =
    format ??
    ((/** @type {number} */ time) =>
      getDateTimeFormatter(effectiveLocale, {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "UTC",
      }).format(time * 60_000));
  $: rowIndexes = new Map(rows.map((row, index) => [row.id, index]));
  $: followHeld(held, items);
  $: blocks = items.flatMap((item) => {
    const block = toBlock(item, held, origin, plan, rowIndexes);
    return block ? [block] : [];
  });
  $: heldBlock = blocks.find((block) => block.held);
  $: originRow = origin ? rowIndexes.get(origin.item.row) : undefined;
  $: tabStop = tabStopOf(blocks, focusedId, selectedId, now);
  $: nowAt =
    now === undefined || width === 0 ? undefined : pixelsTo(plan, now, width);
  $: hintText = translateWithId("hint", {});

  /**
   * @param {SchedulerPlace | null} place
   * @param {ReadonlyArray<Item>} items
   */
  function followHeld(place, items) {
    if (!place) {
      origin = null;
      itemsAtRest = items;
      return;
    }
    const isPlace = (/** @type {Item} */ other) => other.id === place.id;
    if (origin?.item.id === place.id) {
      if (!items.some(isPlace)) held = origin = null;
      return;
    }
    const others = itemsAtRest.some(isPlace) ? itemsAtRest : items;
    const item = others.find(isPlace);
    const plan = toPieces(spans);
    origin = item
      ? {
          item,
          items: others,
          length: openAt(plan, item.to) - openAt(plan, item.from),
        }
      : null;
  }

  /**
   * @param {import("../utils/schedule.js").SchedulePieces} plan
   * @param {number} from
   * @param {NonNullable<typeof origin>} start
   */
  function endOf(plan, from, { item, length }) {
    // An end in a break would come back as the start of that break.
    return from === item.from ? item.to : endAfter(plan, from, length);
  }

  /**
   * @param {Item} item
   * @param {SchedulerPlace | null} place
   * @param {typeof origin} start
   * @param {import("../utils/schedule.js").SchedulePieces} plan
   * @param {Map<Row["id"], number>} indexes
   */
  function toBlock(item, place, start, plan, indexes) {
    const isHeld = place?.id === item.id && start !== null;
    const row = indexes.get(isHeld ? place.row : item.row);
    const from = isHeld ? place.from : item.from;
    const to = isHeld ? endOf(plan, from, start) : item.to;
    const first = plan.pieces[0];
    const last = plan.pieces[plan.pieces.length - 1];
    // Also when a time is `NaN`.
    const isInPlan = first && to > first.from && from < last.to;
    if (row === undefined || !isInPlan) return null;
    return { item, row, from, to, movable: item.movable, held: isHeld };
  }

  /**
   * @param {typeof blocks} all
   * @param {Item["id"] | undefined} focused
   * @param {Item["id"] | undefined} selected
   * @param {number | undefined} time
   */
  function tabStopOf(all, focused, selected, time) {
    const block =
      all.find((block) => block.held) ??
      all.find((block) => block.item.id === focused) ??
      all.find((block) => block.item.id === selected) ??
      all.find((block) => time !== undefined && block.to > time) ??
      all[0];
    return block?.item.id;
  }

  /** @param {Row | undefined} row */
  function isOpen(row) {
    if (!row || row.off) return false;
    return !origin || !fits || fits(origin.item, row);
  }

  /** @param {Item["id"]} blockId */
  function elementOf(blockId) {
    return /** @type {HTMLElement | undefined} */ (
      [...(axis?.querySelectorAll("[data-block]") ?? [])].find(
        (el) => el.getAttribute("data-block") === String(blockId),
      )
    );
  }

  /** @param {EventTarget | null} target */
  function blockOf(target) {
    const el =
      target instanceof Element ? target.closest("[data-block]") : null;
    const key = el?.getAttribute("data-block");
    return blocks.find((block) => String(block.item.id) === key);
  }

  /** @param {Item["id"]} blockId */
  function reveal(blockId) {
    elementOf(blockId)?.scrollIntoView?.({
      block: "nearest",
      inline: "nearest",
    });
  }

  /**
   * @param {SchedulerTranslationId} textId
   * @param {Pick<typeof blocks[number], "item" | "row" | "from" | "to">} block
   */
  function textOf(textId, { item, row, from, to }) {
    return translateWithId(textId, {
      item: item.label ?? [item.text, item.detail].filter(Boolean).join(" "),
      row: rows[row]?.text,
      from: formatTime(from),
      to: formatTime(to),
    });
  }

  /**
   * @param {typeof blocks[number]} block
   * @param {unknown[]} _changes
   */
  function nameOf(block, _changes) {
    const { kind } = block.item;
    const name = textOf("item", block);
    return kind && kind !== "neutral"
      ? `${name}, ${translateWithId(kind, {})}`
      : name;
  }

  /**
   * Where the stripes of a block that waits begin: not under the held one.
   * @param {typeof blocks[number]} block
   * @param {typeof heldBlock} other
   */
  function waitOf(block, other) {
    const { was } = block.item;
    if (was === undefined || block.held) return null;
    const isBehind =
      other?.row === block.row && other.from <= was && other.to > was;
    const from = isBehind ? other.to : was;
    return from < block.from ? from : null;
  }

  /** @param {Item} item */
  function select(item) {
    selectedId = item.id;
    dispatch("select", { id: item.id, item });
  }

  /** @param {Item} item */
  function take(item) {
    if (item.id !== selectedId) select(item);
    origin = null;
    held = { id: item.id, row: item.row, from: item.from, to: item.to };
  }

  /**
   * @param {SchedulerPlace["row"]} row
   * @param {number} from
   */
  function moveTo(row, from) {
    if (!held || !origin || (held.row === row && held.from === from)) return;
    held = { id: held.id, row, from, to: endOf(plan, from, origin) };
  }

  /**
   * @param {Row} row
   * @param {number} from
   */
  function placeIn(row, from) {
    const start = /** @type {NonNullable<typeof origin>} */ (origin);
    return {
      plan,
      others: start.items.filter(
        (other) => other.row === row.id && other.id !== start.item.id,
      ),
      from,
      length: start.length,
      gap,
      grid: step,
      snap: (/** @type {number} */ time) =>
        snap ? snap(time, start.item, row) : time,
      home: start.item.from,
    };
  }

  /**
   * A row that is closed to the held block has the place it came from only.
   * @param {Row} row
   * @param {number} from
   */
  function landIn(row, from) {
    if (isOpen(row)) return findPlace(placeIn(row, from));
    return row.id === origin?.item.row ? origin.item.from : null;
  }

  /** @param {"dropped" | "returned"} textId */
  function letGo(textId) {
    if (!held || !origin) return;
    const { item } = origin;
    const { row, from } = held;
    const to = endOf(plan, from, origin);
    const moved =
      textId === "dropped" && (row !== item.row || from !== item.from);
    const end = moved ? { row, from, to } : item;
    announcer.announce(
      textOf(textId, {
        item,
        row: rowIndexes.get(end.row) ?? 0,
        from: end.from,
        to: end.to,
      }),
    );
    // First the page's new `items`, so the block doesn't go back between.
    if (moved) dispatch("move", { id: item.id, item, row, from, to });
    held = null;
  }

  /** @type {import("../utils/press-drag.js").PressDragOptions<Item>} */
  const dragOptions = {
    onPress(event) {
      const block = blockOf(event.target);
      const el = block && elementOf(block.item.id);
      if (!block?.movable || !el) return null;
      const box = el.getBoundingClientRect();
      grabbedAt = isRtl()
        ? box.right - event.clientX
        : event.clientX - box.left;
      grabbedAt += pixelsBefore(plan, block.from, width);
      return block.item;
    },
    onStart(item) {
      dragging = true;
      focusedId = item.id;
      if (held?.id !== item.id) take(item);
    },
    onMove: ({ x, y }) => dragTo(x, y),
    onEnd(dropped) {
      dragging = false;
      letGo(dropped ? "dropped" : "returned");
    },
  };

  function isRtl() {
    return resolveLayoutDirection($layoutDirection, ref) === "rtl";
  }

  /**
   * @param {number} x
   * @param {number} y
   */
  function dragTo(x, y) {
    if (!ref || !axis || !held || !origin) return;
    const view = ref.getBoundingClientRect();
    const start = Number.parseFloat(getComputedStyle(axis).insetInlineStart);
    const rtl = isRtl();
    ref.scrollLeft +=
      edgeSpeed(
        x,
        view.left + (rtl ? 0 : start),
        view.right - (rtl ? start : 0),
      ) * FRAME;
    const box = axis.getBoundingClientRect();
    const at = (rtl ? box.right - x : x - box.left) - grabbedAt;
    const index = Math.floor(((y - box.top) / box.height) * rows.length);
    const over = rows[Math.max(0, Math.min(rows.length - 1, index))];
    const row =
      isOpen(over) || over?.id === origin.item.row
        ? over
        : rows.find(({ id }) => id === held?.row);
    if (!row) return;
    const from = landIn(row, timeAtPixel(plan, at, box.width));
    if (from !== null) moveTo(row.id, from);
  }

  /**
   * @param {string} key
   * @param {boolean} far
   */
  function moveWithKey(key, far) {
    if (!held || !origin) return;
    const index = rowIndexes.get(held.row) ?? 0;
    /** @type {number | null} */
    let from = null;
    let row = rows[index];
    if (key === "ArrowLeft" || key === "ArrowRight") {
      const direction = key === "ArrowRight" ? 1 : -1;
      const at = openAt(plan, held.from);
      const distances = shownTicks
        .map((time) => (openAt(plan, time) - at) * direction)
        .filter((distance) => distance > 0);
      if (isOpen(row)) {
        from = stepPlace({
          ...placeIn(row, held.from),
          direction,
          step: far && distances.length > 0 ? Math.min(...distances) : step,
        });
      }
    } else {
      const way = key === "ArrowDown" ? 1 : -1;
      for (let next = index + way; rows[next] && from === null; next += way) {
        row = rows[next];
        from = landIn(row, held.from);
      }
    }
    if (from === null) {
      announcer.announce(translateWithId("noPlace", {}));
      return;
    }
    moveTo(row.id, from);
    const { item } = origin;
    announcer.announce(
      textOf("place", {
        item,
        row: rowIndexes.get(row.id) ?? 0,
        from,
        to: endOf(plan, from, origin),
      }),
    );
    tick().then(() => reveal(item.id));
  }

  /** @param {KeyboardEvent} event */
  function handleKeydown(event) {
    const block = blockOf(event.target);
    if (!block || dragging) return;
    if (hasModifierKey(event)) return;
    const { shiftKey } = event;
    const key = inlineKey(event.key, $layoutDirection, ref);
    if (block.held) {
      if (key.startsWith("Arrow")) moveWithKey(key, shiftKey);
      else if (key === "Enter" || key === " ") letGo("dropped");
      else if (key === "Escape") {
        // A dialog around the plan stays open.
        event.stopPropagation();
        letGo("returned");
      } else return;
      event.preventDefault();
      return;
    }
    if (shiftKey) return;
    if (key === "Enter") {
      if (!block.movable || heldBlock) return;
      event.preventDefault();
      take(block.item);
      announcer.announce(textOf("taken", block));
      return;
    }
    if (!key.startsWith("Arrow") && key !== "Home" && key !== "End") return;
    event.preventDefault();
    const next = blocks[nextBlock(blocks, blocks.indexOf(block), key)];
    elementOf(next.item.id)?.focus();
  }

  /** @type {Item["id"] | null} */
  let hadFocus = null;

  // A block that changes its place in `items` moves in the page, which takes
  // the focus from it.
  beforeUpdate(() => {
    hadFocus = blockOf(axis && document.activeElement)?.item.id ?? null;
  });
  afterUpdate(() => {
    if (hadFocus === null || document.activeElement !== document.body) return;
    elementOf(hadFocus)?.focus({ preventScroll: true });
  });

  onMount(() => {
    const disconnect = announcer.connect();
    if (!axis || !ref) return disconnect;
    const el = ref;
    let shown = false;
    const stop = observeResize(axis, ({ contentRect }) => {
      width = contentRect.width;
      if (shown || width === 0) return;
      shown = true;
      if (now === undefined || el.scrollLeft !== 0) return;
      const visible = el.clientWidth - (el.scrollWidth - width);
      let at = pixelsTo(plan, now, width);
      if (at < visible - tickWidth) return;
      at -= 2 * tickWidth;
      el.scrollLeft = isRtl() ? -at : at;
    });
    return () => {
      disconnect();
      stop();
    };
  });
</script>

<div
  bind:this={ref}
  role="group"
  aria-label={labelText || undefined}
  {...$$restProps}
  {id}
  class:bx--scheduler={true}
  class:bx--scheduler--sm={size === "sm"}
  class:bx--scheduler--lg={size === "lg"}
  class:bx--scheduler--dragging={dragging}
  style:--ccs-scheduler-rows={rows.length}
  style:--ccs-scheduler-row-width={rowWidth}
>
  <span hidden id="{id}-hint">{hintText}</span>
  <div
    class:bx--scheduler__plan={true}
    style:min-inline-size="calc({rowWidth} + {shownTicks.length * tickWidth}px)"
  >
    <div class:bx--scheduler__head={true}>
      <div class:bx--scheduler__corner={true}></div>
      <div class:bx--scheduler__ticks={true} aria-hidden="true">
        {#each shownTicks as time (time)}
          {@const text = formatTime(time)}
          <span
            class:bx--scheduler__tick={true}
            class:bx--scheduler__tick--covered={nowAt !== undefined &&
              Math.abs(pixelsTo(plan, time, width) - nowAt) < TICK_TEXT}
            style:inset-inline-start={lengthTo(plan, time)}
          >
            <slot name="tick" {time} {text}>{text}</slot>
          </span>
        {/each}
        {#if now !== undefined}
          <span
            class:bx--scheduler__now-text={true}
            style:inset-inline-start={lengthTo(plan, now)}
            ><span>{formatTime(now)}</span></span
          >
        {/if}
      </div>
    </div>
    <!-- svelte-ignore a11y-no-static-element-interactions -->
    <div
      class:bx--scheduler__body={true}
      on:keydown={handleKeydown}
      use:pressDrag={dragOptions}
    >
      {#each rows as row, index (row.id)}
        {@const suits = !origin || !fits || fits(origin.item, row)}
        <div
          class:bx--scheduler__row={true}
          class:bx--scheduler__row--off={Boolean(row.off) || !suits}
          class:bx--scheduler__row--over={heldBlock?.row === index}
        >
          <div class:bx--scheduler__name={true}>
            <slot name="row" {row}>
              <span dir="auto" class:bx--scheduler__name-text={true}
                >{row.text}</span
              >
              {#if row.detail}
                <span class:bx--scheduler__detail={true}>{row.detail}</span>
              {/if}
            </slot>
          </div>
          {#if row.off}
            <span class:bx--scheduler__off={true}>{row.off}</span>
          {/if}
        </div>
      {/each}
      <div bind:this={axis} class:bx--scheduler__axis={true}>
        {#each plan.pieces as { from, to, closed } (from)}
          {#if closed}
            <span
              class:bx--scheduler__closed={true}
              style:inset-inline-start={lengthTo(plan, from)}
              style:inline-size={lengthBetween(plan, from, to)}
            ></span>
          {/if}
        {/each}
        {#each shownTicks as time (time)}
          <span
            class:bx--scheduler__line={true}
            style:inset-inline-start={lengthTo(plan, time)}
          ></span>
        {/each}
        {#if now !== undefined}
          <span
            class:bx--scheduler__now={true}
            style:inset-inline-start={lengthTo(plan, now)}
          ></span>
        {/if}
        {#if origin && originRow !== undefined}
          <span
            class:bx--scheduler__origin={true}
            style:--ccs-scheduler-row={originRow}
            style:inset-inline-start={lengthTo(plan, origin.item.from)}
            style:inline-size={lengthBetween(
              plan,
              origin.item.from,
              origin.item.to,
            )}
          ></span>
        {/if}
        {#each blocks as block (block.item.id)}
          {@const { item, from, to } = block}
          {@const blockWidth =
            width === 0
              ? 0
              : pixelsTo(plan, to, width) - pixelsTo(plan, from, width)}
          {@const waits = waitOf(block, heldBlock)}
          {#if waits !== null}
            <span
              class:bx--scheduler__wait={true}
              style:--ccs-scheduler-row={block.row}
              style:inset-inline-start={lengthTo(plan, waits)}
              style:inline-size={lengthBetween(plan, waits, from)}
            ></span>
          {/if}
          <button
            type="button"
            data-block={item.id}
            aria-label={nameOf(block, [rows, formatTime, translateWithId])}
            aria-pressed={item.id === selectedId}
            aria-describedby={block.movable && !held ? `${id}-hint` : undefined}
            tabindex={item.id === tabStop ? 0 : -1}
            class:bx--scheduler__block={true}
            class:bx--scheduler__block--narrow={width > 0 &&
              blockWidth < DETAIL_WIDTH}
            class:bx--scheduler__block--movable={block.movable}
            class:bx--scheduler__block--done={item.kind === "done"}
            class:bx--scheduler__block--active={item.kind === "active"}
            class:bx--scheduler__block--neutral={item.kind === "neutral"}
            class:bx--scheduler__block--error={item.kind === "error"}
            class:bx--scheduler__block--deadline={item.deadline}
            class:bx--scheduler__block--selected={item.id === selectedId}
            class:bx--scheduler__block--held={block.held}
            style:--ccs-scheduler-row={block.row}
            style:inset-inline-start={lengthTo(plan, from)}
            style:inline-size={lengthBetween(plan, from, to)}
            on:focus={() => {
              focusedId = item.id;
            }}
            on:click={() => {
              if (!block.held) select(item);
            }}
          >
            <slot name="item" {item} held={block.held} width={blockWidth}>
              {#if item.kind === "error"}<WarningFilled />{/if}
              <span class:bx--scheduler__text={true} dir="auto"
                >{item.text}</span
              >
              {#if item.detail && (width === 0 || blockWidth >= DETAIL_WIDTH)}
                <span class:bx--scheduler__detail={true}>{item.detail}</span>
              {/if}
            </slot>
          </button>
        {/each}
      </div>
    </div>
  </div>
</div>
