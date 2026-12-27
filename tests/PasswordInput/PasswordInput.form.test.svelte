<script lang="ts">
  import PasswordInput from "carbon-components-svelte/TextInput/PasswordInput.svelte";
  import type { ComponentProps } from "svelte";

  export let value: ComponentProps<PasswordInput>["value"] = "";
</script>

<form data-testid="form">
  <PasswordInput bind:value name="pw" labelText="Password" />
</form>
<p data-testid="bound">{value}</p>
