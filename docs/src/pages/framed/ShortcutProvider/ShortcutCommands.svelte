<script>
  import {
    Button,
    CommandPalette,
    ShortcutHelp,
    ShortcutProvider,
    Stack,
  } from "carbon-components-svelte";

  let open = false;
  let message = "Press a shortcut, or choose a command";

  const commands = [
    {
      keys: "mod+shift+i",
      label: "Create an incident",
      onTrigger: () => (message = "Created an incident"),
    },
    {
      keys: "mod+shift+e",
      label: "Export the report",
      onTrigger: () => (message = "Exported the report"),
    },
  ];

  const items = commands.map(({ keys, label, onTrigger }) => ({
    id: label,
    text: label,
    shortcut: keys,
    data: onTrigger,
  }));
</script>

<ShortcutProvider shortcuts={commands}>
  <ShortcutHelp />
  <CommandPalette
    bind:open
    shortcut="mod+k"
    groups={[{ id: "commands", label: "Commands", items }]}
    on:select={({ detail }) => detail.item.data()}
  />
  <Stack gap={5}>
    <div>
      <Button on:click={() => (open = true)}>Open commands</Button>
    </div>
    <p aria-live="polite">{message}</p>
  </Stack>
</ShortcutProvider>
