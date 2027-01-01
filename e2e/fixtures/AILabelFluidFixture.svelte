<script lang="ts">
  import {
    AILabel,
    ComboBox,
    DatePicker,
    DatePickerInput,
    Dropdown,
    MultiSelect,
    NumberInput,
    Select,
    SelectItem,
    TextArea,
    TextInput,
  } from "carbon-components-svelte";

  const items = [
    { id: "hamburg", text: "Hamburg" },
    { id: "bremen", text: "Bremen" },
  ];
</script>

<div
  style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr)); gap: 1rem; padding: 1rem; max-width: 40rem"
>
  {#each [false, true] as edited (edited)}
    <div
      data-testid={edited ? "revert" : "label"}
      style="display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 1rem"
    >
      <TextInput fluid labelText="Ship on the bill of lading" value="Aurora">
        <AILabel slot="decorator" {edited} />
      </TextInput>
      <TextArea
        fluid
        labelText="Note on the bill of lading"
        value="Calls at Kiel"
      >
        <AILabel slot="decorator" {edited} />
      </TextArea>
      <NumberInput fluid labelText="Crates on the bill of lading" value={12}>
        <AILabel slot="decorator" {edited} />
      </NumberInput>
      <Select fluid labelText="Port on the bill of lading" selected="hamburg">
        {#each items as item (item.id)}
          <SelectItem value={item.id} text={item.text} />
        {/each}
        <AILabel slot="decorator" {edited} />
      </Select>
      <DatePicker fluid datePickerType="single" value="03/15/2024">
        <DatePickerInput
          labelText="Sails on the bill of lading"
          placeholder="mm/dd/yyyy"
        >
          <AILabel slot="decorator" {edited} />
        </DatePickerInput>
      </DatePicker>
      <Dropdown
        fluid
        labelText="Port on the bill of lading"
        {items}
        selectedId="hamburg"
      >
        <AILabel slot="decorator" {edited} />
      </Dropdown>
      <ComboBox fluid labelText="Port on the bill of lading" {items}>
        <AILabel slot="decorator" {edited} />
      </ComboBox>
      <MultiSelect
        fluid
        labelText="Ports on the bill of lading"
        label="Choose"
        {items}
        selectedIds={["hamburg"]}
      >
        <AILabel slot="decorator" {edited} />
      </MultiSelect>
    </div>
  {/each}
  <div data-testid="range" style="grid-column: 1 / -1">
    <DatePicker
      fluid
      datePickerType="range"
      valueFrom="03/15/2024"
      valueTo="03/18/2024"
    >
      <DatePickerInput labelText="Sails" placeholder="mm/dd/yyyy">
        <AILabel slot="decorator" />
      </DatePickerInput>
      <DatePickerInput labelText="Returns" placeholder="mm/dd/yyyy" />
    </DatePicker>
  </div>
  <div data-testid="range-warn-readonly" style="grid-column: 1 / -1">
    <DatePicker
      fluid
      datePickerType="range"
      valueFrom="03/15/2024"
      valueTo="03/18/2024"
    >
      <DatePickerInput
        labelText="Sails"
        placeholder="mm/dd/yyyy"
        warn
        warnText="Closed today"
      />
      <DatePickerInput labelText="Returns" placeholder="mm/dd/yyyy" readonly>
        <AILabel slot="decorator" />
      </DatePickerInput>
    </DatePicker>
  </div>
</div>
