<script lang="ts">
  import {
    Button,
    DateRangePicker,
    Dropdown,
    MultiSelect,
    Select,
    SelectItem,
    Toolbar,
    ToolbarContent,
    ToolbarSearch,
    TreeSelect,
  } from "carbon-components-svelte";
  import type { DateRangePreset } from "carbon-components-svelte/DateRangePicker/date-presets.js";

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
  const range = { from: "2026-12-01", to: "2026-12-12" };
  const presets: DateRangePreset[] = [
    {
      id: "week",
      label: "First week",
      value: () => [new Date(2026, 11, 1), new Date(2026, 11, 7)],
    },
  ];
  const dates = { type: "inline", labelText: "Period", presets } as const;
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
      {#if name !== "readonly" && name !== "warning"}
        <div class="row" data-testid="{name}-dates">
          <DateRangePicker {...dates} value={range} {...state} />
          <DateRangePicker {...dates} value={{ preset: "week" }} {...state} />
          <DateRangePicker {...dates} {...state} />
        </div>
      {/if}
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
          <DateRangePicker {...dates} hideLabel value={{ preset: "week" }} />
          <Button>Export</Button>
        </ToolbarContent>
      </Toolbar>
    {/each}
    <div style="inline-size: 80rem">
      <Toolbar data-testid="labels">
        <ToolbarContent>
          <Dropdown type="inline" labelText="State" selectedId="any" {items} />
          <Select inline labelText="Carrier">
            <SelectItem value="rail" text="Rail" />
          </Select>
          <TreeSelect {...tree} selectedId="hamburg" />
          <DateRangePicker {...dates} value={range} />
          <MultiSelect
            type="inline"
            labelText="Port"
            label="Any port"
            {items}
            invalid
            invalidText="Choose a port"
          />
          <Dropdown
            type="inline"
            hideLabel
            labelText="Stage"
            selectedId="open"
            {items}
          />
        </ToolbarContent>
      </Toolbar>
    </div>
    <div style="inline-size: 43.5rem">
      <Toolbar data-testid="labels-full">
        <ToolbarContent>
          <ToolbarSearch persistent />
          <Dropdown type="inline" labelText="State" selectedId="any" {items} />
          <Dropdown type="inline" labelText="Stage" selectedId="any" {items} />
          <Dropdown type="inline" labelText="Phase" selectedId="open" {items} />
          <Button>Export</Button>
        </ToolbarContent>
      </Toolbar>
    </div>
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
