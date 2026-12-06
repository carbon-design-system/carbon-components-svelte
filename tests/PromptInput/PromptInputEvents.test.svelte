<script lang="ts">
  import PromptInput from "carbon-components-svelte/PromptInput/PromptInput.svelte";

  export let value = "";
  /** Keys the consumer's `on:keydown` takes, as a command menu would. */
  export let takeKeys: string[] = [];
  /** Set to `true` for an `on:paste` that takes every paste. */
  export let takePaste = false;

  let log: string[] = [];
  const record = (line: string) => (log = [...log, line]);
</script>

<PromptInput
  bind:value
  on:keydown={(event) => {
    record(`keydown ${event.key}`);
    if (takeKeys.includes(event.key)) event.preventDefault();
  }}
  on:keyup={(event) => record(`keyup ${event.key}`)}
  on:focus={() => record("focus")}
  on:blur={() => record("blur")}
  on:input={() => record("input")}
  on:change={() => record("change")}
  on:paste={(event) => {
    record("paste");
    if (takePaste) event.preventDefault();
  }}
  on:submit={(event) => record(`submit ${event.detail.text}`)}
  on:attach={(event) =>
    record(`attach ${event.detail.items.map((item) => item.name)}`)}
/>
<button type="button">Elsewhere</button>
<output data-testid="log">{log.join(",")}</output>
