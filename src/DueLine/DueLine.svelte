<script>
  /**
   * @restProps {span}
   * @slot {{}} - What stands at `settledAt`, such as the avatar of who settled it. Nothing in it can be focused, as the line is hidden from screen readers.
   */

  /**
   * Specify the first time shown, the same in every row.
   * @type {Date | number}
   */
  export let from;

  /**
   * Specify the last time shown, the same in every row.
   * @type {Date | number}
   */
  export let to;

  /**
   * Specify the current time. Leave unset to follow the clock.
   * @type {Date | number | undefined}
   */
  export let now = undefined;

  /**
   * Specify when it began to wait. A time after `now` starts the line there.
   * @type {Date | number | undefined}
   */
  export let since = undefined;

  /**
   * Specify when it is too late. A time after `to` draws a dotted line up
   * to the edge.
   * @type {Date | number | undefined}
   */
  export let due = undefined;

  /** Specify how many minutes before `due` the line turns into a red block. */
  export let soon = 30;

  /**
   * Specify when it was settled. The line ends there.
   * @type {Date | number | undefined}
   */
  export let settledAt = undefined;

  /** Set to `true` if it can't wait at all. */
  export let urgent = false;

  /**
   * Specify the height. In a `DataTable`, the line is as tall as its row.
   * @type {"xs" | "sm" | "md" | "lg"}
   */
  export let size = "md";

  import { getDueLine, minuteClock, timeShare } from "../utils/due-line.js";
  import { toTimestamp } from "../utils/relative-time.js";

  /** @param {number} share */
  function percent(share) {
    return `${Number((share * 100).toFixed(3))}%`;
  }

  $: start = toTimestamp(from);
  $: end = toTimestamp(to);
  $: current = now == null ? $minuteClock : toTimestamp(now);
  $: line = getDueLine({
    from: start,
    to: end,
    now: current,
    since: toTimestamp(since),
    due: toTimestamp(due),
    settledAt: toTimestamp(settledAt),
    soon,
    urgent,
  });
</script>

<span
  aria-hidden="true"
  class:bx--due-line={true}
  class:bx--due-line--xs={size === "xs"}
  class:bx--due-line--sm={size === "sm"}
  class:bx--due-line--lg={size === "lg"}
  {...$$restProps}
>
  {#if line.waited}
    <span
      class:bx--due-line__waited={true}
      style:inset-inline-start={percent(line.waited.start)}
      style:inline-size={percent(line.waited.end - line.waited.start)}
    ></span>
  {/if}
  {#if line.left}
    <span
      class:bx--due-line__left={true}
      class:bx--due-line__left--later={line.left.kind === "later"}
      class:bx--due-line__left--soon={line.left.kind === "soon"}
      class:bx--due-line__left--overdue={line.left.kind === "overdue"}
      class:bx--due-line__left--urgent={line.left.kind === "urgent"}
      style:--ccs-due-line-start={percent(line.left.start)}
      style:--ccs-due-line-end={percent(1 - line.left.end)}
      style:inline-size={line.left.kind === "urgent"
        ? undefined
        : percent(line.left.end - line.left.start)}
    ></span>
  {/if}
  <span
    class:bx--due-line__now={true}
    style:inset-inline-start={percent(timeShare(current, start, end))}
  ></span>
  {#if line.settled !== undefined}
    <span
      class:bx--due-line__settled={true}
      style:inset-inline-start={percent(line.settled)}
      ><slot><span class:bx--due-line__dot={true}></span></slot></span
    >
  {/if}
</span>
