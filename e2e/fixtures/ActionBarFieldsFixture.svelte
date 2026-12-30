<script lang="ts">
  import {
    ActionBar,
    ActionBarButton,
    ActionBarItem,
    Dropdown,
    Search,
  } from "carbon-components-svelte";
  import Add from "carbon-icons-svelte/lib/Add.svelte";
  import Copy from "carbon-icons-svelte/lib/Copy.svelte";
  import Play from "carbon-icons-svelte/lib/Play.svelte";

  let dropdownId = "a";
  let query = "";
</script>

<div id="fields" style="width: 720px; max-width: 100%">
  <ActionBar labelText="Table tools">
    <ActionBarButton labelText="Add row" icon={Add} />
    <ActionBarItem>
      <Dropdown
        size="sm"
        hideLabel
        labelText="Style"
        bind:selectedId={dropdownId}
        items={[
          { id: "a", text: "Paragraph" },
          { id: "b", text: "Heading" },
        ]}
      />
    </ActionBarItem>
    <ActionBarItem>
      <Search
        size="sm"
        labelText="Find"
        placeholder="Find"
        bind:value={query}
      />
    </ActionBarItem>
    <ActionBarButton labelText="Copy" icon={Copy} />
  </ActionBar>
</div>

<!-- Safari tabs to a button only with an explicit tabindex. -->
<button type="button" id="after" tabindex="0">After</button>

<div id="toggles">
  {#each [false, true] as flush (flush)}
    <ActionBar {flush} labelText={flush ? "Log, flush" : "Log"}>
      <ActionBarButton labelText="Wrap lines" pressed />
      <ActionBarButton
        labelText="Live"
        icon={Play}
        iconOnly={false}
        iconPosition="start"
        pressed
      />
      <ActionBarButton labelText="Clear" />
    </ActionBar>
  {/each}
</div>
