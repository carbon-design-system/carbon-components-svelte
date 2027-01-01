<script lang="ts">
  import { Dropdown, MultiSelect } from "carbon-components-svelte";

  const items = [
    { id: "a", text: "EU Germany" },
    { id: "b", text: "US East" },
  ];
</script>

{#each [{ invalid: true, invalidText: "Fix this" }, { warn: true, warnText: "Check this" }] as status, i}
  <div data-status={status.invalid ? "invalid" : "warn"}>
    <Dropdown
      type="inline"
      labelText="Region"
      {items}
      selectedId="a"
      {...status}
    />
    <Dropdown
      type="inline"
      clearable
      labelText="Region"
      {items}
      selectedId="a"
      {...status}
    />
    <MultiSelect
      type="inline"
      labelText="Regions"
      {items}
      selectedIds={["a"]}
      {...status}
    />
  </div>
{/each}

<div data-status="none">
  <Dropdown type="inline" clearable labelText="Region" {items} selectedId="a" />
</div>

<div data-testid="same">
  <Dropdown type="inline" labelText="Region" {items} selectedId="a" />
  <MultiSelect type="inline" labelText="Regions" label="EU Germany" {items} />
</div>
