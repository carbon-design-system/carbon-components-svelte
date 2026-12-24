<script>
  import {
    ChatApproval,
    ChatLog,
    ChatMessage,
    DescriptionList,
    DescriptionListItem,
  } from "carbon-components-svelte";

  let status = "pending";
</script>

<ChatLog labelText="Conversation with the assistant">
  <ChatMessage from="me"
    >Free some space on the storage of the logs.</ChatMessage
  >
  <ChatMessage variant="plain" author="Assistant" showAuthor>
    The largest volume that nobody has read since November holds the archive of
    last year.
    <ChatApproval
      danger
      bind:status
      titleText="Delete the volume logs-archive-2025?"
      allowText="Delete the volume"
      denyText="Keep it"
      confirmationPhrase="logs-archive-2025"
      confirmationLabel={(phrase) => `Type ${phrase} to delete it`}
      resultText="The volume is deleted. Allowed by you."
      deniedText="You kept the volume."
      on:allow={() => (status = "done")}
    >
      <DescriptionList layout="horizontal">
        <DescriptionListItem term="Size">412 GB</DescriptionListItem>
        <DescriptionListItem term="Last read">
          14 November 2026
        </DescriptionListItem>
        <DescriptionListItem term="Backup">
          None. It can't be restored.
        </DescriptionListItem>
      </DescriptionList>
    </ChatApproval>
  </ChatMessage>
</ChatLog>
