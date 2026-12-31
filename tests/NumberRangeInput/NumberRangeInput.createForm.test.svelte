<script lang="ts">
  import ErrorSummary from "carbon-components-svelte/ErrorSummary/ErrorSummary.svelte";
  import type { FormStore } from "carbon-components-svelte/Form/create-form.js";
  import NumberRangeInput from "carbon-components-svelte/NumberRangeInput/NumberRangeInput.svelte";

  export let form: FormStore<{ price: [number | null, number | null] }>;

  export let allowOpen = true;

  export let locale: string | undefined = undefined;

  const price = form.field("price");
  const { errorList } = form;
</script>

<form use:form.node>
  <ErrorSummary errors={$errorList} />
  <NumberRangeInput
    labelText="Price"
    min={0}
    max={500}
    {allowOpen}
    {locale}
    bind:value={$price.value}
    {...$price.props}
  />
  <button type="submit">Save</button>
</form>
