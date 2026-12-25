<script>
  import { Button, Stack, TextChange } from "carbon-components-svelte";

  let showBefore = false;
</script>

<Stack gap={5}>
  <TextChange
    bind:showBefore
    before="On 11 January the two small nodes get more memory. Until then the batch starts at 02:00, and the report arrives two hours later."
    after="On 11 January the nodes worker-fra-03 and worker-fra-07 get more memory. Until then the batch starts at 04:00, and the report arrives two hours later."
  />
  <div>
    <Button
      kind="tertiary"
      size="small"
      on:click={() => (showBefore = !showBefore)}
    >
      {showBefore ? "Hide the text before" : "Show the text before"}
    </Button>
  </div>
</Stack>
