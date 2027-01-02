<script>
  import { InlineNotification } from "carbon-components-svelte";
  import { ThemeGrid } from "carbon-components-svelte/devtools";
</script>

<ThemeGrid themes={["white", "g100"]} minWidth="18rem">
  <InlineNotification
    lowContrast
    kind="warning"
    title="Certificate ends in 3 days"
    hideCloseButton
  />
</ThemeGrid>
