<script lang="ts">
  import {
    Button,
    Checkbox,
    ComboBox,
    DatePicker,
    DatePickerInput,
    Dropdown,
    Form,
    FormItem,
    FormRow,
    FormSection,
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
  const size = (params.get("size") ?? undefined) as "sm" | "xl" | undefined;
  const maxWidth = params.has("narrow") ? "22rem" : undefined;
  let invalid = params.has("invalid");
  const people = ["Amara Okafor", "Jonas Weber", "Priya Raman"].map(
    (text, id) => ({ id, text }),
  );
  const zones = [{ id: "berlin", text: "Europe/Berlin" }];
</script>

<Form
  {layout}
  {size}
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
  <FormSection>
    <div><Button type="submit">Create</Button></div>
  </FormSection>
</Form>
