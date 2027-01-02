<script lang="ts">
  import {
    Checkbox,
    CheckboxGroup,
    CodeEditor,
    ComboBox,
    ContentSwitcher,
    CopyInput,
    DatePicker,
    DatePickerInput,
    DateRangePicker,
    DateTimePicker,
    Dropdown,
    DurationInput,
    FileField,
    FluidForm,
    FormGroup,
    InputGroup,
    LikertMatrix,
    MultiSelect,
    NumberInput,
    NumberRangeInput,
    PasswordInput,
    PeoplePicker,
    PinCodeInput,
    PromptInput,
    RadioButton,
    RadioButtonGroup,
    RadioTile,
    RangeSlider,
    RecurrencePicker,
    Search,
    Select,
    SelectableTag,
    SelectableTagGroup,
    SelectableTile,
    SelectableTileGroup,
    SelectItem,
    Slider,
    StarRating,
    SurveyScale,
    Switch,
    TagInput,
    TextArea,
    TextInput,
    TileGrid,
    TileGroup,
    TimePicker,
    Toggle,
    TreeSelect,
    TreeView,
    TreeViewGrid,
  } from "carbon-components-svelte";

  const labelText = "Label";
  const legendText = "Label";
  const helperText = "Help";
  const search = new URLSearchParams(window.location.search);
  const state = search.get("state");
  const hasText = search.get("text") !== "none";
  const status = {
    invalid: state === "invalid",
    invalidText: hasText ? "Wrong" : "",
    warn: state === "warn",
    disabled: state === "disabled",
    warnText: hasText ? "Careful" : "",
  };
  const items = [
    { id: "slack", text: "Slack" },
    { id: "email", text: "Email" },
  ];
</script>

<!-- Every component that renders a `bx--label`, in a fluid form.
     `?state=invalid`, `warn` or `disabled` gives each field that state, and
     `&text=none` leaves out its text. -->
<FluidForm>
  <div class="fields">
    <div data-field="TextInput">
      <TextInput {...status} {labelText} {helperText} />
    </div>
    <div data-field="PasswordInput">
      <PasswordInput {...status} {labelText} {helperText} />
    </div>
    <div data-field="CopyInput">
      <CopyInput {labelText} {helperText} value="cc-eu-de" />
    </div>
    <div data-field="TextArea">
      <TextArea {...status} {labelText} {helperText} rows={2} />
    </div>
    <div data-field="NumberInput">
      <NumberInput {...status} {labelText} {helperText} />
    </div>
    <div data-field="NumberRangeInput">
      <NumberRangeInput {...status} {labelText} {helperText} />
    </div>
    <div data-field="Select">
      <Select {...status} {labelText} {helperText}>
        <SelectItem value="slack" text="Slack" />
      </Select>
    </div>
    <div data-field="Dropdown">
      <Dropdown
        {...status}
        {labelText}
        {helperText}
        {items}
        selectedId="slack"
      />
    </div>
    <div data-field="ComboBox">
      <ComboBox {...status} {labelText} {helperText} {items} />
    </div>
    <div data-field="MultiSelect">
      <MultiSelect
        {...status}
        {labelText}
        {helperText}
        {items}
        label="Choose"
      />
    </div>
    <div data-field="FilterableMultiSelect">
      <MultiSelect
        {...status}
        {labelText}
        {helperText}
        {items}
        filterable
        selectedIds={["slack"]}
      />
    </div>
    <div data-field="TreeSelect">
      <TreeSelect {...status} {labelText} {helperText} nodes={items} />
    </div>
    <div data-field="FilterableTreeSelect">
      <TreeSelect
        {...status}
        {labelText}
        {helperText}
        nodes={items}
        filterable
        selectionMode="checkbox"
        checkedIds={["slack"]}
      />
    </div>
    <div data-field="Search">
      <Search {...status} {labelText} />
    </div>
    <div data-field="PinCodeInput">
      <PinCodeInput {...status} {labelText} {helperText} />
    </div>
    <div data-field="TimePicker">
      <TimePicker {...status} {labelText} {helperText} />
    </div>
    <div data-field="ParsedTimePicker">
      <TimePicker {...status} {labelText} {helperText} parse />
    </div>
    <div data-field="DatePickerInput">
      <DatePicker datePickerType="single">
        <DatePickerInput {...status} {labelText} {helperText} />
      </DatePicker>
    </div>
    <div data-field="DateTimePicker">
      <DateTimePicker {...status} {labelText} value="2026-12-12T23:00" />
    </div>
    <div data-field="DateRangePicker">
      <DateRangePicker
        invalid={status.invalid}
        invalidText={status.invalidText}
        {labelText}
        {helperText}
      />
    </div>
    <div data-field="RecurrencePicker">
      <RecurrencePicker {labelText} />
    </div>

    <div data-field="TagInput" data-plain>
      <TagInput {...status} {labelText} {helperText} value={["Design"]} />
    </div>
    <div data-field="PeoplePicker" data-plain>
      <PeoplePicker
        {...status}
        {labelText}
        {helperText}
        items={[{ id: "ada", name: "Ada Lovelace" }]}
      />
    </div>
    <div data-field="Slider" data-plain>
      <Slider {...status} {labelText} {helperText} value={40} />
    </div>
    <div data-field="RangeSlider" data-plain>
      <RangeSlider
        {...status}
        {labelText}
        {helperText}
        value={10}
        valueUpper={40}
      />
    </div>
    <div data-field="DurationInput" data-plain>
      <DurationInput {...status} {labelText} {helperText} />
    </div>
    <div data-field="FileField" data-plain>
      <FileField {...status} {labelText} {helperText} />
    </div>
    <div data-field="CodeEditor" data-plain>
      <CodeEditor
        {...status}
        {labelText}
        {helperText}
        height="5rem"
        value="npm test"
      />
    </div>
    <div data-field="PromptInput" data-plain>
      <PromptInput {...status} {labelText} hintText={helperText} rows={2} />
    </div>
    <div data-field="Checkbox" data-plain>
      <Checkbox {...status} {labelText} {helperText} />
    </div>
    <div data-field="CheckboxGroup" data-plain>
      <CheckboxGroup {...status} {legendText} {helperText}>
        <Checkbox labelText="Email" value="email" />
      </CheckboxGroup>
    </div>
    <div data-field="RadioButtonGroup" data-plain>
      <RadioButtonGroup {...status} {legendText} {helperText}>
        <RadioButton labelText="Email" value="email" />
      </RadioButtonGroup>
    </div>
    <div data-field="Toggle" data-plain>
      <Toggle {...status} {labelText} {helperText} />
    </div>
    <div data-field="TileGroup" data-plain>
      <TileGroup {...status} {legendText} {helperText}>
        <RadioTile value="email">Email</RadioTile>
      </TileGroup>
    </div>
    <div data-field="SelectableTileGroup" data-plain>
      <SelectableTileGroup {...status} {legendText} {helperText}>
        <SelectableTile value="email">Email</SelectableTile>
      </SelectableTileGroup>
    </div>
    <div data-field="SelectableTagGroup">
      <SelectableTagGroup {legendText}>
        <SelectableTag value="email">Email</SelectableTag>
      </SelectableTagGroup>
    </div>
    <div data-field="SurveyScale" data-plain>
      <SurveyScale {...status} {legendText} {helperText} />
    </div>
    <div data-field="StarRating" data-plain>
      <StarRating {...status} {legendText} {helperText} />
    </div>
    <div data-field="LikertMatrix" data-plain>
      <LikertMatrix
        {...status}
        {legendText}
        {helperText}
        statements={[{ id: "docs", text: "The docs were clear." }]}
      />
    </div>
    <div data-field="InputGroup" data-plain>
      <InputGroup {...status} {legendText} {helperText}>
        <Checkbox labelText="Email" />
      </InputGroup>
    </div>
    <div data-field="FormGroup">
      <FormGroup {legendText}>
        <Checkbox labelText="Email" />
      </FormGroup>
    </div>
    <div data-field="ContentSwitcher">
      <ContentSwitcher {labelText}>
        <Switch text="Day" />
        <Switch text="Week" />
      </ContentSwitcher>
    </div>
    <div data-field="TileGrid">
      <TileGrid {labelText} {items} />
    </div>
    <div data-field="TreeView">
      <TreeView {labelText} nodes={items} />
    </div>
    <div data-field="TreeViewGrid">
      <TreeViewGrid
        {labelText}
        headers={[{ key: "text", value: "Name" }]}
        nodes={items}
      />
    </div>
  </div>
</FluidForm>

<style>
  .fields {
    display: grid;
    align-items: start;
    padding: 1rem;
    gap: 2rem 1.5rem;
    grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
  }
</style>
