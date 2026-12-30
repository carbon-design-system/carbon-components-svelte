<script lang="ts">
  import type { DropdownItem } from "carbon-components-svelte/Dropdown/Dropdown.svelte";
  import Dropdown from "carbon-components-svelte/Dropdown/Dropdown.svelte";
  import Edit from "carbon-icons-svelte/lib/Edit.svelte";

  export let showIcon = false;
  export let selectedId = "0";

  const items: DropdownItem[] = [
    { id: "0", text: "With icon", icon: Edit },
    { id: "1", text: "No icon" },
  ];
</script>

<Dropdown {items} {showIcon} {selectedId} open labelText="Item icons" let:item>
  <span data-testid="item-{item.id}">{item.text}</span>
</Dropdown>
