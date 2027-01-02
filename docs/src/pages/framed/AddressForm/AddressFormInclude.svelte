<script>
  import { AddressForm, formatAddress } from "carbon-components-svelte";

  let value = {
    country: "GB",
    name: "Isla Morgan",
    organization: "Harrow & Finch Ltd",
    lines: ["27 Mill Lane"],
    locality: "Leeds",
    postalCode: "LS1 4DY",
  };

  $: lines = formatAddress(value);
</script>

<AddressForm include={["name", "organization"]} bind:value />

<address dir="auto">
  {#each lines as line}
    <div>{line}</div>
  {/each}
</address>

<style>
  address {
    margin-top: 2rem;
    font-size: 0.875rem;
    font-style: normal;
    line-height: 1.25rem;
  }
</style>
