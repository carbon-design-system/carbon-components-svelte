<script>
  import {
    Button,
    ChatLog,
    ChatMessage,
    ChatSteps,
    Stack,
  } from "carbon-components-svelte";
  import { onMount } from "svelte";

  // For demo purposes only: stands in for what the assistant reports.
  const work = [
    {
      id: "events",
      text: "Read the events of watsonx-prod",
      activeText: "Reading the events of watsonx-prod",
      duration: 1400,
    },
    {
      id: "memory",
      text: "Read the memory of 12 nodes",
      activeText: "Reading the memory of 12 nodes",
      duration: 6200,
    },
    {
      id: "schedule",
      text: "Compare the schedule of the nightly batch",
      activeText: "Comparing the schedule of the nightly batch",
      duration: 2300,
    },
  ];

  let steps = [];
  let running = false;
  let timer;

  function next() {
    if (steps.length === work.length) {
      running = false;
      return;
    }
    const step = work[steps.length];
    steps = [...steps, step];
    timer = setTimeout(next, step.duration / 2);
  }

  function start() {
    clearTimeout(timer);
    steps = [];
    running = true;
    timer = setTimeout(next, 500);
  }

  onMount(() => () => clearTimeout(timer));
</script>

<Stack gap={5}>
  <Button size="small" on:click={start}>Ask</Button>
  <ChatLog labelText="Conversation with the assistant">
    <ChatMessage from="me" author="You">
      Find out why the inference pods restart.
    </ChatMessage>
    {#if running || steps.length > 0}
      <ChatMessage author="Assistant" streaming={running}>
        <ChatSteps {steps} {running} />
        {#if !running}
          Both restarts were out-of-memory kills.
        {/if}
      </ChatMessage>
    {/if}
  </ChatLog>
</Stack>
