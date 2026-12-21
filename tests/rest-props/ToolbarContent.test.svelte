<script lang="ts">
  import Button from "carbon-components-svelte/Button/Button.svelte";
  import Toolbar from "carbon-components-svelte/DataTable/Toolbar.svelte";
  import ToolbarContent from "carbon-components-svelte/DataTable/ToolbarContent.svelte";
</script>

<Toolbar ariaLabel="Actions">
  <ToolbarContent {...$$restProps}>
    <Button>Create</Button>
  </ToolbarContent>
</Toolbar>
