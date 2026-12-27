<script>
  import Column from "./Column.svelte";
  import Grid from "./Grid.svelte";
  import Row from "./Row.svelte";

  /**
   * @restProps {div}
   */

  /** Set to `true` to show the overlay. The caller controls this; GridOverlay never toggles its own visibility (no keyboard shortcut, no internal state). */
  export let open = false;

  /** Set to `true` to match a condensed Grid. */
  export let condensed = false;

  /** Set to `true` to match a narrow Grid. */
  export let narrow = false;

  /** Set to `true` to match a fullWidth Grid. */
  export let fullWidth = false;

  /** Set to `true` to shade each column's gutter padding darker than its content area. */
  export let gutters = false;

  $: overlayClass = [
    $$restProps.class,
    "bx--grid-overlay",
    gutters && "bx--grid-overlay--gutters",
  ]
    .filter(Boolean)
    .join(" ");
</script>

{#if open}
  <Grid {condensed} {narrow} {fullWidth} {...$$restProps} class={overlayClass}>
    <Row class="bx--grid-overlay__row">
      <!-- A span of 0 hides the columns past 4 at sm and 8 at md. -->
      <!-- eslint-disable-next-line svelte/no-index-key -- the columns never change -->
      {#each Array(16) as _, i (i)}
        <Column
          sm={i < 4 ? 1 : 0}
          md={i < 8 ? 1 : 0}
          lg={1}
          xlg={1}
          max={1}
          class="bx--grid-overlay__col"
        />
      {/each}
    </Row>
  </Grid>
{/if}
