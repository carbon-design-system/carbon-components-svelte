<script>
  /** Specify the number of lines to render */
  export let lines = 3;

  /** Set to `true` to use the heading size variant */
  export let heading = false;

  /** Set to `true` to use the paragraph size variant */
  export let paragraph = false;

  /** Specify the width of the text (% or px) */
  export let width = "100%";

  /**
   * Set to `true` to remove the bottom margin, such as for a placeholder
   * in a flex or grid row that sets its own spacing. In a paragraph, only
   * the last line loses its margin, so the lines keep their gaps.
   */
  export let noMargin = false;

  /**
   * Set to `true` to use the AI variant, a blue shimmer for content that
   * AI is generating
   */
  export let ai = false;

  const RANDOM = [0.973, 0.153, 0.567];

  $: widthNum = Number.parseInt(width, 10);
  $: widthPx = width.includes("px");
</script>

{#if paragraph}
  <div
    aria-hidden="true"
    {...$$restProps}
    on:click
    on:mouseover
    on:mouseenter
    on:mouseleave
  >
    <!-- eslint-disable svelte/no-index-key -- skeleton lines are placeholders -->
    {#each Array.from({ length: lines }).map((_, i) => {
      const min = widthPx ? Math.max(widthNum - 75, 0) : 0;
      const max = widthPx ? widthNum : 75;
      const rand = `${Math.floor(RANDOM[i % 3] * (max - min + 1)) + min}px`;

      return widthPx ? rand : `calc(${width} - ${rand})`;
    }) as lineWidth, i (i)}
      <!-- eslint-enable svelte/no-index-key -->
      <p
        class:bx--skeleton__text={true}
        class:bx--skeleton__heading={heading}
        class:bx--skeleton__text--no-margin={noMargin && i === lines - 1}
        class:bx--skeleton__text--ai={ai}
        style:width={lineWidth}
      ></p>
    {/each}
  </div>
{:else}
  <p
    aria-hidden="true"
    class:bx--skeleton__text={true}
    class:bx--skeleton__heading={heading}
    class:bx--skeleton__text--no-margin={noMargin}
    class:bx--skeleton__text--ai={ai}
    style:width
    {...$$restProps}
    on:click
    on:mouseover
    on:mouseenter
    on:mouseleave
  ></p>
{/if}
