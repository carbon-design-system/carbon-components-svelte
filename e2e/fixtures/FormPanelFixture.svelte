<script lang="ts">
  import {
    Checkbox,
    CheckboxGroup,
    ComboBox,
    DatePicker,
    DatePickerInput,
    DateRangePicker,
    Dropdown,
    Form,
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
    TimePickerSelect,
    Toggle,
  } from "carbon-components-svelte";
  import type { ComponentProps } from "svelte";

  const params = new URLSearchParams(window.location.search);
  const width = params.get("width") ?? "320";
  const size = (params.get("size") ?? "sm") as ComponentProps<Form>["size"];
  const invalid = params.has("invalid");
  const text = params.has("de")
    ? {
        data: "Daten",
        shows: "Zeigt",
        slowest: "Langsamste 1 %",
        since: "Seit",
        compare: "Vergleichen mit",
        none: "Nichts",
        axis: "Achse",
        from: "Von",
        to: "Bis",
        limit: "Grenzwert",
        draw: "Grenzwert zeichnen",
        approval: "Zweite Freigabe erforderlich ab",
        wrong: "Mehr als 0 eingeben.",
      }
    : {
        data: "Data",
        shows: "Shows",
        slowest: "Slowest 1%",
        since: "Since",
        compare: "Compare with",
        none: "Nothing",
        axis: "Axis",
        from: "From",
        to: "To",
        limit: "Limit",
        draw: "Draw the limit",
        approval: "Second approval needed from",
        wrong: "Enter more than 0.",
      };
  const people = ["Amara Okafor", "Jonas Weber"].map((name, id) => ({
    id,
    text: name,
  }));
</script>

<div style="width: {width}px">
  <Form layout="panel" {size} on:submit={(event) => event.preventDefault()}>
    <FormSection titleText={text.data} headingLevel={2}>
      <Dropdown
        labelText={text.shows}
        selectedId="p99"
        items={[{ id: "p99", text: text.slowest }]}
      />
      <Select labelText={text.since} selected="6">
        <SelectItem value="6" text="06:00" />
      </Select>
      <Dropdown
        labelText={text.compare}
        selectedId="none"
        items={[{ id: "none", text: text.none }]}
      />
    </FormSection>
    <FormSection titleText={text.axis} headingLevel={2}>
      <NumberInput labelText={text.from} hideSteppers suffix="s" value={0} />
      <NumberInput
        labelText={text.to}
        hideSteppers
        suffix="s"
        value={invalid ? 0 : 20}
        {invalid}
        invalidText={text.wrong}
      />
    </FormSection>
    <FormSection titleText={text.limit} headingLevel={2}>
      <Checkbox labelText={text.draw} checked />
      <NumberInput
        labelText={text.approval}
        hideSteppers
        suffix="s"
        value={10}
      />
    </FormSection>
    {#if params.has("all")}
      <FormSection titleText="Beside the label" headingLevel={2}>
        <TextInput
          labelText="Text"
          value="Nordhaven"
          helperText="In the title."
          {invalid}
          invalidText="Enter a title."
        />
        <PasswordInput labelText="Password" value="secret" />
        <TextArea labelText="Text area" value="First line" rows={2} />
        <NumberInput labelText="Number" value={4} />
        <Select labelText="Select" {invalid} invalidText="Choose one.">
          <SelectItem value="1" text="One" />
        </Select>
        <ComboBox labelText="Combo box" items={people} selectedId={0} />
        <MultiSelect labelText="Multiselect" items={people} label="People" />
        <DatePicker datePickerType="single" value="12/03/2026">
          <DatePickerInput
            labelText="Date"
            {invalid}
            invalidText="Choose a later day."
          />
        </DatePicker>
        <TimePicker
          labelText="Time"
          value="11:40"
          {invalid}
          invalidText="Enter a later time."
        />
        <Toggle labelText="Toggle" toggled />
        <Toggle labelText="Toggle at the end" labelPosition="end" toggled />
      </FormSection>
      <FormSection titleText="On the whole line" headingLevel={2}>
        <Slider labelText="Slider" value={40} fullWidth />
        <DatePicker
          datePickerType="range"
          valueFrom="12/03/2026"
          valueTo="12/08/2026"
        >
          <DatePickerInput labelText="First day" />
          <DatePickerInput labelText="Last day" />
        </DatePicker>
        <DateRangePicker
          labelText="Two dates in one field"
          value={{ from: "2026-12-28", to: "2027-01-08" }}
        />
        <TimePicker labelText="Time with lists" value="11:40">
          <TimePickerSelect labelText="Half of the day" value="am">
            <SelectItem value="am" text="AM" />
            <SelectItem value="pm" text="PM" />
          </TimePickerSelect>
          <TimePickerSelect labelText="Time zone" value="cet">
            <SelectItem value="cet" text="CET" />
          </TimePickerSelect>
        </TimePicker>
        <FormRow columns={2}>
          <NumberInput labelText="X" hideSteppers value={12} />
          <NumberInput labelText="Y" hideSteppers value={48} />
        </FormRow>
        <TextInput labelText="Hidden label" hideLabel value="Hidden label" />
        <RadioButtonGroup legendText="Radio buttons" selected="a">
          <RadioButton labelText="First" value="a" />
          <RadioButton labelText="Second" value="b" />
        </RadioButtonGroup>
        <CheckboxGroup legendText="Checkboxes" selected={["a"]}>
          <Checkbox labelText="First" value="a" />
          <Checkbox labelText="Second" value="b" />
        </CheckboxGroup>
      </FormSection>
    {/if}
  </Form>
</div>
