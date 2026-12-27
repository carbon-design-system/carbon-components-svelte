<script lang="ts">
  import {
    BigNumber,
    Button,
    ClickableTile,
    Dialog,
    InlineNotification,
    TextInput,
    Tile,
  } from "carbon-components-svelte";

  // `?plain` leaves the tokens out.
  const isPlain = new URLSearchParams(location.search).has("plain");
  if (!isPlain) document.documentElement.classList.add("motion-tokens");

  let isOpen = false;
</script>

<div class="page">
  <h2 class="bx--type-heading-05">Statements for December</h2>
  <InlineNotification
    lowContrast
    hideCloseButton
    kind="warning"
    title="Node 4 is full"
    subtitle="The letters after 03:22 wait"
  />
  <Tile>
    <BigNumber labelText="Letters sent" value={2252} total={5015} />
  </Tile>
  <ClickableTile href="#log">Open the log of last night</ClickableTile>
  <TextInput labelText="Restart at" value="04:10" />
  <Button on:click={() => (isOpen = true)}>Restart</Button>
</div>

<Dialog bind:open={isOpen} aria-label="Restart">
  <p>Restart from the statements of 04:10?</p>
  <Button size="small" on:click={() => (isOpen = false)}>Not now</Button>
</Dialog>

<style>
  :global(.motion-tokens) {
    --ccs-duration-fast-01: 300ms;
    --ccs-duration-moderate-02: 0.9s;
    --ccs-ease-standard: linear;
    --ccs-focus-width: 3px;
    --ccs-focus-offset: 2px;
    --ccs-font-heading: Georgia, serif;
    --ccs-notification-edge: 1px;
  }

  .page {
    display: grid;
    max-width: 25rem;
    padding: 0.5rem;
    gap: 1rem;
  }
</style>
