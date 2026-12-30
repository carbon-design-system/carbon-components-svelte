<script>
  /** Set to `true` to use the vertical variant */
  export let vertical = false;

  /** Set to `true` to specify whether the progress steps should be split equally in size in the div */
  export let spaceEqually = false;

  /** Set to `true` to use the flush variant */
  export let flush = false;

  /**
   * Specify the size of `flush` steps
   * @type {"sm" | "xl"}
   */
  export let size = "xl";

  /** Specify the number of steps to render */
  export let count = 4;
</script>

<ul
  class:bx--progress={true}
  class:bx--progress--vertical={vertical}
  class:bx--progress--space-equal={spaceEqually && !vertical && !flush}
  class:bx--progress--flush={flush}
  class:bx--progress--flush-sm={flush && size === "sm"}
  class:bx--skeleton={true}
  {...$$restProps}
  on:click
  on:mouseover
  on:mouseenter
  on:mouseleave
>
  {#each Array.from({ length: count }, (_, i) => i) as item, index (item)}
    <li
      class:bx--progress-step={true}
      class:bx--progress-step--incomplete={true}
    >
      <div
        class:bx--progress-step-button={true}
        class:bx--progress-step-button--unclickable={true}
      >
        <svg>
          <path d="M 7, 7 m -7, 0 a 7,7 0 1,0 14,0 a 7,7 0 1,0 -14,0"></path>
        </svg>
        <p class:bx--progress-label={true}></p>
        <span class:bx--progress-line={true}></span>
      </div>
    </li>
  {/each}
</ul>
