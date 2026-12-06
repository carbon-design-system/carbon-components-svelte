<script>
  import {
    Content,
    Header,
    ShellBanner,
    SkipToContent,
    Stack,
    Toggle,
  } from "carbon-components-svelte";

  let online = true;
</script>

<Header companyName="Acme" platformName="Orders">
  <svelte:fragment slot="skipToContent"><SkipToContent /></svelte:fragment>
</Header>

<Content>
  <ShellBanner
    open={!online}
    announce
    kind="error"
    label="Connection"
    title="You are offline."
    subtitle="Changes are saved on this device and sync when you reconnect."
  />
  <Stack gap={5}>
    <h1>Orders</h1>
    <Toggle
      labelText="Network (simulated)"
      labelA="Offline"
      labelB="Online"
      bind:toggled={online}
    />
  </Stack>
</Content>
