<script lang="ts">
  import {
    ChatApproval,
    ChatLog,
    ChatMessage,
    DescriptionList,
    DescriptionListItem,
    PromptInput,
  } from "carbon-components-svelte";

  const params = new URLSearchParams(location.search);
  if (params.has("rtl")) document.documentElement.dir = "rtl";

  type Status = "pending" | "working" | "done" | "denied" | "expired";
  let raise = "pending" as Status;
  let removal = "pending" as Status;
</script>

<ChatLog labelText="Conversation with the assistant">
  <ChatMessage from="me" author="You"
    >Raise the limit where it is safe.</ChatMessage
  >
  <ChatMessage
    variant="plain"
    author="Assistant"
    showAuthor
    data-testid="change"
  >
    Ten of the twelve nodes have room for 12 GiB.
    <ChatApproval
      bind:status={raise}
      titleText="Raise the memory limit of granite-inference?"
      allowText="Raise the limit"
      denyText="Don't change it"
      rememberText="Don't ask again for limits in watsonx-prod today"
      workingText="Raising the limit on ten nodes"
      resultText="The limit is 12 GiB on ten nodes. Allowed by you at 14:10."
      undoText="Undo"
      on:undo={() => (raise = "pending")}
    >
      <DescriptionList layout="horizontal">
        <DescriptionListItem term="Memory limit">
          <span class="bx--visually-hidden">From</span>
          <span class="before">8 GiB</span>
          <span class="arrow" aria-hidden="true">→</span>
          <span class="bx--visually-hidden">to</span>
          <strong>12 GiB</strong>
        </DescriptionListItem>
        <DescriptionListItem term="Nodes">10 of 12</DescriptionListItem>
        <DescriptionListItem term="Effect"
          >Each pod restarts once. Ten stay in service.</DescriptionListItem
        >
      </DescriptionList>
    </ChatApproval>
  </ChatMessage>
  <ChatMessage from="me" author="You"
    >Free some space on the storage of the logs.</ChatMessage
  >
  <ChatMessage
    variant="plain"
    author="Assistant"
    showAuthor
    data-testid="danger"
  >
    The largest volume that nobody has read since November holds the archive of
    last year.
    <ChatApproval
      danger
      bind:status={removal}
      titleText="Delete the volume logs-archive-2025?"
      allowText="Delete the volume"
      denyText="Keep it"
      confirmationPhrase="logs-archive-2025"
      confirmationLabel={(phrase) => `Type ${phrase} to delete it`}
      on:allow={() => (removal = "done")}
      resultText="The volume is deleted. Allowed by you at 14:32."
    >
      <DescriptionList layout="horizontal">
        <DescriptionListItem term="Size">412 GB</DescriptionListItem>
        <DescriptionListItem term="Backup"
          >None. It can't be restored.</DescriptionListItem
        >
      </DescriptionList>
    </ChatApproval>
  </ChatMessage>
</ChatLog>
<PromptInput placeholder="Or say what to do instead" />
<button type="button" data-testid="finish" on:click={() => (raise = "done")}
  >Finish</button
>

<style>
  .before {
    color: var(--cds-text-secondary);
  }

  .arrow {
    display: inline-block;
    margin-inline: 0.25rem;
  }

  .arrow:dir(rtl) {
    transform: scaleX(-1);
  }
</style>
