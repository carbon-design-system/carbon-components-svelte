<script>
  import {
    Button,
    LocalStorage,
    shortcut,
    ShortcutHelp,
    ShortcutProvider,
    Stack,
  } from "carbon-components-svelte";

  let open = false;
  let singleKeys = true;
  let message = "Press F to filter";

  function filter() {
    message = "Filtered the incidents";
  }
</script>

<LocalStorage key="single-key-shortcuts" bind:value={singleKeys} />

<ShortcutProvider bind:singleKeys>
  <ShortcutHelp bind:open />
  <Stack gap={5}>
    <Stack orientation="horizontal" gap={5} align="center">
      <div
        use:shortcut={{
          keys: "f",
          label: "Filter incidents",
          onTrigger: filter,
        }}
      >
        <Button kind="secondary" on:click={filter}>Filter incidents</Button>
      </div>
      <Button kind="ghost" on:click={() => (open = true)}>
        Keyboard shortcuts
      </Button>
    </Stack>
    <p aria-live="polite">{message}</p>
  </Stack>
</ShortcutProvider>
