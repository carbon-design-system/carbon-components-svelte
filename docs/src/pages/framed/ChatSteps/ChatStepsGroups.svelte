<script>
  import { ChatSteps } from "carbon-components-svelte";

  const names = [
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
  ];

  const steps = [
    { id: "events", text: "Read the events of watsonx-prod", duration: 1400 },
    ...names.map((name, index) => ({
      id: name,
      name,
      text: `Read the runbook of ${name}`,
      group: "runbooks",
      duration: index === 3 ? 4200 : 600 + index * 60,
    })),
    {
      id: "schedule",
      text: "Compare the schedule of the nightly batch",
      duration: 2300,
    },
  ];
</script>

<ChatSteps
  open
  {steps}
  groupText={(group, count) => `Read ${count} ${group}`}
/>
