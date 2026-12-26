<script lang="ts">
  import {
    ComboBox,
    Dropdown,
    FluidForm,
    MultiSelect,
    Select,
    SelectItem,
    TextInput,
    TimePicker,
  } from "carbon-components-svelte";

  const items = [{ id: "he", text: "Hessen" }];
</script>

<FluidForm>
  <div style="display: grid; grid-template-columns: repeat(8, minmax(0, 1fr));">
    <TextInput labelText="Town" value="Fulda" />
    <Dropdown labelText="Region" selectedId="he" {items} />
    <ComboBox labelText="Company" selectedId="he" {items} />
    <Select labelText="Country">
      <SelectItem value="de" text="Germany" />
    </Select>
    <MultiSelect labelText="Sites" label="Choose sites" {items} />
    <MultiSelect
      labelText="Regions"
      selectionDisplay="names"
      selectedIds={["he"]}
      {items}
    />
    <MultiSelect filterable labelText="Owners" value="Hes" {items} />
    <TimePicker labelText="Start" value="09:30" />
  </div>
</FluidForm>
