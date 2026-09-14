<script>
  import {
    announce,
    Button,
    copy,
    copyText,
    Stack,
  } from "carbon-components-svelte";

  let endpointState = "idle";
  let tokenState = "idle";
  let statusCopied = false;

  async function getToken() {
    await new Promise((resolve) => setTimeout(resolve, 600));
    return "tok_9f2b41c9d8e34a1b8c6f2e0a1d9b3c47";
  }

  async function copyStatus() {
    await copyText("https://api.acme.io/v1/status");
    statusCopied = true;
    announce("Status URL copied");
  }
</script>

<Stack orientation="horizontal" gap={4}>
  <button
    type="button"
    class="bx--btn bx--btn--tertiary bx--btn--sm"
    use:copy={{
      text: "https://api.acme.io/v1",
      onStateChange: (state) => (endpointState = state),
      onCopy: () => announce("Endpoint copied"),
      onError: () => announce("The endpoint wasn't copied"),
    }}
  >
    {endpointState === "copied" ? "Copied" : "Copy endpoint"}
  </button>
  <button
    type="button"
    class="bx--btn bx--btn--tertiary bx--btn--sm"
    use:copy={{
      getText: getToken,
      onStateChange: (state) => (tokenState = state),
      onCopy: () => announce("Token copied"),
      onError: () => announce("The token wasn't copied"),
    }}
  >
    {#if tokenState === "pending"}
      Loading token
    {:else if tokenState === "copied"}
      Copied
    {:else}
      Copy token
    {/if}
  </button>
  <Button size="small" kind="tertiary" on:click={copyStatus}>
    {statusCopied ? "Copied" : "Copy status URL"}
  </Button>
</Stack>
