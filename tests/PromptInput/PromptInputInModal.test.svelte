<script lang="ts">
  import Modal from "carbon-components-svelte/Modal/Modal.svelte";
  import PromptInput from "carbon-components-svelte/PromptInput/PromptInput.svelte";

  export let modalOpen = true;
  export let status: "ready" | "submitted" | "streaming" = "streaming";

  let log: string[] = [];
  const record = (line: string) => (log = [...log, line]);
</script>

<Modal
  bind:open={modalOpen}
  passiveModal
  modalHeading="Assistant"
  on:close={() => record("modal-close")}
>
  <PromptInput {status} on:stop={() => record("stop")} />
</Modal>
<output data-testid="log">{log.join(",")}</output>
