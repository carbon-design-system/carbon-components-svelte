<script lang="ts">
  import DatePicker from "carbon-components-svelte/DatePicker/DatePicker.svelte";
  import DatePickerInput from "carbon-components-svelte/DatePicker/DatePickerInput.svelte";
  import FieldRepeater from "carbon-components-svelte/FieldRepeater/FieldRepeater.svelte";
  import type { FormStore } from "carbon-components-svelte/Form/create-form.js";
  import TagInput from "carbon-components-svelte/TagInput/TagInput.svelte";
  import TextInput from "carbon-components-svelte/TextInput/TextInput.svelte";

  export let form: FormStore<{
    freezes: { start: string }[];
    name: string;
    tags: string[];
  }>;

  export let maxDate: string | undefined = undefined;

  const start = form.field("freezes.0.start");
  const name = form.field("name");
  const tags = form.field("tags");
  const freezes = form.field("freezes");
</script>

<form use:form.node>
  <FieldRepeater
    legendText="Freezes"
    itemName="Freeze"
    collapsible
    createItem={() => ({ start: "" })}
    bind:items={$freezes.value}
    {...$freezes.props}
  >
    <DatePicker datePickerType="single" {maxDate} bind:value={$start.value}>
      <DatePickerInput labelText="Start" {...$start.props} />
    </DatePicker>
  </FieldRepeater>
  <TextInput labelText="Name" bind:value={$name.value} {...$name.props} />
  <TagInput
    labelText="Tags"
    requiredText="Add at least one tag"
    bind:value={$tags.value}
    {...$tags.props}
  />
  <button type="submit">Save</button>
</form>
