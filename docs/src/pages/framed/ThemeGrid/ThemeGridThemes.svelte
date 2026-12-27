<script>
  import { InlineNotification, ThemeGrid } from "carbon-components-svelte";
</script>

<ThemeGrid themes={["white", "g100"]} minWidth="18rem">
  <InlineNotification
    lowContrast
    kind="warning"
    title="Certificate ends in 3 days"
    hideCloseButton
  />
</ThemeGrid>
