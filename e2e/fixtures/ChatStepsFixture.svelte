<script lang="ts">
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
      output:
        "oc get events -n watsonx-prod\n\n02:14  Warning  OOMKilled  granite-inference-7d9f-x2k4\n02:31  Warning  OOMKilled  granite-inference-7d9f-p8wq",
    },
    ...[
      "granite-inference",
      "embeddings-api",
      "rerank",
      "billing",
      "ingress",
      "nightly-batch",
      "vector-store",
      "gateway",
      "identity",
      "metering",
      "audit",
      "notebooks",
    ].map((name, index) => ({
      id: name,
      name,
      text: `Read the runbook of ${name}`,
      group: "runbooks",
      duration: index === 3 ? 4200 : 600 + index * 60,
      output: "",
    })),
    {
      id: "changes",
      text: "Look for changes in ServiceNow",
      status: "error" as const,
      note: "ServiceNow didn't answer. The answer goes on without it.",
      duration: 10_100,
      output: "504 Gateway Timeout",
    },
    {
      id: "schedule",
      text: "Compare the schedule of the nightly batch",
      activeText: "Comparing the schedule of the nightly batch",
      duration: 2300,
      output: '"0 4 * * *" to "0 2 * * *"',
    },
  ];

  const groupText = (group: string, count: number) => `Read ${count} ${group}`;
</script>

<ChatLog labelText="Conversation with the assistant">
  <ChatMessage from="me" author="You">
    Find out why the inference pods restart.
  </ChatMessage>
  <ChatMessage author="Assistant" data-testid="done">
    <ChatSteps open {steps} {groupText} let:step>
      <CodeSnippet type="multi" hideCopyButton code={step.output} />
    </ChatSteps>
    Both restarts were out-of-memory kills. The nightly batch now runs at the same
    time as most requests.
  </ChatMessage>
  <ChatMessage from="me" author="You">And the gateway?</ChatMessage>
  <ChatMessage author="Assistant" data-testid="running" streaming>
    <ChatSteps running {steps} {groupText} />
  </ChatMessage>
</ChatLog>
