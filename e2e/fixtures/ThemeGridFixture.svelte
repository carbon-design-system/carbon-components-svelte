<script lang="ts">
  import { Button, TextInput, ThemeGrid } from "carbon-components-svelte";
</script>

<ThemeGrid surfaces={["background", "layer-01", "field-01"]}>
  <TextInput labelText="Cluster" value="payments-core" />
  <Button size="small">Create</Button>
</ThemeGrid>
