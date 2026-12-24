<script lang="ts">
  import ChatSteps from "carbon-components-svelte/Chat/ChatSteps.svelte";
  import type { ComponentProps } from "svelte";

  export let steps: ComponentProps<ChatSteps>["steps"] = [];
  export let running = false;
  export let open = false;
  export let details = false;
  export let groupText = (group: string, count: number) =>
    `Read ${count} ${group}`;
</script>

{#if details}
  <ChatSteps {steps} {running} {groupText} bind:open let:step>
    Output of {step.id}
  </ChatSteps>
{:else}
  <ChatSteps {steps} {running} {groupText} bind:open />
{/if}
