<script>
  /** @restProps {span} */

  /**
   * Specify the time range the strip covers, such as a day. Share one domain
   * across rows so the runs compare.
   * @type {readonly [import("../utils/run-strip.js").RunStripTime, import("../utils/run-strip.js").RunStripTime]}
   */
  export let domain;

  /**
   * Specify when it ran. What lies outside the domain is cut.
   * @type {ReadonlyArray<import("../utils/run-strip.js").RunStripRun>}
   */
  export let runs = [];

  /**
   * Specify when it waited or was stuck, drawn as a thin line below the runs.
   * @type {ReadonlyArray<import("../utils/run-strip.js").RunStripWait>}
   */
  export let waits = [];

  /**
   * Specify the current time, where runs and waits without an `end` stop. A
   * line marks it. Without it, they go on to the end of the domain.
   * @type {import("../utils/run-strip.js").RunStripTime | undefined}
   */
  export let now = undefined;

  /**
   * Specify the accessible name. The number of runs, the last one, and the
   * wait are appended to it. Leave empty to mark the graphic as decorative.
   */
  export let label = "";

  /**
   * Specify the size.
   * @type {"sm" | "md" | "lg"}
   */
  export let size = "md";

  /**
   * Specify how times are written in the accessible name.
   * @type {Intl.DateTimeFormatOptions}
   */
  export let timeFormat = { timeStyle: "short" };

  /** Set to `true` to read and write times in UTC */
  export let utc = false;

  /**
   * Specify the locale.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /**
   * Override the words used in the accessible name: "2 runs, last 13:10 to
   * 14:00. Stuck since 14:00". `waiting` is for a wait of kind `"info"`, and
   * `stuck` for `"error"`. `locale` is the one of this component or
   * of `setLocaleContext`.
   * @type {{ runs?: (count: number, locale?: string) => string; last?: string; to?: string; since?: string; waiting?: string; stuck?: string }}
   */
  export let translations = {};

  /**
   * Obtain a reference to the HTML element.
   * @bindable readonly
   * @type {null | HTMLSpanElement}
   */
  export let ref = null;

  import { getDateTimeFormatter } from "../../utils/intl-formatter-cache.js";
  import { getLocaleContext } from "../../utils/locale-context.js";
  import { layoutRunStrip } from "../utils/run-strip.js";
  import { vizColor } from "../utils/tokens.js";

  const localeContext = getLocaleContext();

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: layout = layoutRunStrip({ domain, runs, waits, now, utc });
  // A later wait must not cover the line of one that is stuck.
  $: drawnWaits = [
    ...layout.waits.filter(({ item }) => item.kind !== "error"),
    ...layout.waits.filter(({ item }) => item.kind === "error"),
  ];
  $: clock = getDateTimeFormatter(effectiveLocale, {
    ...timeFormat,
    ...(utc && { timeZone: "UTC" }),
  });
  $: words = {
    runs: (
      /** @type {number} */ count,
      /** @type {string | undefined} */ locale,
    ) =>
      count === 0
        ? "No runs"
        : `${count.toLocaleString(locale)} ${count === 1 ? "run" : "runs"}`,
    last: "last",
    to: "to",
    since: "since",
    waiting: "Waiting",
    stuck: "Stuck",
    ...translations,
  };
  $: name = label
    ? `${label}: ${describe(layout, words, clock, effectiveLocale)}`
    : undefined;

  /**
   * @param {import("../utils/run-strip.js").RunStripLayout} layout
   * @param {Required<typeof translations>} words
   * @param {Intl.DateTimeFormat} clock
   * @param {string | undefined} locale
   */
  function describe({ runs, waits }, words, clock, locale) {
    const when = (/** @type {{ start: number; end: number | null }} */ part) =>
      part.end === null
        ? `${words.since} ${clock.format(part.start)}`
        : `${clock.format(part.start)} ${words.to} ${clock.format(part.end)}`;
    const lastRun = runs[runs.length - 1];
    const count = words.runs(runs.length, locale);
    const open = waits.filter(({ end }) => end === null);
    return [
      lastRun
        ? `${count}, ${runs.length > 1 ? `${words.last} ` : ""}${when(lastRun)}`
        : count,
      ...(open.length > 0 ? open : waits.slice(-1)).map(
        (wait) =>
          `${wait.item.kind === "error" ? words.stuck : words.waiting} ${when(wait)}`,
      ),
    ].join(". ");
  }
</script>

<span
  bind:this={ref}
  class:bx--viz-run-strip={true}
  class:bx--viz-run-strip--sm={size === "sm"}
  class:bx--viz-run-strip--lg={size === "lg"}
  role={label ? "img" : undefined}
  aria-label={name}
  aria-hidden={label ? undefined : "true"}
  {...$$restProps}
>
  {#each layout.runs as run (run.id)}
    <span
      class:bx--viz-run-strip__run={true}
      class:bx--viz-run-strip__run--colored={run.item.color !== undefined}
      style:--bx-viz-color={run.item.color === undefined
        ? undefined
        : vizColor(run.item.color)}
      style:--bx-viz-pct={run.pct}
      style:--bx-viz-length={run.size}
    ></span>
  {/each}
  {#each drawnWaits as wait (wait.id)}
    <span
      class:bx--viz-run-strip__wait={true}
      class:bx--viz-run-strip__wait--error={wait.item.kind === "error"}
      style:--bx-viz-pct={wait.pct}
      style:--bx-viz-length={wait.size}
    ></span>
  {/each}
  {#if layout.nowPct !== null}
    <span class:bx--viz-run-strip__now={true} style:--bx-viz-pct={layout.nowPct}
    ></span>
  {/if}
</span>
