<script lang="ts">
  import { Column, Grid, PasswordInput } from "carbon-components-svelte";

  const params = new URLSearchParams(window.location.search);
  let value = "";
</script>

<Grid>
  <Column>
    <PasswordInput
      data-testid="password-input"
      labelText="Password"
      placeholder="Enter password"
      bind:value
    />
  </Column>
</Grid>

{#if params.has("disabled")}
  <PasswordInput disabled labelText="Old password" value="Hamburg-1911" />
  <PasswordInput
    fluid
    disabled
    labelText="Old password, fluid"
    value="Hamburg-1911"
  />
{/if}
