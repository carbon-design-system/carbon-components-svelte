<script>
  /** Set to `false` to render the field with nothing around it */
  export let enabled = true;

  /** Set to `true` while there is text under the field */
  export let text = false;
</script>

{#if enabled}
  <div class:bx--search-wrapper={true} class:bx--search-wrapper--text={text}>
    <slot />
  </div>
{:else}
  <slot />
{/if}
