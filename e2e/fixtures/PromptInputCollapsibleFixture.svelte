<script lang="ts">
  import { MenuButton, MenuItem, PromptInput } from "carbon-components-svelte";

  let sent = "";
</script>

<div style="max-width: 560px">
  <button type="button">Canvas</button>
  <PromptInput
    collapsible
    shortcut="/"
    labelText="Tell 5 agents"
    value={"Bend the antennae.\nKeep the lid.\nThen stop."}
    on:submit={(event) => (sent = event.detail.text)}
  >
    <MenuButton slot="tools" kind="ghost" size="sm" labelText="Model">
      <MenuItem>Granite 4</MenuItem>
      <MenuItem>Granite 3</MenuItem>
    </MenuButton>
  </PromptInput>
  <output data-testid="sent">{sent}</output>
</div>
