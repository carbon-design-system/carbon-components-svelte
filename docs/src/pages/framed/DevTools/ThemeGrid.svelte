<script>
  import { Button, Stack, TextInput } from "carbon-components-svelte";
  import { ThemeGrid } from "carbon-components-svelte/devtools";
</script>

<ThemeGrid>
  <Stack gap={5}>
    <TextInput labelText="Cluster" value="payments-core" />
    <TextInput
      labelText="Region"
      value="eu-west-9"
      invalid
      invalidText="There is no such region"
    />
    <div><Button size="small">Create</Button></div>
  </Stack>
</ThemeGrid>
