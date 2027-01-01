<script lang="ts">
  import {
    Button,
    Dropdown,
    MultiSelect,
    Toolbar,
    ToolbarContent,
    ToolbarSearch,
    TreeSelect,
  } from "carbon-components-svelte";

  const items = [
    { id: "any", text: "Any state" },
    { id: "open", text: "Open" },
  ];
  const nodes = [
    {
      id: "north",
      text: "North",
      nodes: [
        { id: "hamburg", text: "Hamburg" },
        { id: "bremen", text: "Bremen" },
      ],
    },
    { id: "south", text: "South", nodes: [{ id: "munich", text: "Munich" }] },
  ];
  const states = {
    plain: {},
    small: { size: "sm" },
    compact: { size: "xs" },
    disabled: { disabled: true },
    readonly: { readonly: true },
    invalid: { invalid: true, invalidText: "Choose one" },
    warning: { warn: true, warnText: "Check this" },
    help: { helperText: "Where it was sent" },
  } as const;
  const tree = { type: "inline", labelText: "Region", nodes } as const;
</script>

<div class="scroll">
  <div class="wide">
    {#each Object.entries(states) as [name, state] (name)}
      <div class="row" data-testid="{name}-single">
        <Dropdown
          type="inline"
          labelText="Region"
          items={[{ id: "h", text: "Hamburg" }]}
          selectedId="h"
          {...state}
        />
        <TreeSelect {...tree} selectedId="hamburg" {...state} />
        <TreeSelect {...tree} filterable selectedId="hamburg" {...state} />
      </div>
      <div class="row" data-testid="{name}-checkbox">
        <MultiSelect
          type="inline"
          labelText="Region"
          selectionDisplay="names"
          items={[{ id: "h", text: "Hamburg" }]}
          selectedIds={["h"]}
          {...state}
        />
        <TreeSelect
          {...tree}
          selectionMode="checkbox"
          checkedIds={["hamburg"]}
          {...state}
        />
        <TreeSelect
          {...tree}
          selectionMode="checkbox"
          filterable
          checkedIds={["hamburg"]}
          {...state}
        />
      </div>
    {/each}
    <div class="row" data-testid="columns">
      <TreeSelect {...tree} layout="columns" selectedId="hamburg" />
    </div>
    {#each ["default", "sm", "xs"] as const as size (size)}
      <Toolbar {size} data-testid="toolbar-{size}">
        <ToolbarContent>
          <ToolbarSearch persistent />
          <Dropdown
            type="inline"
            hideLabel
            labelText="State"
            selectedId="any"
            {items}
          />
          <TreeSelect {...tree} hideLabel selectedId="hamburg" />
          <Button>Export</Button>
        </ToolbarContent>
      </Toolbar>
    {/each}
  </div>
</div>

<style>
  .scroll {
    overflow-x: auto;
  }

  .wide {
    display: grid;
    gap: 1rem;
    inline-size: 64rem;
    padding: 1rem;
  }

  .row {
    display: flex;
    align-items: flex-start;
    gap: 3rem;
  }
</style>
