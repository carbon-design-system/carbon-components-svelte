<script>
  import {
    ChatApproval,
    ChatLog,
    ChatMessage,
    DescriptionList,
    DescriptionListItem,
  } from "carbon-components-svelte";

  let status = "pending";
  let resultText = "";

  // For demo purposes only: simulates the change.
  async function raise({ detail }) {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    const time = new Date().toLocaleTimeString([], { timeStyle: "short" });
    resultText = `The limit is 12 GiB on ten nodes. Allowed by you at ${time}.`;
    if (detail.remember) resultText += " I won't ask again today.";
    status = "done";
  }
</script>

<ChatLog labelText="Conversation with the assistant">
  <ChatMessage from="me">Raise the limit where it is safe.</ChatMessage>
  <ChatMessage variant="plain" author="Assistant" showAuthor>
    Ten of the twelve nodes have room for 12 GiB.
    <ChatApproval
      bind:status
      titleText="Raise the memory limit of granite-inference?"
      allowText="Raise the limit"
      denyText="Don't change it"
      rememberText="Don't ask again for limits in watsonx-prod today"
      workingText="Raising the limit on ten nodes"
      {resultText}
      undoText="Undo"
      on:allow={raise}
      on:undo={() => (status = "pending")}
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
        <DescriptionListItem term="Effect">
          Each pod restarts once. Ten stay in service.
        </DescriptionListItem>
      </DescriptionList>
    </ChatApproval>
  </ChatMessage>
</ChatLog>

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
