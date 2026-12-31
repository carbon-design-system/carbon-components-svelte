<script>
  import { AddressForm } from "carbon-components-svelte";

  let value = { country: "CH" };
</script>

<AddressForm countries={["AT", "CH", "DE", "LI"]} locale="de" bind:value />
