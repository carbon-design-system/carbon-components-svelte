<script lang="ts">
  import {
    ComboBox,
    CopyInput,
    DatePicker,
    DatePickerInput,
    Dropdown,
    FileField,
    InputGroup,
    MultiSelect,
    NumberInput,
    PasswordInput,
    PromptInput,
    Search,
    Select,
    SelectItem,
    TagInput,
    TextArea,
    TextInput,
    TimePicker,
    TimePickerSelect,
  } from "carbon-components-svelte";

  const people = [
    { id: "0", text: "Ada Brandt" },
    { id: "1", text: "Noor Haddad" },
    { id: "2", text: "Jonas Weiss" },
  ];

  const states = [
    { name: "At rest", props: {} },
    { name: "Error", props: { invalid: true, invalidText: "Check this" } },
    { name: "Warning", props: { warn: true, warnText: "Used before" } },
    { name: "Disabled", props: { disabled: true } },
    { name: "Read-only", props: { readonly: true } },
  ];
</script>

<div class="page">
  {#each states as { name, props } (name)}
    <div class="column" data-testid={name}>
      <TextInput labelText={name} value="AC-0931" {...props} />
      <Dropdown labelText="Send by" items={people} selectedId="0" {...props} />
      <ComboBox labelText="Customer" items={people} selectedId="0" {...props} />
      <MultiSelect
        labelText="Copies to"
        label="Choose people"
        items={people}
        selectedIds={["1", "2"]}
        {...props}
      />
      <MultiSelect
        filterable
        labelText="Owners"
        placeholder="Filter people"
        items={people}
        selectedIds={["1"]}
        {...props}
      />
      <Select labelText="Currency" {...props}>
        <SelectItem value="usd" text="US dollar" />
      </Select>
      <NumberInput labelText="Cellos" value={14} {...props} />
      <DatePicker datePickerType="single" value="01/08/2027">
        <DatePickerInput labelText="Due" {...props} />
      </DatePicker>
      <TextArea
        labelText="Note"
        rows={2}
        value="Restringing, second visit"
        {...props}
      />
      <TagInput labelText="Topics" value={["Strings"]} {...props} />
    </div>
  {/each}
  <div class="column" data-testid="more">
    <Search labelText="Find an invoice" value="2042" />
    <PasswordInput labelText="Password" value="cello-1721" />
    <CopyInput labelText="Link" value="example.com/2042" />
    <FileField labelText="Contract" />
    <PromptInput labelText="Ask" placeholder="Ask about an invoice" />
    <TimePicker labelText="Pick-up" value="10:30">
      <TimePickerSelect labelText="AM or PM" value="am">
        <SelectItem value="am" text="AM" />
      </TimePickerSelect>
    </TimePicker>
    <InputGroup legendText="Amount">
      <TextInput hideLabel labelText="Amount" value="420" />
      <Dropdown hideLabel labelText="Currency" items={people} selectedId="0" />
      <ComboBox hideLabel labelText="Payer" items={people} selectedId="1" />
    </InputGroup>
    <DatePicker
      datePickerType="range"
      valueFrom="01/08/2027"
      valueTo="01/15/2027"
    >
      <DatePickerInput labelText="From" />
      <DatePickerInput labelText="To" />
    </DatePicker>
    <Dropdown type="inline" labelText="Sort" items={people} selectedId="0" />
    <TextInput fluid labelText="Fluid" value="AC-0931" />
  </div>
</div>

<style>
  .page {
    --ccs-field-edge: 1px;
    --ccs-field-edge-disabled: var(--cds-border-disabled);
    --ccs-field-line: 2px;
    --ccs-field-pad: 0.75rem;
    --ccs-field-radius: 0.5rem;

    display: grid;
    gap: 2rem;
    grid-template-columns: repeat(auto-fit, minmax(min(18rem, 100%), 1fr));
  }

  .column {
    display: flex;
    min-width: 0;
    flex-direction: column;
    gap: 1.5rem;
  }
</style>
