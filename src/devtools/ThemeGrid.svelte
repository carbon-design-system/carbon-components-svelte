<script>
  /**
   * @typedef {"background" | "layer-01" | "layer-02" | "layer-03" | "field-01" | "field-02" | "field-03"} ThemeGridSurface
   * @slot {{ theme: import("../Theme/Theme.svelte").CarbonTheme; surface: ThemeGridSurface; id: string }}
   */

  /**
   * ThemeGrid renders its content once per theme, side by side, to compare a
   * component's colors, borders and states without switching the page.
   * It is for a page that shows your components or a visual test, not for an
   * app's screens. Needs `carbon-components-svelte/css/all.css` and
   * `carbon-components-svelte/css/devtools.css`.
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
   * Specify the surfaces to show in each theme. Each is painted with its
   * token, and its content takes the tokens one level up, as in a `Layer`.
   * Each shows its name, unless the page (`"background"`) is the only one.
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
   * The level of what stands on the surface. Carbon has three, so the third
   * surface keeps the third.
   * @type {Record<ThemeGridSurface, import("../Layer/Layer.svelte").LayerLevel>}
   */
  const LEVELS = {
    background: 0,
    "layer-01": 1,
    "layer-02": 2,
    "layer-03": 2,
    "field-01": 1,
    "field-02": 2,
    "field-03": 2,
  };

  $: labelled = surfaces.length !== 1 || surfaces[0] !== "background";
</script>

<div
  class:bx--theme-grid={true}
  {...$$restProps}
  style:--ccs-theme-grid-min-width={minWidth}
  style:--ccs-theme-grid-rows={surfaces.length + 1}
>
  {#each themes as theme (theme)}
    <ThemeZone
      {theme}
      role="group"
      aria-labelledby="{id}-{theme}"
      class="bx--theme-grid__theme"
    >
      <div
        id="{id}-{theme}"
        class:bx--theme-grid__name={true}
        class:bx--theme-grid__name--apart={surfaces[0] !== "background"}
      >
        {themeLabels[theme]}
      </div>
      {#each surfaces as surface (surface)}
        {@const cellId = `${id}-${theme}-${surface}`}
        <Layer
          level={LEVELS[surface]}
          role={labelled ? "group" : undefined}
          aria-labelledby={labelled ? `${cellId}-name` : undefined}
          class="bx--theme-grid__surface"
          style="background-color: var(--cds-{surface})"
        >
          {#if labelled}
            <div id="{cellId}-name" class:bx--theme-grid__surface-name={true}>
              {surface}
            </div>
          {/if}
          <slot {theme} {surface} id={cellId} />
        </Layer>
      {/each}
    </ThemeZone>
  {/each}
</div>
