<script>
  import { ErrorSummary, Stack, TextInput } from "carbon-components-svelte";

  let name = "payments-api";
  let port = "8443";
  let messages = {};

  // Check the fields when one is left, not on every keystroke.
  function check() {
    const portNumber = Number(port);
    messages = {
      "live-name": name.trim() ? "" : "Enter a service name",
      "live-port":
        Number.isInteger(portNumber) &&
        portNumber >= 1024 &&
        portNumber <= 65535
          ? ""
          : "Enter a port from 1024 to 65535",
    };
  }

  $: errors = Object.entries(messages)
    .filter(([, message]) => message)
    .map(([fieldId, message]) => ({ fieldId, message }));
</script>

<Stack gap={6}>
  <ErrorSummary
    {errors}
    focusOnShow={false}
    title="Fix these before you deploy"
  />
  <TextInput
    id="live-name"
    labelText="Service name"
    bind:value={name}
    invalid={!!messages["live-name"]}
    invalidText={messages["live-name"]}
    on:change={check}
  />
  <TextInput
    id="live-port"
    labelText="Port"
    bind:value={port}
    invalid={!!messages["live-port"]}
    invalidText={messages["live-port"]}
    on:change={check}
  />
</Stack>
