<script>
  /**
   * @typedef {"background" | "layer-01" | "layer-02" | "layer-03" | "field-01" | "field-02" | "field-03"} ThemeGridSurface
   * @slot {{ theme: import("../Theme/Theme.svelte").CarbonTheme; surface: ThemeGridSurface }}
   */

  /**
   * ThemeGrid renders its content once per theme, side by side, to compare a
   * component's colors, borders and states without switching the page.
   * Only works with `carbon-components-svelte/css/all.css`.
   *
   * @example
   * ```svelte
   * <ThemeGrid>
   *   <Button kind="ghost">Save</Button>
   * </ThemeGrid>
   * ```
   */

  /**
   * Specify the themes, in order.
   * @type {ReadonlyArray<import("../Theme/Theme.svelte").CarbonTheme>}
   */
  export let themes = ["white", "g10", "g80", "g90", "g100"];

  /**
   * Specify the surfaces to show in each theme. A layer or a field also moves
   * the content to its level, as `Layer` does.
   * @type {ReadonlyArray<ThemeGridSurface>}
   */
  export let surfaces = ["background"];

  /** Specify the narrowest that a theme gets before the themes wrap */
  export let minWidth = "15rem";

  import Layer from "../Layer/Layer.svelte";
  import { themeLabels } from "../Theme/theme-labels.js";
  import ThemeZone from "../ThemeZone/ThemeZone.svelte";
  import { createIdScope } from "../utils/id-scope.js";

  const id = createIdScope($$restProps.id, "theme-grid");

  /**
   * A field sits on the layer below it, so the content of `field-02` is at
   * the level of `layer-01`.
   * @type {Record<ThemeGridSurface, import("../Layer/Layer.svelte").LayerLevel>}
   */
  const LEVELS = {
    background: 0,
    "layer-01": 1,
    "layer-02": 2,
    "layer-03": 2,
    "field-01": 0,
    "field-02": 1,
    "field-03": 2,
  };
</script>

<div
  class:bx--theme-grid={true}
  {...$$restProps}
  style="--ccs-theme-grid-min-width: {minWidth};{$$restProps.style
    ? ` ${$$restProps.style}`
    : ''}"
>
  {#each themes as theme (theme)}
    <ThemeZone
      {theme}
      role="group"
      aria-labelledby="{id}-{theme}"
      class="bx--theme-grid__theme"
    >
      <div id="{id}-{theme}" class:bx--theme-grid__name={true}>
        {themeLabels[theme]}
      </div>
      {#each surfaces as surface (surface)}
        <Layer
          level={LEVELS[surface]}
          class="bx--theme-grid__surface"
          style="background-color: var(--cds-{surface})"
        >
          {#if surfaces.length > 1}
            <div class:bx--theme-grid__surface-name={true}>{surface}</div>
          {/if}
          <slot {theme} {surface} />
        </Layer>
      {/each}
    </ThemeZone>
  {/each}
</div>
