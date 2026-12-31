<script lang="ts">
  import {
    ChangedField,
    Checkbox,
    CheckboxGroup,
    DatePicker,
    DatePickerInput,
    FormRow,
    NumberInput,
    PasswordInput,
    RadioButton,
    RadioButtonGroup,
    Select,
    SelectItem,
    Stack,
    TextArea,
    TextInput,
    Toggle,
  } from "carbon-components-svelte";

  const params = new URLSearchParams(window.location.search);
  // `?changed=1,3` picks the changed fields of a row. All are by default.
  const only = params.get("changed")?.split(",");
  let on = !params.has("saved");
  const is = (field: number, shown: boolean) =>
    shown && (!only || only.includes(String(field)));

  let name = "Billing EMEA";
</script>

<Stack gap={7} style="max-inline-size: 42rem; padding: 1rem">
  <h1 class="bx--visually-hidden">Changed fields</h1>
  {#if params.has("rows")}
    <FormRow data-testid="row">
      <ChangedField changed={is(1, on)} savedText="Billing Europe">
        <TextInput
          labelText="Name of the workspace, as everybody in it sees it"
          value="Billing EMEA"
        />
      </ChangedField>
      <ChangedField changed={is(2, on)} savedText="90 days">
        <NumberInput labelText="Keep for (days)" value={30} />
      </ChangedField>
    </FormRow>
    <FormRow data-testid="mixed">
      <ChangedField changed={is(1, on)} savedText="Berlin">
        <Select labelText="Time zone">
          <SelectItem value="New York" />
        </Select>
      </ChangedField>
      <ChangedField changed={is(2, on)} savedText="January 4, 2027">
        <DatePicker datePickerType="single" value="01/11/2027">
          <DatePickerInput labelText="First report" />
        </DatePicker>
      </ChangedField>
      <TextInput labelText="Owner" value="Priya Raman" />
    </FormRow>
    <FormRow data-testid="messages">
      <ChangedField changed={is(1, on)} savedText="90 days">
        <NumberInput
          labelText="Keep for (days)"
          helperText="1 to 365"
          value={30}
        />
      </ChangedField>
      <ChangedField changed={is(2, on)} savedText="80%">
        <TextInput
          labelText="Warn at"
          value="95"
          warn
          warnText="Only one day of notice."
        />
      </ChangedField>
      <ChangedField changed={is(3, on)} savedText="48,000" invalid>
        <TextInput
          labelText="Budget"
          value="0"
          invalid
          invalidText="Enter an amount."
        />
      </ChangedField>
    </FormRow>
    <FormRow data-testid="groups">
      <ChangedField changed={is(1, on)} savedText="PDF">
        <RadioButtonGroup legendText="Format" selected="csv">
          <RadioButton labelText="PDF" value="pdf" />
          <RadioButton labelText="CSV" value="csv" />
        </RadioButtonGroup>
      </ChangedField>
      <ChangedField changed={is(2, on)} savedText="on">
        <Toggle labelText="Weekly report" />
      </ChangedField>
      <ChangedField changed={is(3, on)} savedText="off">
        <Checkbox labelText="Stop at the budget" checked />
      </ChangedField>
    </FormRow>
    <TextInput labelText="Note" data-testid="last" />
  {:else}
    <div class="grid" data-testid="grid">
      <ChangedField
        changed={on && name !== "Billing Europe"}
        savedText="Billing Europe"
        labelText="Name"
        on:undo={() => (name = "Billing Europe")}
      >
        <TextInput labelText="Name" bind:value={name} />
      </ChangedField>
      <ChangedField changed={on} savedText="90 days" labelText="Keep for">
        <NumberInput
          labelText="Keep reports for (days)"
          helperText="1 to 365"
          hideSteppers
          value={30}
        />
      </ChangedField>
      <ChangedField changed={on} savedText="Berlin" labelText="Time zone">
        <Select labelText="Time zone">
          <SelectItem value="New York" />
        </Select>
      </ChangedField>
      <ChangedField
        changed={on}
        savedText="January 4, 2027"
        labelText="First report"
      >
        <DatePicker datePickerType="single" value="01/11/2027">
          <DatePickerInput labelText="First report" />
        </DatePicker>
      </ChangedField>
      <ChangedField changed={on} savedText="PDF" labelText="Format">
        <RadioButtonGroup legendText="Format" selected="csv">
          <RadioButton labelText="PDF" value="pdf" />
          <RadioButton labelText="CSV" value="csv" />
        </RadioButtonGroup>
      </ChangedField>
      <ChangedField changed={on} savedText="on" labelText="Weekly report">
        <Toggle labelText="Weekly report to all owners" />
      </ChangedField>
      <ChangedField changed={on} savedText="Owners" labelText="Who gets it">
        <CheckboxGroup legendText="Who gets it" selected={["o", "f"]}>
          <Checkbox value="o" labelText="Owners" />
          <Checkbox value="f" labelText="Finance" />
        </CheckboxGroup>
      </ChangedField>
      <ChangedField changed={on} savedText="off" labelText="Stop new jobs">
        <Checkbox labelText="Stop new jobs at the budget" checked />
      </ChangedField>
      <ChangedField
        changed={on}
        savedText="Everything the invoicing service books for Germany, Austria and Switzerland, since the move in 2024"
        labelText="What it is for"
      >
        <TextArea
          labelText="What it is for"
          rows={2}
          value="Invoices of all countries"
        />
      </ChangedField>
      <ChangedField changed={on} savedText="" labelText="Cost center">
        <TextInput labelText="Cost center" value="4711-20" />
      </ChangedField>
      <ChangedField changed={on} labelText="Password">
        <PasswordInput labelText="Password of the mailbox" value="abcdefghij" />
      </ChangedField>
      <ChangedField changed={on} savedText="90 days" invalid>
        <NumberInput
          labelText="Keep reports for (days)"
          hideSteppers
          value={900}
          invalid
          invalidText="Enter 1 to 365 days."
        />
      </ChangedField>
      <ChangedField changed={on} savedText="Billing Europe" readonly>
        <TextInput labelText="Name, read-only" readonly value="Billing EMEA" />
      </ChangedField>
      <ChangedField changed={on} savedText="80%" labelText="Warn at">
        <NumberInput
          labelText="Warn at (% of the budget)"
          hideSteppers
          value={95}
          warn
          warnText="Only one day of notice in most months."
        />
      </ChangedField>
    </div>
  {/if}
  <button type="button" on:click={() => (on = !on)}>Change</button>
</Stack>

<style>
  .grid {
    display: grid;
    gap: 2rem;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  @media (width < 30rem) {
    .grid {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
