<script>
  /** @type {string} */
  export let name;

  /**
   * Number of results, as text.
   * @type {string | undefined}
   */
  export let count = undefined;
</script>

<span
  class:bx--filter-panel__option={true}
  class:bx--filter-panel__option--none={count === "0"}
>
  <span class:bx--filter-panel__option-name={true}>{name}</span>
  {#if count !== undefined}
    <span class:bx--filter-panel__count={true}><bdi>{count}</bdi></span>
  {/if}
</span>
