<script lang="ts">
  import {
    ContextMenu,
    ContextMenuOption,
    OverflowMenu,
    OverflowMenuItem,
  } from "carbon-components-svelte";
</script>

<OverflowMenu
  open
  shortcutVariant="soft"
  iconDescription="Invoice actions"
  data-testid="overflow"
>
  <OverflowMenuItem data-row="plain" text="Print" shortcut="mod+p" />
  <OverflowMenuItem data-row="disabled" text="Hold" shortcut="h" disabled />
  <OverflowMenuItem
    data-row="danger"
    text="Delete"
    shortcut="mod+backspace"
    danger
  />
</OverflowMenu>

<ContextMenu
  open
  shortcutVariant="soft"
  x={380}
  y={16}
  labelText="Invoice"
  data-testid="context"
>
  <ContextMenuOption data-row="plain" labelText="Print" shortcut="mod+p" />
  <ContextMenuOption
    data-row="disabled"
    labelText="Hold"
    shortcut="h"
    disabled
  />
  <ContextMenuOption
    data-row="danger"
    labelText="Delete"
    shortcut="mod+backspace"
    kind="danger"
  />
</ContextMenu>
