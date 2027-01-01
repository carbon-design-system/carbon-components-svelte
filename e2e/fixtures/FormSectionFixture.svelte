<script lang="ts">
  import {
    Button,
    ChangedField,
    Checkbox,
    CheckboxGroup,
    CodeEditor,
    ComboBox,
    DatePicker,
    DatePickerInput,
    DateRangePicker,
    Dropdown,
    DurationInput,
    FieldRepeater,
    FileField,
    Form,
    FormRow,
    FormSection,
    InputGroup,
    LikertMatrix,
    MultiSelect,
    NumberInput,
    NumberRangeInput,
    PasswordInput,
    PeoplePicker,
    PinCodeInput,
    RadioButton,
    RadioButtonGroup,
    RadioTile,
    RangeSlider,
    Search,
    Select,
    SelectItem,
    Slider,
    StarRating,
    SurveyScale,
    TagInput,
    TextArea,
    TextInput,
    TileGroup,
    TimePicker,
    Toggle,
    TreeSelect,
  } from "carbon-components-svelte";

  const params = new URLSearchParams(window.location.search);
  const helperText = params.has("helper") ? "Shown to everyone" : "";
  const layout = params.has("side") ? "side" : undefined;
  const items = [
    { id: "a", text: "Amara Okafor" },
    { id: "b", text: "Jonas Weber" },
  ];
  const people = items.map(({ id, text }) => ({ id, name: text }));
  let invalid = false;
  // Longer than the space under a field.
  const text = params.has("long")
    ? "Choose a name that no other database in this account has. ".repeat(6)
    : "Fix this field.";
  const warns = params.has("warn");
  $: field = warns
    ? { helperText, warn: invalid, warnText: text }
    : { helperText, invalid, invalidText: text };
</script>

<Form
  {layout}
  style="max-width: 42rem"
  on:submit={(e) => {
    e.preventDefault();
    invalid = true;
  }}
>
  <div><Button type="submit">Check</Button></div>
  <FormSection titleText="All" data-testid="all">
    <TextInput labelText="TextInput" {...field} />
    <PasswordInput labelText="PasswordInput" {...field} />
    <TextArea labelText="TextArea" rows={2} {...field} />
    <NumberInput labelText="NumberInput" value={1} {...field} />
    <NumberRangeInput labelText="NumberRangeInput" {...field} />
    <DurationInput labelText="DurationInput" {...field} />
    <Select labelText="Select" {...field}>
      <SelectItem value="a" text="A" />
    </Select>
    <Dropdown labelText="Dropdown" {items} selectedId="a" {...field} />
    <ComboBox labelText="ComboBox" {items} {...field} />
    <MultiSelect labelText="MultiSelect" label="Choose" {items} {...field} />
    <MultiSelect
      labelText="Tags"
      label="Choose"
      {items}
      selectedIds={["a"]}
      selectionDisplay="tags"
      {...field}
    />
    <TreeSelect labelText="TreeSelect" nodes={items} {...field} />
    <PeoplePicker labelText="PeoplePicker" items={people} {...field} />
    <TagInput labelText="TagInput" {...field} />
    <DatePicker datePickerType="single">
      <DatePickerInput labelText="DatePicker" {...field} />
    </DatePicker>
    <DateRangePicker labelText="DateRangePicker" {...field} />
    <TimePicker labelText="TimePicker" {...field} />
    <Slider labelText="Slider" fullWidth {...field} />
    <RangeSlider labelText="RangeSlider" fullWidth {...field} />
    <PinCodeInput labelText="PinCodeInput" {...field} />
    <Search labelText="Search" {...field} />
    <Checkbox labelText="Checkbox" {...field} />
    <CheckboxGroup legendText="CheckboxGroup" {...field}>
      <Checkbox value="a" labelText="A" />
      <Checkbox value="b" labelText="B" />
    </CheckboxGroup>
    <RadioButtonGroup legendText="RadioButtonGroup" name="r" {...field}>
      <RadioButton value="a" labelText="A" />
      <RadioButton value="b" labelText="B" />
    </RadioButtonGroup>
    <RadioButtonGroup
      legendText="Vertical"
      orientation="vertical"
      name="v"
      {...field}
    >
      <RadioButton value="a" labelText="A" />
      <RadioButton value="b" labelText="B" />
    </RadioButtonGroup>
    <TileGroup legendText="TileGroup" name="t" {...field}>
      <RadioTile value="a">A</RadioTile>
      <RadioTile value="b">B</RadioTile>
    </TileGroup>
    <Toggle labelText="Toggle" {...field} />
    <StarRating legendText="StarRating" {...field} />
    <SurveyScale legendText="SurveyScale" {...field} />
    <LikertMatrix legendText="LikertMatrix" {...field} />
    <FileField labelText="FileField" {...field} />
    <CodeEditor labelText="CodeEditor" value="a" {...field} />
    <InputGroup legendText="InputGroup" {...field}>
      <TextInput hideLabel labelText="Host" />
    </InputGroup>
    <ChangedField changed savedText="eu-west" {invalid} labelText="Changed">
      <TextInput labelText="Changed" value="eu-north" {...field} />
    </ChangedField>
    <Select inline labelText="Inline select" {...field}>
      <SelectItem value="a" text="A" />
    </Select>
    <TextInput inline labelText="Inline input" {...field} />
    <FormRow>
      <TextInput labelText="In a row" {...field} />
      <TextInput labelText="Beside it" />
    </FormRow>
  </FormSection>
  <FormSection titleText="Others">
    <FieldRepeater
      legendText="Repeater"
      layout="stack"
      items={[{ name: "" }, { name: "" }, { name: "" }]}
      itemName="person"
      data-testid="stack"
    >
      <TextInput labelText="Name" {...field} helperText="As in the contract" />
      <TextInput labelText="Mail" {...field} />
      <TextInput labelText="Phone" />
    </FieldRepeater>
    <TextInput fluid labelText="Fluid" data-testid="fluid" {...field} />
    <TextInput labelText="Last" data-testid="last" {...field} />
  </FormSection>
</Form>
