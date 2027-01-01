<script lang="ts">
  import {
    Dropdown,
    MultiSelect,
    Stack,
    TreeSelect,
  } from "carbon-components-svelte";

  const items = [
    {
      id: "north",
      text: "Hamburg, Bremen and the other ports on the North Sea",
    },
    { id: "kiel", text: "Kiel" },
  ];
  const one = { type: "inline", labelText: "Region", items } as const;
  const several = { ...one, selectedIds: ["north", "kiel"] } as const;
  const tree = { type: "inline", labelText: "Region", nodes: items } as const;
  const words =
    "The container left the port on Monday and is on its way to the north, with one stop.";
</script>

<Stack gap={5} data-testid="stack">
  <Dropdown {...one} selectedId="north" />
  <Dropdown {...one} selectedId="north" hideLabel />
  <Dropdown {...one} selectedId="north" clearable />
  <Dropdown
    {...one}
    selectedId="north"
    invalid
    invalidText="Choose a region with an open port"
  />
  <MultiSelect {...several} selectionDisplay="names" />
  <MultiSelect {...several} label="Choose the ports where the ship stops" />
  <TreeSelect {...tree} selectedId="north" />
</Stack>
<div class="scroll">
  {#each ["dropdown", "multi-select", "tree-select"] as kind (kind)}
    <table>
      <tbody>
        <tr>
          <td>{words}</td>
          <td>
            {#if kind === "dropdown"}
              <Dropdown {...one} selectedId="north" />
            {:else if kind === "multi-select"}
              <MultiSelect {...several} selectionDisplay="names" />
            {:else}
              <TreeSelect {...tree} selectedId="north" />
            {/if}
          </td>
        </tr>
      </tbody>
    </table>
  {/each}
</div>

<style>
  .scroll {
    margin-block-start: 2rem;
    overflow-x: auto;
  }

  table {
    inline-size: 100%;
  }
</style>
