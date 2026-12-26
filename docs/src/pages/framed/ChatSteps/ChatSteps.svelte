<script>
  import {
    ChatLog,
    ChatMessage,
    ChatSteps,
    CodeSnippet,
  } from "carbon-components-svelte";

  const steps = [
    {
      id: "events",
      text: "Read the events of watsonx-prod",
      duration: 1400,
      output: "02:14  Warning  OOMKilled\n02:31  Warning  OOMKilled",
    },
    {
      id: "memory",
      text: "Read the memory of 12 nodes",
      duration: 6200,
      output: "worker-fra-03  8.2Gi  51%\nworker-fra-07  8.1Gi  50%",
    },
    {
      id: "changes",
      text: "Look for changes in ServiceNow",
      status: /** @type {const} */ ("error"),
      note: "ServiceNow didn't answer. The answer goes on without it.",
      duration: 10_100,
      output: "504 Gateway Timeout",
    },
  ];
</script>

<ChatLog labelText="Conversation with the assistant">
  <ChatMessage from="me" author="You">
    Find out why the inference pods restart.
  </ChatMessage>
  <ChatMessage author="Assistant">
    <ChatSteps {steps} let:step>
      <CodeSnippet type="multi" hideCopyButton code={step.output} />
    </ChatSteps>
    Both restarts were out-of-memory kills. The nightly batch now runs at the same
    time as most requests.
  </ChatMessage>
</ChatLog>
