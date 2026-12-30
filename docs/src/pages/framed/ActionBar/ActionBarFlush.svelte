<script>
  import {
    ActionBar,
    ActionBarButton,
    ActionBarItem,
    ActionBarText,
    Box,
    Search,
    Slider,
    Stack,
  } from "carbon-components-svelte";
  import ChevronDown from "carbon-icons-svelte/lib/ChevronDown.svelte";
  import Download from "carbon-icons-svelte/lib/Download.svelte";
  import Play from "carbon-icons-svelte/lib/Play.svelte";
  import SidePanelOpen from "carbon-icons-svelte/lib/SidePanelOpen.svelte";

  let width = 720;
  let fields = true;
</script>

<Stack gap={6}>
  <Slider
    labelText="Width of the bar"
    min={320}
    max={720}
    step={20}
    bind:value={width}
  />
  <Box width="{width}px" maxWidth="100%">
    <ActionBar flush labelText="Query">
      <ActionBarButton
        labelText="Fields"
        icon={SidePanelOpen}
        pressed={fields}
        on:click={() => (fields = !fields)}
      />
      <ActionBarButton
        labelText="ledger, replica"
        icon={ChevronDown}
        iconOnly={false}
      />
      <ActionBarItem grow minWidth="8rem">
        <Search labelText="Find in rows" placeholder="Find in rows" />
      </ActionBarItem>
      <ActionBarText><strong>6 rows</strong> 84 ms</ActionBarText>
      <ActionBarButton labelText="Download" icon={Download} />
      <ActionBarButton
        labelText="Run"
        icon={Play}
        iconOnly={false}
        iconPosition="start"
        kind="primary"
        pinned
      />
    </ActionBar>
  </Box>
</Stack>
