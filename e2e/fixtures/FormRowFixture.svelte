<script lang="ts">
  import {
    Button,
    ChangedField,
    Checkbox,
    CheckboxGroup,
    ComboBox,
    DatePicker,
    DatePickerInput,
    Dropdown,
    Form,
    FormItem,
    FormRow,
    FormSection,
    matchWords,
    MultiSelect,
    NumberInput,
    PasswordInput,
    RadioButton,
    RadioButtonGroup,
    Select,
    SelectItem,
    Slider,
    TextArea,
    TextInput,
    TimePicker,
    Toggle,
  } from "carbon-components-svelte";

  const params = new URLSearchParams(window.location.search);
  const layout = params.has("side") ? "side" : undefined;
  const maxWidth = params.has("narrow") ? "22rem" : undefined;
  let invalid = false;
  $: one = { invalid, invalidText: "Choose one." };
  const long = {
    invalid: true,
    invalidText: "Choose a value that no other server has. ".repeat(6),
  };
  const people = ["Amara Okafor", "Jonas Weber", "Priya Raman"].map(
    (text, id) => ({ id, text }),
  );
  const zones = [{ id: "berlin", text: "Europe/Berlin" }];
</script>

<Form
  {layout}
  style={maxWidth && `max-width: ${maxWidth}`}
  on:submit={(e) => {
    e.preventDefault();
    invalid = true;
  }}
>
  <FormSection
    titleText="Access"
    descriptionText="Who can change this database, and how they connect."
  >
    <FormRow data-testid="labels">
      <ComboBox
        labelText="Person who approves changes to this system in production"
        placeholder="Choose a person"
        items={people}
        {invalid}
        invalidText="Choose a person."
      />
      <TextInput labelText="Owner" value="Priya Raman" />
      <TextInput
        labelText="Cost center"
        helperText="Six digits, for example 004812."
        value={invalid ? "48" : "004812"}
        {invalid}
        invalidText="Enter six digits."
      />
    </FormRow>
    {#if params.has("messages")}
      <FormRow columns={3} data-testid="messages">
        <NumberInput
          hideSteppers
          labelText="Warn at, %"
          value={180}
          invalid
          invalidText="Enter 1 to 100"
        />
        <Select labelText="Time zone" helperText="For reports">
          <SelectItem text="Berlin" />
        </Select>
        <TimePicker
          labelText="Send at"
          value="25:00"
          invalid
          invalidText="Enter a time"
        />
      </FormRow>
    {/if}
    <FormRow data-testid="checks">
      <TextInput labelText="Host" value="db-01.fra.example.com" />
      <NumberInput labelText="Port" value={5432} />
      <Checkbox labelText="Encrypt the connection" checked />
    </FormRow>
    <FormRow data-testid="controls">
      <Select labelText="Protocol">
        <SelectItem value="tcp" text="TCP" />
      </Select>
      <Slider labelText="Weight" value={40} hideTextInput />
      <Toggle labelText="Health check" toggled />
    </FormRow>
  </FormSection>
  <FormSection
    titleText="Schedule"
    descriptionText="You can change it at any time."
  >
    <FormRow data-testid="dates">
      <DatePicker datePickerType="single">
        <DatePickerInput labelText="Valid from" placeholder="mm/dd/yyyy" />
      </DatePicker>
      <TimePicker labelText="At" placeholder="hh:mm" />
      <Dropdown labelText="Time zone" items={zones} selectedId="berlin" />
    </FormRow>
    <FormRow columns={[2, 1]} data-testid="widths">
      <PasswordInput labelText="Password" value="Rheinwerk" />
      <MultiSelect labelText="Teams" label="Choose" items={people} />
    </FormRow>
    <FormRow columns={2} data-testid="more">
      <TextInput labelText="Ticket" value="CHG0042817" />
      <TextArea labelText="Reason" rows={2} />
      <RadioButtonGroup legendText="Backups" selected="day">
        <RadioButton labelText="Every day" value="day" />
        <RadioButton labelText="Every week" value="week" />
      </RadioButtonGroup>
      <FormItem>
        <Button size="field" kind="tertiary">Test the connection</Button>
      </FormItem>
    </FormRow>
    <TextInput labelText="Note" />
  </FormSection>
  {#if params.has("long")}
    <FormSection titleText="Long errors">
      <FormRow columns={2} data-testid="long">
        <TextInput labelText="Name" {...long} />
        <PasswordInput labelText="Password" {...long} />
        <TextArea labelText="Reason" rows={2} {...long} />
        <NumberInput labelText="Limit" value={1} {...long} />
        <Select labelText="Protocol" {...long}>
          <SelectItem value="tcp" text="TCP" />
        </Select>
        <Dropdown labelText="Time zone" items={zones} {...long} />
        <DatePicker datePickerType="single">
          <DatePickerInput labelText="Valid from" {...long} />
        </DatePicker>
        <TimePicker labelText="At" {...long} />
        <Slider labelText="Weight" hideTextInput {...long} />
        <Toggle labelText="Health check" {...long} />
        <Checkbox labelText="Encrypt the connection" {...long} />
        <CheckboxGroup legendText="Who gets it" {...long}>
          <Checkbox labelText="Owners" value="owners" />
        </CheckboxGroup>
      </FormRow>
      <TextInput labelText="After" />
    </FormSection>
  {/if}
  {#if params.has("tags")}
    <FormSection titleText="Tags and groups">
      <FormRow columns={2} data-testid="tags">
        <MultiSelect
          labelText="Teams"
          label="Choose"
          items={people}
          selectedIds={[0, 1]}
          selectionDisplay="tags"
          {...one}
        />
        <TextInput labelText="Beside the teams" />
        <CheckboxGroup legendText="Who gets it" {...one}>
          <Checkbox labelText="Owners" value="owners" />
        </CheckboxGroup>
        <TextInput labelText="Beside the checks" />
        <RadioButtonGroup legendText="Format" {...one}>
          <RadioButton labelText="PDF" value="pdf" />
        </RadioButtonGroup>
        <TextInput labelText="Beside the format" />
        <ChangedField changed savedText="Nobody" {invalid}>
          <CheckboxGroup legendText="Approvers" {...one}>
            <Checkbox labelText="Finance" value="finance" />
          </CheckboxGroup>
        </ChangedField>
      </FormRow>
      <TextInput labelText="After the tags" />
    </FormSection>
  {/if}
  {#if params.has("helper")}
    {@const field = { ...one, helperText: "From the contract" }}
    <FormSection titleText="Helper texts">
      <FormRow columns={2} data-testid="helper">
        <CheckboxGroup legendText="Who gets it">
          <Checkbox labelText="Owners" value="owners" />
        </CheckboxGroup>
        <TextInput labelText="Beside the checks" {...field} />
        <MultiSelect
          labelText="Teams"
          label="Choose"
          items={people}
          selectedIds={[0, 1]}
          selectionDisplay="tags"
        />
        <TextInput labelText="Beside the teams" {...field} />
        <TextInput labelText="Carrier" {...field} />
        <TextInput labelText="Route" {...field} />
      </FormRow>
      <TextInput labelText="After" />
    </FormSection>
  {/if}
  {#if params.has("sheet")}
    <FormSection titleText="Lists that fill a phone">
      <FormRow>
        <Dropdown
          fullScreen
          search={matchWords}
          labelText="Crane"
          label="Choose"
          items={people}
        />
        <MultiSelect
          fullScreen
          filterable
          selectionDisplay="tags"
          labelText="Approvers"
          placeholder="Choose"
          helperText="Two or more"
          items={people}
          selectedIds={[0, 1]}
        />
        <ChangedField changed savedText="Nobody">
          <MultiSelect
            fullScreen
            filterable
            labelText="Readers"
            placeholder="Choose"
            items={people}
          />
        </ChangedField>
      </FormRow>
    </FormSection>
  {/if}
  {#if params.has("groups")}
    <FormSection titleText="Groups">
      <FormRow columns={2} data-testid="group-one">
        <RadioButtonGroup
          legendText="Format"
          orientation="vertical"
          helperText={params.get("groups") === "helper" ? "For all" : ""}
          invalid={params.get("groups") === "error"}
          invalidText="Choose a format."
        >
          <RadioButton labelText="PDF" value="pdf" />
          <RadioButton labelText="CSV" value="csv" />
          <RadioButton labelText="JSON" value="json" />
        </RadioButtonGroup>
        <TextInput labelText="File name" />
        <CheckboxGroup
          legendText="Who gets it"
          helperText={params.get("groups") === "helper" ? "By email" : ""}
          invalid={params.get("groups") === "error"}
          invalidText="Choose one or more."
        >
          <Checkbox labelText="Owners" value="owners" />
          <Checkbox labelText="Finance" value="finance" />
        </CheckboxGroup>
        <TextInput labelText="Subject" />
      </FormRow>
      <TextInput labelText="After" data-testid="after" />
    </FormSection>
  {/if}
  <FormSection>
    <div><Button type="submit">Create</Button></div>
  </FormSection>
</Form>
