<script lang="ts">
  import {
    ComboBox,
    CopyInput,
    DatePicker,
    DatePickerInput,
    Dropdown,
    FileField,
    MultiSelect,
    NumberInput,
    PasswordInput,
    PinCodeInput,
    Select,
    SelectItem,
    TagInput,
    TextArea,
    TextInput,
    TimePicker,
  } from "carbon-components-svelte";

  const items = [
    { id: "he", text: "Hessen" },
    { id: "by", text: "Bayern" },
  ];
</script>

<main class="fields">
  <div><TextInput labelText="Town" value="Fulda" /></div>
  <div><PasswordInput labelText="Password" value="fulda-4471" /></div>
  <div><CopyInput labelText="Order link" value="hub.example/4471" /></div>
  <div><NumberInput labelText="Boxes" value={12} /></div>
  <div><TimePicker labelText="Start" value="09:30" /></div>
  <div>
    <DatePicker datePickerType="single" value="03/04/2027">
      <DatePickerInput labelText="Due" />
    </DatePicker>
  </div>
  <div>
    <Select labelText="Country">
      <SelectItem value="de" text="Germany" />
    </Select>
  </div>
  <div><TextArea labelText="Note" value="Ring twice" /></div>
  <div><TagInput labelText="Tags" value={["Fragile"]} /></div>
  <div><FileField labelText="Receipt" /></div>
  <div><PinCodeInput labelText="Code" count={4} /></div>
  <div><Dropdown labelText="Region" selectedId="he" {items} /></div>
  <div><ComboBox labelText="Area" selectedId="he" {items} /></div>
  <div><MultiSelect labelText="Sites" label="Choose sites" {items} /></div>
  <div>
    <MultiSelect filterable labelText="Owners" placeholder="Find" {items} />
  </div>
</main>

<style>
  .fields {
    display: grid;
    gap: 1rem;
    grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
    padding: 1rem;
    font-size: 20px;
    line-height: 28px;
  }
</style>
