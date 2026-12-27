<script>
  import { ThemeGrid } from "carbon-components-svelte";
  import { colorTokens } from "carbon-components-svelte/tokens";
</script>

<ThemeGrid minWidth="10rem" let:theme>
  <span class="swatch"></span>
  link-primary<br />
  {colorTokens["link-primary"][theme]}
</ThemeGrid>

<style>
  .swatch {
    display: block;
    block-size: 2rem;
    background: var(--cds-link-primary);
    margin-block-end: 0.5rem;
  }
</style>
