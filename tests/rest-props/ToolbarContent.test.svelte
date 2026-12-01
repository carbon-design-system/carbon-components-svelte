<script lang="ts">
  import Button from "carbon-components-svelte/Button/Button.svelte";
  import Toolbar from "carbon-components-svelte/DataTable/Toolbar.svelte";
  import ToolbarContent from "carbon-components-svelte/DataTable/ToolbarContent.svelte";
  import type { ComponentProps } from "svelte";

  export let overflow: ComponentProps<Toolbar>["overflow"] = "visible";
</script>

<Toolbar {overflow} ariaLabel="Actions">
  <ToolbarContent {...$$restProps}>
    <Button>Create</Button>
  </ToolbarContent>
</Toolbar>
