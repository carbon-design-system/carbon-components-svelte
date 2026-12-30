<script lang="ts">
  import ActionBar from "carbon-components-svelte/ActionBar/ActionBar.svelte";
  import ActionBarButton from "carbon-components-svelte/ActionBar/ActionBarButton.svelte";
  import BadgeIndicator from "carbon-components-svelte/BadgeIndicator/BadgeIndicator.svelte";
  import type { ComponentProps } from "svelte";

  export let barSize: ComponentProps<ActionBar>["size"] = "md";
  export let size: ComponentProps<BadgeIndicator>["size"] = undefined;
</script>

<ActionBar labelText="Tools" size={barSize}>
  <ActionBarButton labelText="Changes, 3">
    <BadgeIndicator slot="badge" count={3} {size} />
  </ActionBarButton>
</ActionBar>
