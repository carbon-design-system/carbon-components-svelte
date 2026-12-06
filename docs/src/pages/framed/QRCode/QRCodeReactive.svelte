<script>
  import { QRCode, Stack, TextInput } from "carbon-components-svelte";

  let value = "https://acme.io/invite/ops-team?role=viewer";
</script>

<Stack gap={5}>
  <TextInput labelText="Invite link" bind:value />
  <QRCode {value} labelText="Scan to join the operations team" />
</Stack>
