<script>
  import { RadioButton, RadioButtonGroup } from "carbon-components-svelte";
  import { ThemeGrid } from "carbon-components-svelte/devtools";
  import { colorTokens } from "carbon-components-svelte/tokens";
</script>

<ThemeGrid themes={["white", "g10", "g90", "g100"]} let:theme let:id>
  <RadioButtonGroup
    name="{id}-plan"
    legendText="Plan"
    helperText="link-primary is {colorTokens['link-primary'][theme]}"
    selected="standard"
  >
    <RadioButton labelText="Standard" value="standard" />
    <RadioButton labelText="Premium" value="premium" />
  </RadioButtonGroup>
</ThemeGrid>
