<script>
  import { PromptInput, Stack, Text } from "carbon-components-svelte";
  import { onMount } from "svelte";

  let status = "ready";
  let asked = "";
  let next = [];
  let timer;

  // For demo purposes only: stands in for a streamed reply.
  function ask(text) {
    asked = text;
    status = "streaming";
    timer = setTimeout(answered, 5000);
  }

  function answered() {
    status = "ready";
    if (next.length === 0) return;
    const [text, ...rest] = next;
    next = rest;
    ask(text);
  }

  function stop() {
    clearTimeout(timer);
    answered();
  }

  onMount(() => () => clearTimeout(timer));
</script>

<Stack gap={5}>
  <Text>
    {status === "ready" ? "Nothing to answer." : `Answering: ${asked}`}
  </Text>
  {#each next as text}
    <Text>Next: {text}</Text>
  {/each}
  <PromptInput
    queueable
    placeholder="Ask about your deployments"
    {status}
    on:submit={(event) => ask(event.detail.text)}
    on:queue={(event) => (next = [...next, event.detail.text])}
    on:stop={stop}
  />
</Stack>
