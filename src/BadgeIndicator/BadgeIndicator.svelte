<script>
  /**
   * Specify the badge count.
   * Omit or set to `0` to render an empty dot.
   * A numeric count greater than `999` displays as "999+".
   * Pass a string to override the displayed value (e.g. `"1.2k"`).
   * @type {number | string | undefined}
   */
  export let count = undefined;

  /**
   * Specify what the badge tells. `"error"` is red, for what needs attention.
   * `"info"` is blue, for a plain count.
   * @type {"error" | "info"}
   */
  export let kind = "error";

  /**
   * Specify the size: 16px, or 12px for a button of 24px or 32px, where it
   * covers less of the icon. By default, it is `"sm"` in an `ActionBar` of
   * size `"xs"` or `"sm"`, else `"md"`.
   * @type {"sm" | "md" | undefined}
   */
  export let size = undefined;

  /**
   * Obtain a reference to the HTML element.
   * @bindable readonly
   * @type {null | HTMLDivElement}
   */
  export let ref = null;

  import { getContext, onMount } from "svelte";
  import { readable } from "svelte/store";
  import { HEADER_BADGE_CONTEXT_KEY } from "../constants/context-keys.js";

  /** @type {undefined | import("svelte/store").Writable<undefined | { count: number | string | undefined; kind: "error" | "info" }>} */
  const headerBadge = getContext(HEADER_BADGE_CONTEXT_KEY);
  $: headerBadge?.set({ count, kind });
  onMount(() => () => headerBadge?.set(undefined));

  /** @type {import("svelte/store").Readable<"xs" | "sm" | "md" | "lg">} */
  const barSize = getContext("carbon:ActionBar")?.size ?? readable("md");
  $: isSmall = size ? size === "sm" : $barSize === "xs" || $barSize === "sm";

  $: hasCount =
    (typeof count === "number" && count > 0) ||
    (typeof count === "string" && count.length > 0);
  $: countLabel = typeof count === "number" && count > 999 ? "999+" : count;
</script>

<div
  bind:this={ref}
  {...$$restProps}
  class:bx--badge-indicator={true}
  class:bx--badge-indicator--count={hasCount}
  class:bx--badge-indicator--info={kind === "info"}
  class:bx--badge-indicator--sm={isSmall}
>
  {#if hasCount}
    <!-- Right to left would move the sign of "999+" to its start. -->
    <bdi>{countLabel}</bdi>
  {/if}
</div>
