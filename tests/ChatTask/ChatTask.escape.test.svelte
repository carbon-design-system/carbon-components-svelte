<script lang="ts">
  import Button from "carbon-components-svelte/Button/Button.svelte";
  import ChatTask from "carbon-components-svelte/Chat/ChatTask.svelte";
  import Add from "carbon-icons-svelte/lib/Add.svelte";

  export let onParentKeydown: (event: KeyboardEvent) => void = () => {};
</script>

<!-- svelte-ignore a11y-no-static-element-interactions -->
<div on:keydown={onParentKeydown}>
  <ChatTask steps={["Restart the pods"]}>
    <!-- As the style sheet has it in a narrow bar. -->
    <Button slot="action" icon={Add} style="font-size: 0px">Pause</Button>
  </ChatTask>
  <input aria-label="Other control" />
</div>
