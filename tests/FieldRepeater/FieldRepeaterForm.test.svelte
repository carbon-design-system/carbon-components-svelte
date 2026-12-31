<script lang="ts">
  import FieldRepeater from "carbon-components-svelte/FieldRepeater/FieldRepeater.svelte";
  import { createForm } from "carbon-components-svelte/Form/create-form";
  import FieldRepeaterRow from "./FieldRepeaterRow.test.svelte";

  const form = createForm({
    initialValues: { people: [{ mail: "a@x" }, { mail: "" }, { mail: "" }] },
    required: { "people.*.mail": "Enter an email." },
    submit: () => {},
  });
  const people = form.field("people");
</script>

<form use:form.node>
  <FieldRepeater
    bind:items={$people.value}
    itemName="person"
    createItem={() => ({ mail: "" })}
    let:index
  >
    <FieldRepeaterRow {form} {index} />
  </FieldRepeater>
</form>
