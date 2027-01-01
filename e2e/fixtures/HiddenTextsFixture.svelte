<script lang="ts">
  import {
    ComboBox,
    Dropdown,
    MultiSelect,
    TreeSelect,
  } from "carbon-components-svelte";

  const items = [
    { id: "0", text: "Hamburg" },
    { id: "1", text: "Kiel" },
  ];
  const props = { labelText: "Port", readonly: true, selectedId: "0" };
</script>

<!-- Each read-only field says so in a text for screen readers only. -->
<div class="scroll">
  <div class="wide">
    <Dropdown {...props} {items} />
    <ComboBox {...props} {items} />
    <MultiSelect labelText="Port" readonly {items} selectedIds={["0"]} />
    <TreeSelect {...props} nodes={items} />
  </div>
</div>

<style>
  .scroll {
    overflow-x: auto;
  }

  .wide {
    display: grid;
    box-sizing: border-box;
    gap: 1rem;
    inline-size: 120rem;
    padding-inline-start: 100rem;
  }
</style>
