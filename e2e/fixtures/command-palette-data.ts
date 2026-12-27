import type { CommandPaletteItem } from "carbon-components-svelte/CommandPalette/CommandPalette.svelte";
import Add from "carbon-icons-svelte/lib/Add.svelte";
import Chip from "carbon-icons-svelte/lib/Chip.svelte";
import DataBase from "carbon-icons-svelte/lib/DataBase.svelte";
import Document from "carbon-icons-svelte/lib/Document.svelte";
import Moon from "carbon-icons-svelte/lib/Moon.svelte";
import Receipt from "carbon-icons-svelte/lib/Receipt.svelte";
import Restart from "carbon-icons-svelte/lib/Restart.svelte";
import TrashCan from "carbon-icons-svelte/lib/TrashCan.svelte";

const page = (
  id: string,
  text: string,
  endText: string,
  icon: CommandPaletteItem["icon"] = Document,
) => ({ id, text, endText, keywords: endText, icon, href: `#${id}` });

export const pages: CommandPaletteItem[] = [
  page("instances", "Instances", "Compute", Chip),
  page("images", "Images", "Compute", Chip),
  page("ssh-keys", "SSH keys", "Compute", Chip),
  page("databases", "Databases", "Storage", DataBase),
  page("buckets", "Buckets", "Storage", DataBase),
  page("backups", "Backups", "Storage", DataBase),
  page("invoices", "Invoices", "Billing", Receipt),
  page("budgets", "Budgets", "Billing", Receipt),
];

const instances = [
  "worker-fra-01",
  "worker-fra-02",
  "worker-fra-03",
  "billing-api-01",
  "accounts-api",
].map((text) => ({ id: text, text, endText: "Running" }));

export const commands: CommandPaletteItem[] = [
  { id: "create", text: "Create an instance", icon: Add, shortcut: "alt+n" },
  {
    id: "restart",
    text: "Restart an instance",
    icon: Restart,
    step: {
      label: "Restart",
      placeholder: "Name of an instance",
      items: instances,
    },
  },
  { id: "theme", text: "Use the dark theme", icon: Moon },
  { id: "delete", text: "Delete this project", icon: TrashCan },
];

export const docs: CommandPaletteItem[] = [
  "Restart an instance safely",
  "Create an instance from an image",
  "Set a budget",
  "Rotate an SSH key",
].map((text) => ({ id: text, text, endText: "Docs", icon: Document }));

export const resources: CommandPaletteItem[] = [
  "worker-fra-01",
  "worker-fra-02",
  "worker-fra-03",
  "worker-fra-04",
  "worker-fra-05",
  "worker-fra-06",
  "worker-fra-07",
].map((text) => ({
  id: `resource-${text}`,
  text,
  endText: "Instance",
  icon: Chip,
}));
