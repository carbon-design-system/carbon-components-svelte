<script lang="ts">
  import {
    ComboBox,
    DatePicker,
    DatePickerInput,
    FluidForm,
    MultiSelect,
    NumberInput,
    Select,
    SelectItem,
    TextInput,
    TimePicker,
  } from "carbon-components-svelte";

  const items = [{ id: "he", text: "Hessen" }];
  const states = [
    { name: "invalid", props: { invalid: true, invalidText: "Missing" } },
    { name: "warn", props: { warn: true, warnText: "Check this" } },
  ];
</script>

<FluidForm>
  {#each states as { name, props } (name)}
    <div
      data-testid={name}
      style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr)); align-items: start; gap: 1rem; margin-bottom: 1rem"
    >
      <div><TextInput labelText="Postal code" value="37269" {...props} /></div>
      <div>
        <DatePicker datePickerType="single" value="12/28/2026">
          <DatePickerInput labelText="Pickup" {...props} />
        </DatePicker>
      </div>
      <div>
        <DatePicker datePickerType="simple" value="12/28/2026">
          <DatePickerInput labelText="Delivery" {...props} />
        </DatePicker>
      </div>
      <div><NumberInput labelText="Boxes" value={4} {...props} /></div>
      <div>
        <Select labelText="Region" {...props}>
          <SelectItem value="he" text="Hessen" />
        </Select>
      </div>
      <div>
        <ComboBox labelText="Depot" selectedId="he" {items} {...props} />
      </div>
      <div>
        <MultiSelect labelText="Stops" label="Choose" {items} {...props} />
      </div>
      <div><TimePicker labelText="Time" value="09:30" {...props} /></div>
    </div>
  {/each}
</FluidForm>
