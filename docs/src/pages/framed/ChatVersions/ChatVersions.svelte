<script>
  import {
    ActionBar,
    ActionBarButton,
    ChatLog,
    ChatMessage,
    ChatVersions,
  } from "carbon-components-svelte";
  import Copy from "carbon-icons-svelte/lib/Copy.svelte";
  import Renew from "carbon-icons-svelte/lib/Renew.svelte";

  let versions = [
    {
      note: "",
      text: "It restarted four times in November, on the 4th, 11th, 18th and 30th. The nightly batch was running each time.",
    },
    { note: "Shorter", text: "Four times, always during the nightly batch." },
  ];
  let page = 2;

  // For demo purposes only: a real page asks the assistant again.
  function tryAgain() {
    versions = [
      ...versions,
      {
        note: "With more detail",
        text: "It restarted four times in November. The nightly batch ran each time, and the peak was above the limit of 8 GiB on two of the twelve nodes.",
      },
    ];
    page = versions.length;
  }
</script>

<ChatLog labelText="Conversation with the assistant">
  <ChatMessage from="me" author="You">
    How often did it restart in November?
  </ChatMessage>
  <ChatMessage variant="plain" author="Assistant" showAuthor>
    {versions[page - 1].text}
    <ActionBar slot="footer" size="sm" labelText="Answer">
      <ActionBarButton labelText="Copy" icon={Copy} />
      <ActionBarButton labelText="Try again" icon={Renew} on:click={tryAgain} />
      <ChatVersions
        bind:page
        count={versions.length}
        note={versions[page - 1].note}
      />
    </ActionBar>
  </ChatMessage>
</ChatLog>
