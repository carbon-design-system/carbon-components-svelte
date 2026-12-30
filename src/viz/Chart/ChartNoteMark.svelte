<script>
  /**
   * Specify where the mark is, in pixels, and what it says.
   * @type {import("./context.js").ChartNoteMark}
   */
  export let mark;

  $: half = mark.size / 2;
</script>

{#if mark.kind === "anomaly"}
  <path
    class:bx--viz-anomalies__marker={true}
    clip-path={mark.clip}
    d="M{mark.x},{mark.y - half}l{half},{half}l{-half},{half}l{-half},{-half}Z"
  />
{:else}
  <circle
    class:bx--viz-annotations__point={true}
    class:bx--viz-annotations__point--error={mark.kind === "error"}
    class:bx--viz-annotations__point--warning={mark.kind === "warning"}
    class:bx--viz-annotations__point--success={mark.kind === "success"}
    class:bx--viz-annotations__point--info={mark.kind === "info"}
    cx={mark.x}
    cy={mark.y}
    r={half}
  />
{/if}
