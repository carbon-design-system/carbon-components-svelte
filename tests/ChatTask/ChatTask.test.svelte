<script lang="ts">
  import ChatTask from "carbon-components-svelte/Chat/ChatTask.svelte";
  import type { ComponentProps } from "svelte";

  export let status: ComponentProps<ChatTask>["status"] = "active";
  export let currentIndex = 1;
  export let value: number | undefined = undefined;
  export let open = false;
</script>

<ChatTask
  steps={["Raise the limit", "Restart the pods", "Watch the memory"]}
  {currentIndex}
  {value}
  {status}
  stepText="Node 6 of 10"
  bind:open
>
  <button type="button" slot="action">Pause</button>
  <button type="button">Stop after this node</button>
</ChatTask>
<span data-testid="open">{open}</span>
