<script lang="ts">
  import {
    Checkbox,
    ComboBox,
    CopyInput,
    DatePicker,
    DatePickerInput,
    Dropdown,
    MultiSelect,
    NumberInput,
    NumberRangeInput,
    PasswordInput,
    PinCodeInput,
    RadioButton,
    RadioButtonGroup,
    Search,
    Select,
    SelectItem,
    Slider,
    TagInput,
    TextArea,
    TextInput,
    TimePicker,
    Toggle,
  } from "carbon-components-svelte";

  const items = [{ id: "0", text: "Email" }];
</script>

<!-- Every form field, enabled and disabled, for the forced-colors sweep. -->
<div class="columns">
  {#each [false, true] as disabled}
    <div class="column" data-testid={disabled ? "disabled" : "enabled"}>
      <div data-field="TextInput">
        <TextInput {disabled} labelText="Name" helperText="Help" value="Ada" />
      </div>
      <div data-field="TextInput fluid">
        <TextInput fluid {disabled} labelText="Name" value="Ada" />
      </div>
      <div data-field="PasswordInput">
        <PasswordInput {disabled} labelText="Password" value="secret" />
      </div>
      <div data-field="TextArea">
        <TextArea {disabled} rows={1} labelText="Notes" value="None" />
      </div>
      <div data-field="NumberInput">
        <NumberInput {disabled} labelText="Instances" value={3} />
      </div>
      <div data-field="NumberRangeInput">
        <NumberRangeInput {disabled} labelText="Price" value={[1, 9]} />
      </div>
      <div data-field="Search">
        <Search {disabled} labelText="Search" value="api" />
      </div>
      <div data-field="Select">
        <Select {disabled} labelText="Region" helperText="Help">
          <SelectItem value="a" text="US East" />
        </Select>
      </div>
      <div data-field="Dropdown">
        <Dropdown {disabled} labelText="Contact" {items} selectedId="0" />
      </div>
      <div data-field="ComboBox">
        <ComboBox {disabled} labelText="Contact" {items} selectedId="0" />
      </div>
      <div data-field="MultiSelect">
        <MultiSelect
          {disabled}
          labelText="Contact"
          label="Choose"
          {items}
          selectedIds={["0"]}
        />
      </div>
      <div data-field="MultiSelect filterable">
        <MultiSelect
          filterable
          {disabled}
          labelText="Contact"
          placeholder="Choose"
          {items}
        />
      </div>
      <div data-field="DatePicker">
        <DatePicker datePickerType="single">
          <DatePickerInput
            {disabled}
            labelText="Date"
            placeholder="mm/dd/yyyy"
          />
        </DatePicker>
      </div>
      <div data-field="TimePicker">
        <TimePicker {disabled} labelText="Time" value="10:00" />
      </div>
      <div data-field="PinCodeInput">
        <PinCodeInput
          {disabled}
          labelText="Code"
          count={3}
          code={["1", "2", "3"]}
        />
      </div>
      <div data-field="CopyInput">
        <CopyInput {disabled} labelText="Key" value="abc" />
      </div>
      <div data-field="TagInput">
        <TagInput {disabled} labelText="Teams" value={["Design"]} />
      </div>
      <div data-field="Slider">
        <Slider {disabled} labelText="Volume" value={40} />
      </div>
      <div data-field="RadioButton">
        <RadioButton {disabled} labelText="Weekly" value="weekly" />
        <RadioButton {disabled} checked labelText="Daily" value="daily" />
      </div>
      <div data-field="RadioButtonGroup">
        <RadioButtonGroup {disabled} legendText="Plan" selected="a">
          <RadioButton labelText="Free" value="a" />
          <RadioButton labelText="Paid" value="b" />
        </RadioButtonGroup>
      </div>
      <div data-field="Toggle">
        <Toggle {disabled} labelText="Alerts" />
        <Toggle {disabled} toggled labelText="Backups" />
      </div>
      <div data-field="Checkbox">
        <Checkbox {disabled} labelText="Subscribe" />
      </div>
    </div>
  {/each}
</div>

<style>
  .columns {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr));
    gap: 1.5rem;
    max-width: 760px;
    padding: 1rem;
  }

  .column {
    display: grid;
    gap: 1rem;
    align-content: start;
  }
</style>
