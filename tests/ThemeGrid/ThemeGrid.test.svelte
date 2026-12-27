<script lang="ts">
  import TextInput from "carbon-components-svelte/TextInput/TextInput.svelte";
  import ThemeGrid from "carbon-components-svelte/ThemeGrid/ThemeGrid.svelte";
  import type { ComponentProps } from "svelte";

  type Props = ComponentProps<ThemeGrid>;

  export let themes: Props["themes"] = undefined;
  export let surfaces: Props["surfaces"] = undefined;
</script>

<ThemeGrid {themes} {surfaces} let:theme let:surface>
  <TextInput labelText="{theme} {surface}" />
</ThemeGrid>
