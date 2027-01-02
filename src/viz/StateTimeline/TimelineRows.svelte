<script>
  /**
   * @slot {{ index: number }} - What happened in a row, placed along its track.
   * @slot {{ row: string; column: import("../utils/side-columns.js").SideColumn; value: any; formattedValue: string }} cell
   */

  /** @type {ReadonlyArray<{ key: string; strong?: boolean; fields?: unknown }>} */
  export let rows = [];

  /**
   * The first and the last moment, in epoch milliseconds.
   * @type {readonly [number, number]}
   */
  export let domain = [0, 1];

  /** @type {import("./timeline-room.js").TimelineRoom} */
  export let room = { side: 0, plotWidth: 0 };

  /** How far a mark reaches over the start of the axis, in pixels. */
  export let reach = 0;

  /** The height of a row, in pixels. */
  export let rowSize = 20;

  export let title = "";

  export let rowHeader = "";

  /** What the head says of the time that is shown. */
  export let range = "";

  /** @type {string | undefined} */
  export let syncId = undefined;

  export let utc = false;

  /** @type {string | undefined} */
  export let locale = undefined;

  /** @type {import("../utils/roving-buttons.js").RovingButtonsOptions} */
  export let roving;

  /** @type {ReadonlyArray<import("../utils/side-columns.js").SideColumn>} */
  export let columns = [];

  /** Whether there is room for the columns, and so for a head. */
  export let isBeside = false;

  export let isScrolling = false;

  /** How far the rows are scrolled, in pixels. */
  export let scrolled = 0;

  /** @type {ReadonlyArray<import("../utils/closed-time.js").ClosedBand>} */
  export let bands = [];

  /** What a screen reader hears of the closed time. */
  export let closedText = "";

  /** @type {(place: { start: number; size: number; row: number }) => void} */
  export let onPlace = () => {};

  import { onMount } from "svelte";
  import { useId } from "../../utils/id-scope.js";
  import { getLocaleContext } from "../../utils/locale-context.js";
  import { overflowTitle } from "../../utils/overflow-title.js";
  import { labelWidth as textWidth } from "../Chart/label-layout.js";
  import { joinSync } from "../Chart/sync.js";
  import { rovingButtons } from "../utils/roving-buttons.js";
  import { scrollRegion } from "../utils/scroll-region.js";
  import { measureCell, readCell, writeCell } from "../utils/side-columns.js";
  import { timeAxis } from "../utils/time-ticks.js";

  const localeContext = getLocaleContext();

  const closedId = useId("ccs-viz-closed");
  /** The key of the time among the columns. */
  const TIME = Symbol("time");

  /**
   * The moment under the pointer, here or in a chart with the same `syncId`.
   * @type {number | null}
   */
  let cursor = null;

  /** @type {ReturnType<typeof joinSync> | null} */
  let channel = null;
  let mounted = false;

  onMount(() => {
    mounted = true;
    return () => channel?.leave();
  });

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: if (mounted) join(syncId);

  // `null` is the time.
  $: parts = [
    ...columns.filter(({ place }) => place === "start"),
    null,
    ...columns.filter(({ place }) => place !== "start"),
  ];
  $: length = domain[1] - domain[0];
  $: axisTicks = timeAxis(domain, room.plotWidth, {
    measure: textWidth,
    locale: effectiveLocale,
    utc,
  });
  $: cursorAt = cursor === null ? -1 : ((cursor - domain[0]) / length) * 100;

  /** @param {string | undefined} id */
  function join(id) {
    channel?.leave();
    cursor = null;
    channel = id
      ? joinSync(id, (message) => {
          if (message.kind === "hover") cursor = message.x;
        })
      : null;
  }

  /** @param {MouseEvent & { currentTarget: HTMLElement }} event */
  function onTrackMove(event) {
    if (!channel) return;
    const box = event.currentTarget.getBoundingClientRect();
    const part = Math.max(
      0,
      Math.min(1, (event.clientX - box.left) / box.width),
    );
    cursor = domain[0] + part * length;
    channel.publish({ kind: "hover", x: cursor, shown: true });
  }

  function onTrackLeave() {
    if (!channel) return;
    cursor = null;
    channel.publish({ kind: "hover", x: null, shown: false });
  }
</script>

<!-- Time runs left to right in every direction, as in Chart. -->
<div
  class:bx--viz-timeline__scroll={isBeside}
  class:bx--viz-timeline__scroll--moves={isScrolling}
  class:bx--viz-timeline__scroll--moved={isScrolling && scrolled > 0}
  dir="ltr"
  use:scrollRegion={{ enabled: isScrolling, label: title }}
  on:scroll={(event) => {
    scrolled = event.currentTarget.scrollLeft;
  }}
  style:--bx-viz-row="{rowSize}px"
  style:--bx-viz-side="{room.side}px"
  style:--bx-viz-reach={reach > 0 ? `${reach}px` : undefined}
>
  {#if closedText}
    <p id={closedId} class:bx--visually-hidden={true}>{closedText}</p>
  {/if}
  <table
    class:bx--viz-timeline={true}
    class:bx--viz-timeline--columns={columns.length > 0}
    aria-label={title || undefined}
    aria-describedby={closedText ? closedId : undefined}
    use:rovingButtons={roving}
  >
    <!-- A hidden head is out of the layout, so it can't size the columns. -->
    <colgroup>
      <col style:width="{room.side}px" />
      <col />
    </colgroup>
    <thead class:bx--visually-hidden={!isBeside}>
      <tr>
        <th scope="col" class:bx--viz-timeline__header={isBeside}
          ><bdi>{rowHeader}</bdi></th
        >
        {#each parts as column (column?.key ?? TIME)}
          {#if column}
            <th
              scope="col"
              class:bx--viz-timeline__header={isBeside}
              class:bx--viz-timeline__column--end={column.align === "end"}
              class:bx--viz-timeline__column--after={column.place !== "start"}
              ><bdi>{column.header}</bdi></th
            >
          {:else if isBeside}
            <th scope="col" use:measureCell={onPlace}
              ><span class:bx--visually-hidden={true}>{range}</span></th
            >
          {:else}
            <th scope="col">{range}</th>
          {/if}
        {/each}
      </tr>
    </thead>
    <tbody>
      {#each rows as { key, strong, fields }, index (key)}
        <tr>
          <th
            scope="row"
            class:bx--viz-timeline__name={true}
            class:bx--viz-timeline__name--strong={strong}
            use:overflowTitle><bdi>{key}</bdi></th
          >
          {#each parts as column (column?.key ?? TIME)}
            {#if column}
              {@const value = readCell(column, fields)}
              {@const formattedValue = writeCell(
                column,
                value,
                effectiveLocale,
              )}
              <td
                class:bx--viz-timeline__column={true}
                class:bx--viz-timeline__column--end={column.align === "end"}
                class:bx--viz-timeline__column--after={column.place !== "start"}
              >
                {#if isBeside}
                  <div class:bx--viz-timeline__value={true}>
                    <slot
                      name="cell"
                      row={key}
                      {column}
                      {value}
                      {formattedValue}><bdi>{formattedValue}</bdi></slot
                    >
                  </div>
                {:else}
                  <span class:bx--visually-hidden={true}>{formattedValue}</span>
                {/if}
              </td>
            {:else}
              <td class:bx--viz-timeline__cell={true}>
                <!-- svelte-ignore a11y-no-static-element-interactions -->
                <div
                  class:bx--viz-timeline__track={true}
                  on:mousemove={onTrackMove}
                  on:mouseleave={onTrackLeave}
                >
                  {#each bands as { key: id, left, size } (id)}
                    <span
                      class:bx--viz-timeline__closed={true}
                      style:left="{left}%"
                      style:width="{size}%"
                    ></span>
                  {/each}
                  {#if cursorAt >= 0 && cursorAt <= 100}
                    <span
                      class:bx--viz-timeline__cursor={true}
                      style:left="{cursorAt}%"
                    ></span>
                  {/if}
                  <slot {index} />
                </div>
              </td>
            {/if}
          {/each}
        </tr>
      {/each}
    </tbody>
    <tfoot aria-hidden="true">
      <tr>
        <td class:bx--viz-timeline__corner={true}></td>
        {#each parts as column (column?.key ?? TIME)}
          {#if column}
            <td></td>
          {:else}
            <td class:bx--viz-timeline__cell={true}>
              <div class:bx--viz-timeline__axis={true}>
                {#each axisTicks as { value, x, label } (value)}
                  <span
                    class:bx--viz-timeline__tick={true}
                    style:left="{(x / room.plotWidth) * 100}%">{label}</span
                  >
                {/each}
              </div>
            </td>
          {/if}
        {/each}
      </tr>
    </tfoot>
  </table>
</div>
