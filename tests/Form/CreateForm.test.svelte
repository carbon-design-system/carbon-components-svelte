<script lang="ts">
  import type { FormStore } from "carbon-components-svelte/Form/create-form.js";
  import CreateFormPhone from "./CreateFormPhone.test.svelte";

  export let form: FormStore<{ phones: Array<{ number: string }> }>;

  const phones = form.rows("phones");
</script>

<form use:form.node>
  {#each $phones as id, index (id)}
    <CreateFormPhone {form} {index} />
  {/each}
  <button type="submit">Save</button>
</form>
