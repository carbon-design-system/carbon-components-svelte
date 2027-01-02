<script lang="ts">
  import "carbon-components-svelte/css/devtools.css";
  import {
    Button,
    Dropdown,
    RadioButton,
    RadioButtonGroup,
    Stack,
    TextInput,
  } from "carbon-components-svelte";
  import { ThemeGrid } from "carbon-components-svelte/devtools";
  import TrashCan from "carbon-icons-svelte/lib/TrashCan.svelte";

  const layerFirst = new URLSearchParams(location.search).has("first");
</script>

<ThemeGrid
  surfaces={layerFirst ? ["layer-01"] : ["background", "layer-01", "field-01"]}
  let:theme
  let:surface
>
  <Stack gap={5}>
    <TextInput
      labelText="Cluster"
      value="payments-core"
      invalid={theme === "g90" && surface === "background"}
      invalidText="There is no cluster with this name in the region that you chose"
    />
    {#if surface === "background"}
      <Dropdown
        labelText="Region"
        portalMenu
        selectedId="de"
        items={[
          { id: "de", text: "Frankfurt" },
          { id: "us", text: "Dallas" },
        ]}
      />
      <RadioButtonGroup legendText="Plan" selected="standard">
        <RadioButton labelText="Standard" value="standard" />
        <RadioButton labelText="Premium" value="premium" />
      </RadioButtonGroup>
    {/if}
    <div>
      <Button
        size="small"
        kind="danger-ghost"
        icon={TrashCan}
        iconDescription="Delete"
        portalTooltip
      />
    </div>
  </Stack>
</ThemeGrid>
