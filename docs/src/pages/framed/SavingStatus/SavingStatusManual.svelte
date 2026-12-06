<script>
  import { Button, SavingStatus, Stack } from "carbon-components-svelte";

  let status = "idle";
  let savedAt;
  let error;
  let tries = 0;

  // A stand-in for your API: the first try fails.
  async function publish() {
    status = "saving";
    await new Promise((resolve) => setTimeout(resolve, 800));
    tries += 1;
    if (tries === 1) {
      error = new Error("The server answered 503. Try again soon.");
      status = "error";
      return;
    }
    error = undefined;
    savedAt = Date.now();
    status = "saved";
  }
</script>

<Stack orientation="horizontal" gap={5} align="center">
  <Button size="small" on:click={publish}>Publish changes</Button>
  <SavingStatus {status} {savedAt} {error} on:retry={publish} />
</Stack>
