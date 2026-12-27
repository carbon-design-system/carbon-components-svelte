<script lang="ts">
  import ContextMenu from "carbon-components-svelte/ContextMenu/ContextMenu.svelte";
  import ContextMenuDivider from "carbon-components-svelte/ContextMenu/ContextMenuDivider.svelte";
  import ContextMenuOption from "carbon-components-svelte/ContextMenu/ContextMenuOption.svelte";
  import CopyFile from "carbon-icons-svelte/lib/CopyFile.svelte";
  import TrashCan from "carbon-icons-svelte/lib/TrashCan.svelte";
</script>

<ContextMenu open x={100} y={100}>
  <ContextMenuOption labelText="Copy" icon={CopyFile} />
  <ContextMenuOption labelText="Plain" />
  <ContextMenuDivider />
  <ContextMenuOption kind="danger" labelText="Delete" icon={TrashCan} />
</ContextMenu>
