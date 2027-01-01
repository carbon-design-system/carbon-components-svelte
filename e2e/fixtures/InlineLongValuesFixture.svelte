<script lang="ts">
  import {
    Dropdown,
    MultiSelect,
    Select,
    SelectItem,
    Stack,
    Toolbar,
    ToolbarContent,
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
  const word = "Zahlungsverkehrsabwicklungsgesellschaft";
  const labels = ["Region", "Responsible partner bank"];
  const states = [
    {},
    { helperText: words },
    { invalid: true, invalidText: words },
  ];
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
<div data-testid="labels">
  {#each [160, 240, 400] as width (width)}
    <Stack gap={5} style="inline-size: min({width}px, 100%)">
      <Dropdown {...one} labelText={word} selectedId="north" />
      <Dropdown {...one} labelText={word} selectedId="north" clearable />
      <Dropdown
        {...one}
        labelText={word}
        selectedId="north"
        invalid
        invalidText="Choose a region with an open port"
      />
      <MultiSelect {...several} labelText={word} label="Ports" />
      <MultiSelect {...several} labelText={word} selectionDisplay="names" />
      <MultiSelect
        {...several}
        labelText={word}
        label="Ports"
        selectedIds={["kiel"]}
        selectionDisplay="tags"
      />
      <TreeSelect {...tree} labelText={word} selectedId="north" />
      <TreeSelect
        {...tree}
        labelText={word}
        selectedId="north"
        layout="columns"
      />
    </Stack>
  {/each}
</div>
<div data-testid="whole-words">
  <MultiSelect
    {...several}
    label="Ports"
    selectedIds={["kiel"]}
    selectionDisplay="tags"
  />
  {#each labels as labelText (labelText)}
    <div class="row">
      <span>{words}</span>
      <Dropdown {...one} {labelText} selectedId="north" />
    </div>
    <table>
      <tbody>
        <tr>
          <td>{words}</td>
          <td><Dropdown {...one} {labelText} selectedId="north" /></td>
        </tr>
      </tbody>
    </table>
    <Toolbar>
      <ToolbarContent>
        <Dropdown {...one} {labelText} selectedId="north" />
      </ToolbarContent>
    </Toolbar>
  {/each}
</div>
<Stack gap={5} data-testid="messages">
  <Dropdown {...one} helperText={words} />
  <Dropdown {...one} selectedId="kiel" invalid invalidText={words} />
  <TreeSelect {...tree} helperText={words} />
</Stack>
<Stack gap={5} data-testid="same-place">
  {#each [undefined, words] as helperText (helperText)}
    <Dropdown {...one} labelText={labels[1]} selectedId="kiel" {helperText} />
    <MultiSelect
      {...several}
      labelText={labels[1]}
      selectionDisplay="names"
      selectedIds={["kiel"]}
      {helperText}
    />
    <MultiSelect
      {...several}
      hideLabel
      selectionDisplay="names"
      selectedIds={["kiel"]}
      {helperText}
    />
    <MultiSelect
      {...several}
      filterable
      placeholder="Ports"
      hideLabel
      {helperText}
    />
    <TreeSelect {...tree} filterable hideLabel selectedId="kiel" {helperText} />
  {/each}
</Stack>
<div data-testid="pairs">
  {#each [160, 320, 600] as width (width)}
    <Stack gap={5} style="inline-size: min({width}px, 100%)">
      {#each [...labels, word] as labelText (labelText)}
        {#each states as state (state)}
          {#each items as item (item.id)}
            <Dropdown {...one} {...state} {labelText} selectedId={item.id} />
            <Select {...state} inline {labelText}>
              <SelectItem value={item.id} text={item.text} />
            </Select>
          {/each}
        {/each}
      {/each}
    </Stack>
  {/each}
  {#each labels as labelText (labelText)}
    <div style="overflow-x: auto">
      <table>
        <tbody>
          <tr>
            <td>{words}</td>
            <td><Dropdown {...one} {labelText} selectedId="north" /></td>
          </tr>
        </tbody>
      </table>
      <table>
        <tbody>
          <tr>
            <td>{words}</td>
            <td>
              <Select inline {labelText}>
                <SelectItem value="north" text={items[0].text} />
              </Select>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  {/each}
</div>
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
  [data-testid="labels"],
  [data-testid="whole-words"] {
    margin-block-start: 2rem;
  }

  [data-testid="whole-words"] {
    inline-size: 200px;
    overflow-x: auto;
  }

  .row {
    display: flex;
    gap: 1rem;
  }

  :global([data-testid="messages"]),
  :global([data-testid="same-place"]) {
    margin-block-start: 2rem;
  }

  .scroll {
    margin-block-start: 2rem;
    overflow-x: auto;
  }

  table {
    inline-size: 100%;
  }
</style>
