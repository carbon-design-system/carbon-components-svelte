<script lang="ts">
  import {
    ActionBar,
    ActionBarButton,
    ChatLog,
    ChatMessage,
    ChatVersions,
  } from "carbon-components-svelte";
  import Copy from "carbon-icons-svelte/lib/Copy.svelte";
  import Renew from "carbon-icons-svelte/lib/Renew.svelte";
  import ThumbsDown from "carbon-icons-svelte/lib/ThumbsDown.svelte";
  import ThumbsUp from "carbon-icons-svelte/lib/ThumbsUp.svelte";

  const params = new URLSearchParams(location.search);
  if (params.get("dir") === "rtl") document.documentElement.dir = "rtl";

  const questions = [
    "How often did it restart last night?",
    "How often did it restart in November?",
  ];
  const answers = [
    {
      how: "",
      text: "It restarted four times in November, and each time the nightly batch was running. Both restarts of last night were out-of-memory kills.",
    },
    { how: "Shorter", text: "Four times, always during the nightly batch." },
    {
      how: "With more detail",
      text: "It restarted on November 4, 11, 18 and 30. The nightly batch ran each time, and the peak was above the limit of 8 GiB on two of the twelve nodes.",
    },
  ];

  let question = 2;
  let answer = 3;
</script>

<ChatLog labelText="Conversation with the assistant">
  <ChatMessage from="me" author="You" data-testid="question">
    {questions[question - 1]}
    <ChatVersions
      slot="footer"
      labelText="Versions of the question"
      bind:page={question}
      count={questions.length}
    />
  </ChatMessage>
  <ChatMessage
    variant="plain"
    author="Assistant"
    showAuthor
    data-testid="answer"
  >
    <svelte:fragment slot="meta">Granite 4, 14:08</svelte:fragment>
    {answers[answer - 1].text}
    <ActionBar slot="footer" size="sm" labelText="Answer">
      <ActionBarButton labelText="Copy" icon={Copy} />
      <ActionBarButton labelText="Good answer" icon={ThumbsUp} />
      <ActionBarButton labelText="Bad answer" icon={ThumbsDown} />
      <ActionBarButton labelText="Try again" icon={Renew} />
      <ChatVersions
        labelText="Versions of the answer"
        bind:page={answer}
        count={answers.length}
        note={answers[answer - 1].how}
      />
    </ActionBar>
  </ChatMessage>
</ChatLog>
