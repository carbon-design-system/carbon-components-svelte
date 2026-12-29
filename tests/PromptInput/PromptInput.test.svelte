<script lang="ts">
  import PromptInput from "carbon-components-svelte/PromptInput/PromptInput.svelte";
  import Tag from "carbon-components-svelte/Tag/Tag.svelte";
  import type { ComponentProps } from "svelte";

  export let value = "";
  export let attachments: ComponentProps<PromptInput>["attachments"] = [];
  export let history: string[] = [];
  export let historyLimit: ComponentProps<PromptInput>["historyLimit"] = 50;
  export let status: "ready" | "submitted" | "streaming" = "ready";
  export let queueable = false;
  export let sees: string[] = [];
  export let submitOn: "enter" | "mod-enter" = "enter";
  export let disabled = false;
  export let maxCount: number | undefined = undefined;
  export let hintText: ComponentProps<PromptInput>["hintText"] = undefined;
  export let accept = "";
  export let maxFiles = 10;
  export let maxFileSize: number | undefined = undefined;
  export let attachable = true;

  export let collapsible = false;
  export let collapsed: boolean | undefined = undefined;
  export let shortcut = "";
  export let collapseOnSubmit = true;

  let log: string[] = [];
  const record = (line: string) => (log = [...log, line]);
</script>

<PromptInput
  data-testid="field"
  bind:value
  bind:attachments
  bind:history
  {historyLimit}
  {status}
  {submitOn}
  {queueable}
  {disabled}
  {maxCount}
  {hintText}
  {accept}
  {maxFiles}
  {maxFileSize}
  {attachable}
  {collapsible}
  bind:collapsed
  {shortcut}
  {collapseOnSubmit}
  on:submit={(event) =>
    record(
      `submit ${JSON.stringify(event.detail.text)} [${event.detail.attachments.map((a) => a.name)}]`,
    )}
  on:queue={(event) =>
    record(
      `queue ${JSON.stringify(event.detail.text)} [${event.detail.attachments.map((a) => a.name)}]`,
    )}
  on:stop={() => record("stop")}
  on:attach={(event) =>
    record(`attach ${event.detail.items.map((a) => a.name)}`)}
  on:remove={(event) => record(`remove ${event.detail.attachment.name}`)}
  on:reject={(event) =>
    record(`reject ${event.detail.file.name} ${event.detail.reason}`)}
>
  <span slot="collapsedStart">2 running</span>
  <svelte:fragment slot="context">
    {#each sees as item (item)}
      <Tag
        filter
        title="Remove"
        on:close={() => (sees = sees.filter((other) => other !== item))}
        >{item}</Tag
      >
    {/each}
  </svelte:fragment>
  <button slot="tools" type="button">Model</button>
</PromptInput>
<button type="button">Elsewhere</button>
<input aria-label="Other field" />
<output data-testid="log">{log.join("\n")}</output>
<output data-testid="value">{value}</output>
