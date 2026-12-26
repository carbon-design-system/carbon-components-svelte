<script lang="ts">
  import {
    ContextMenu,
    ContextMenuOption,
    OverflowMenu,
    OverflowMenuItem,
  } from "carbon-components-svelte";
</script>

<OverflowMenu open iconDescription="Invoice actions">
  <OverflowMenuItem text="Rename" shortcut="F2" />
  <OverflowMenuItem data-testid="overflow-item" text="Print" shortcut="mod+p" />
</OverflowMenu>

<ContextMenu open x={320} y={16} labelText="Invoice">
  <ContextMenuOption labelText="Rename" shortcut="F2" />
  <ContextMenuOption
    data-testid="context-item"
    labelText="Print"
    shortcut="mod+p"
  />
</ContextMenu>
