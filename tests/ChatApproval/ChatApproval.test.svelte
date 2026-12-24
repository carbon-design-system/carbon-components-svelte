<script lang="ts">
  import ChatApproval from "carbon-components-svelte/Chat/ChatApproval.svelte";
  import type { ComponentProps } from "svelte";

  export let status: ComponentProps<ChatApproval>["status"] = "pending";
  export let danger = false;
  export let confirmationPhrase: string | undefined = undefined;
  export let rememberText = "";
  export let onAllow: (detail: { remember: boolean }) => void = () => {};
  export let onDeny: () => void = () => {};
  /** Set the status in the handler, as for work that takes no time. */
  export let atOnce = false;
</script>

<input aria-label="Message" />
<ChatApproval
  bind:status
  {danger}
  {confirmationPhrase}
  {rememberText}
  titleText="Raise the limit?"
  allowText="Raise it"
  denyText="Leave it"
  workingText="Raising it"
  resultText="The limit is 12 GiB."
  undoText="Undo"
  on:allow={({ detail }) => {
    onAllow(detail);
    if (atOnce) status = "done";
  }}
  on:deny={onDeny}
  on:undo={() => (status = "pending")}
>
  Ten of twelve nodes
</ChatApproval>
