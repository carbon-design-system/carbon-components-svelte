<script>
  /**
   * @slot {{ index: number }} - What happened in a row, placed along its track.
   */

  /** @type {ReadonlyArray<{ key: string; strong?: boolean }>} */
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

  import { onMount } from "svelte";
  import { overflowTitle } from "../../utils/overflow-title.js";
  import { labelWidth as textWidth } from "../Chart/label-layout.js";
  import { joinSync } from "../Chart/sync.js";
  import { rovingButtons } from "../utils/roving-buttons.js";
  import { timeAxis } from "../utils/time-ticks.js";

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

  $: if (mounted) join(syncId);

  $: length = domain[1] - domain[0];
  $: axisTicks = timeAxis(domain, room.plotWidth, {
    measure: textWidth,
    locale,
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
<table
  class:bx--viz-timeline={true}
  dir="ltr"
  aria-label={title || undefined}
  style:--bx-viz-row="{rowSize}px"
  style:--bx-viz-reach={reach > 0 ? `${reach}px` : undefined}
  use:rovingButtons={roving}
>
  <!-- The head is out of the layout, so it can't size the columns. -->
  <colgroup>
    <col style:width="{room.side}px" />
    <col />
  </colgroup>
  <thead class:bx--visually-hidden={true}>
    <tr>
      <th scope="col">{rowHeader}</th>
      <th scope="col">{range}</th>
    </tr>
  </thead>
  <tbody>
    {#each rows as { key, strong }, index (key)}
      <tr>
        <th
          scope="row"
          class:bx--viz-timeline__name={true}
          class:bx--viz-timeline__name--strong={strong}
          use:overflowTitle><bdi>{key}</bdi></th
        >
        <td class:bx--viz-timeline__cell={true}>
          <!-- svelte-ignore a11y-no-static-element-interactions -->
          <div
            class:bx--viz-timeline__track={true}
            on:mousemove={onTrackMove}
            on:mouseleave={onTrackLeave}
          >
            {#if cursorAt >= 0 && cursorAt <= 100}
              <span
                class:bx--viz-timeline__cursor={true}
                style:left="{cursorAt}%"
              ></span>
            {/if}
            <slot {index} />
          </div>
        </td>
      </tr>
    {/each}
  </tbody>
  <tfoot aria-hidden="true">
    <tr>
      <td></td>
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
    </tr>
  </tfoot>
</table>
