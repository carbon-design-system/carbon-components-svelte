<script lang="ts">
  import Button from "carbon-components-svelte/Button/Button.svelte";
  import Toolbar from "carbon-components-svelte/DataTable/Toolbar.svelte";
  import ToolbarBatchActions from "carbon-components-svelte/DataTable/ToolbarBatchActions.svelte";
  import ToolbarContent from "carbon-components-svelte/DataTable/ToolbarContent.svelte";
  import type { ComponentProps } from "svelte";

  export let overflow: ComponentProps<Toolbar>["overflow"] = "popover";
  export let moreText: ComponentProps<Toolbar>["moreText"] = undefined;
  export let batchActive = false;
  // The min-width of a control beside the content, such as a search.
  export let reserve = 0;
  export let collapsed = false;
</script>

<Toolbar
  {overflow}
  {...moreText === undefined ? {} : { moreText }}
  ariaLabel="Load balancer actions"
  bind:collapsed
>
  <ToolbarBatchActions active={batchActive}>
    <Button>Restart</Button>
  </ToolbarBatchActions>
  {#if reserve}
    <div data-testid="reserved" style:min-width="{reserve}px"></div>
  {/if}
  <ToolbarContent>
    <Button kind="ghost">Export</Button>
    <Button>Create balancer</Button>
  </ToolbarContent>
</Toolbar>
<button type="button">Outside</button>
<p data-testid="collapsed">{collapsed}</p>
