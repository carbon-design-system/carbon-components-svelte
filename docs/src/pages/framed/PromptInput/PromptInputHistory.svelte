<script>
  import { LocalStorage, PromptInput } from "carbon-components-svelte";

  let history = [
    "Summarize last night's incidents",
    "Which services failed their health check last night?",
  ];
</script>

<LocalStorage key="assistant-prompt-history" bind:value={history} />
<PromptInput placeholder="Press the up arrow to recall a prompt" bind:history />
