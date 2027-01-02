<script lang="ts">
  import RadioButton from "carbon-components-svelte/RadioButton/RadioButton.svelte";
  import RadioButtonGroup from "carbon-components-svelte/RadioButtonGroup/RadioButtonGroup.svelte";
  import TextInput from "carbon-components-svelte/TextInput/TextInput.svelte";
  import ThemeGrid from "carbon-components-svelte/devtools/ThemeGrid.svelte";
  import type { ComponentProps } from "svelte";

  type Props = ComponentProps<ThemeGrid>;

  export let themes: Props["themes"] = undefined;
  export let surfaces: Props["surfaces"] = undefined;
</script>

<ThemeGrid id="grid" {themes} {surfaces} let:theme let:surface let:id>
  <TextInput labelText="{theme} {surface}" data-cell={id} />
  <RadioButtonGroup legendText="Plan" selected="standard">
    <RadioButton labelText="Standard" value="standard" />
    <RadioButton labelText="Premium" value="premium" />
  </RadioButtonGroup>
</ThemeGrid>
