<script>
  import { Button, Coachmark, Stack } from "carbon-components-svelte";

  let open = false;
  let last = "None";
</script>

<Stack orientation="horizontal" gap={7} align="center">
  <Coachmark
    bind:open
    titleText="Saved filters"
    align="bottom-start"
    on:open={(event) => (last = `open (${event.detail.trigger})`)}
    on:close={(event) => (last = `close (${event.detail.trigger})`)}
  >
    Save the filters you use most, then apply them in one click.
  </Coachmark>
  <Button kind="tertiary" size="small" on:click={() => (open = !open)}>
    {open ? "Hide tip" : "Show tip"}
  </Button>
  <span>Last event: {last}</span>
</Stack>
