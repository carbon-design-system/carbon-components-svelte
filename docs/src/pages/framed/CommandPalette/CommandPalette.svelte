<script>
  import { Button, CommandPalette } from "carbon-components-svelte";
  import Add from "carbon-icons-svelte/lib/Add.svelte";
  import Chip from "carbon-icons-svelte/lib/Chip.svelte";
  import DataBase from "carbon-icons-svelte/lib/DataBase.svelte";
  import Moon from "carbon-icons-svelte/lib/Moon.svelte";
  import Receipt from "carbon-icons-svelte/lib/Receipt.svelte";

  const pages = [
    { id: "instances", text: "Instances", endText: "Compute", icon: Chip },
    { id: "images", text: "Images", endText: "Compute", icon: Chip },
    { id: "databases", text: "Databases", endText: "Storage", icon: DataBase },
    { id: "buckets", text: "Buckets", endText: "Storage", icon: DataBase },
    { id: "invoices", text: "Invoices", endText: "Billing", icon: Receipt },
    { id: "budgets", text: "Budgets", endText: "Billing", icon: Receipt },
  ];

  const commands = [
    {
      id: "create",
      text: "Create an instance",
      icon: Add,
      shortcut: "alt+n",
    },
    {
      id: "theme",
      text: "Use the dark theme",
      keywords: "night mode",
      icon: Moon,
    },
  ];

  let open = false;
  /** @type {import("carbon-components-svelte/src/CommandPalette/CommandPalette.svelte").CommandPaletteItem[]} */
  let recent = [pages[4]];
</script>

<Button on:click={() => (open = true)}>Search</Button>

<CommandPalette
  bind:open
  shortcut="mod+k"
  placeholder="Pages and commands"
  groups={[
    { id: "pages", label: "Pages", items: pages },
    { id: "commands", label: "Commands", items: commands, prefix: ">" },
  ]}
  {recent}
  on:select={({ detail }) => {
    const { item } = detail;
    recent = [item, ...recent.filter(({ id }) => id !== item.id)].slice(0, 3);
  }}
/>
