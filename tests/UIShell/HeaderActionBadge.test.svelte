<script lang="ts">
  import BadgeIndicator from "carbon-components-svelte/BadgeIndicator/BadgeIndicator.svelte";
  import HeaderAction from "carbon-components-svelte/UIShell/HeaderAction.svelte";
</script>

<HeaderAction iconDescription="Notifications">
  <BadgeIndicator slot="badge" count={2} />
  <p>Panel</p>
</HeaderAction>
