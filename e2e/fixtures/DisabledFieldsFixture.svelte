<script lang="ts">
  import {
    Button,
    Checkbox,
    CodeSnippet,
    ComboBox,
    CopyInput,
    DatePicker,
    DatePickerInput,
    DateRangePicker,
    DateTimePicker,
    Dropdown,
    DurationInput,
    FileDownloadItem,
    FileUploaderDropContainer,
    FileUploaderItem,
    MultiSelect,
    NumberInput,
    NumberRangeInput,
    PasswordInput,
    PeoplePicker,
    PinCodeInput,
    PromptInput,
    RadioButton,
    RadioButtonGroup,
    Search,
    Select,
    SelectItem,
    Slider,
    SurveyScale,
    TagInput,
    TextArea,
    TextInput,
    TimePicker,
    TimeRangePicker,
    Toggle,
    TreeSelect,
  } from "carbon-components-svelte";

  const items = [{ id: "0", text: "Email" }];
  const teams = [
    { id: "motion", text: "Motion design" },
    { id: "research", text: "User research" },
    { id: "brand", text: "Brand" },
  ];
  const nodes = [{ id: "design", text: "Design", nodes: teams }];
  const script = "npm test\n".repeat(20);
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
      <div data-field="TextArea fluid">
        <TextArea fluid {disabled} rows={1} labelText="Notes" value="None" />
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
          selectedIds={["0"]}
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
      <div data-field="PeoplePicker">
        <PeoplePicker
          {disabled}
          labelText="Reviewers"
          value={[{ id: "ada", name: "Ada Lovelace" }]}
        />
      </div>
      <div data-field="DateRangePicker">
        <DateRangePicker {disabled} labelText="Dates" />
      </div>
      <div data-field="DateTimePicker">
        <DateTimePicker
          {disabled}
          labelText="Starts"
          helperText="Saturday"
          value="2026-12-12T23:00"
        />
      </div>
      <div data-field="TimeRangePicker">
        <TimeRangePicker
          {disabled}
          labelText="Hours"
          now="2026-11-06T09:30:00Z"
          timeZone="UTC"
          hourCycle="h23"
          value={{ from: "now/d", to: "now" }}
        />
      </div>
      <div data-field="Files">
        <FileUploaderItem
          {disabled}
          status="edit"
          name="report.pdf"
          fileSize={2048}
        />
        <FileDownloadItem {disabled} name="invoice.pdf" />
      </div>
      <div data-field="FileUploaderDropContainer">
        <FileUploaderDropContainer {disabled} labelText="Drop a file here" />
      </div>
      <div data-field="DurationInput">
        <DurationInput {disabled} labelText="Timeout" />
      </div>
      <div data-field="TreeSelect">
        <TreeSelect
          {disabled}
          labelText="Team"
          nodes={[{ id: "design", text: "Design" }]}
        />
      </div>
      <!-- Too narrow for all names, so MultiSelect shows how many are left. -->
      <div data-field="MultiSelect names" style:max-width="18rem">
        <MultiSelect
          {disabled}
          selectionDisplay="names"
          labelText="Contact"
          label="Choose"
          items={teams}
          selectedIds={teams.map(({ id }) => id)}
        />
        <MultiSelect
          filterable
          {disabled}
          selectionDisplay="names"
          labelText="Contact"
          placeholder="Choose"
          items={teams}
          selectedIds={teams.map(({ id }) => id)}
        />
      </div>
      <div data-field="TreeSelect names" style:max-width="18rem">
        {#each [false, true] as filterable (filterable)}
          <TreeSelect
            {filterable}
            {disabled}
            labelText="Team"
            {nodes}
            selectedId="motion"
          />
          <TreeSelect
            {filterable}
            {disabled}
            layout="columns"
            labelText="Path"
            {nodes}
            selectedId="motion"
          />
          <TreeSelect
            {filterable}
            {disabled}
            selectionMode="checkbox"
            labelText="Teams"
            {nodes}
            checkedIds={["motion", "research"]}
          />
        {/each}
      </div>
      <div data-field="PromptInput">
        <PromptInput {disabled} labelText="Ask" value="Why" />
      </div>
      <div data-field="SurveyScale">
        <SurveyScale {disabled} legendText="Easy to use" />
        <SurveyScale {disabled} preset="nps" legendText="Recommend it" />
        <SurveyScale {disabled} preset="csat" legendText="Satisfied" />
      </div>
      <div data-field="CodeSnippet">
        <CodeSnippet {disabled} code="npm install" />
        <CodeSnippet {disabled} type="inline" code="npm test" />
        <CodeSnippet {disabled} type="multi" code={script} />
        <CodeSnippet
          {disabled}
          type="multi"
          lineNumbers
          highlightLines="1"
          code={"npm install\nnpm test"}
        />
        <CodeSnippet
          {disabled}
          type="multi"
          title="deploy.sh"
          code="npm run deploy"
        >
          <Button slot="preview" {disabled}>Deploy</Button>
        </CodeSnippet>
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
    grid-template-columns: minmax(0, 1fr);
  }
</style>
