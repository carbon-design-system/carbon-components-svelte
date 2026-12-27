<script lang="ts">
  import CommandPalette from "carbon-components-svelte/CommandPalette/CommandPalette.svelte";
  import type { ComponentEvents, ComponentProps } from "svelte";

  export let open = true;
  export let query = "";
  export let groups: ComponentProps<CommandPalette>["groups"] = [];
  export let recent: ComponentProps<CommandPalette>["recent"] = [];
  export let shortcut: ComponentProps<CommandPalette>["shortcut"] = undefined;
  export let onSelect: (
    event: ComponentEvents<CommandPalette>["select"],
  ) => void = () => {};
  export let onViewAll: (
    event: ComponentEvents<CommandPalette>["view:all"],
  ) => void = () => {};
  export let onClose: (
    event: ComponentEvents<CommandPalette>["close"],
  ) => void = () => {};
</script>

<button type="button">Opener</button>

<CommandPalette
  bind:open
  bind:query
  {groups}
  {recent}
  {shortcut}
  on:select={onSelect}
  on:view:all={onViewAll}
  on:close={onClose}
/>
