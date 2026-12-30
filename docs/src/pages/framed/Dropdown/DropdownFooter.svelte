<script>
  import { Button, Dropdown, matchWords } from "carbon-components-svelte";
  import Add from "carbon-icons-svelte/lib/Add.svelte";
  import Branch from "carbon-icons-svelte/lib/Branch.svelte";

  let branches = [
    "main",
    "mei/pgpool",
    "mei/export-limit",
    "amara/certificates",
    "jonas/fees-2027",
    "kofi/v44-returns",
    "kofi/retry-window",
    "release/3.14",
  ];
  let selectedId = "main";
  let open = false;

  $: items = branches.map((name) => ({ id: name, text: name, icon: Branch }));

  function addBranch() {
    const name = `patch-${branches.length - 7}`;
    branches = [...branches, name];
    selectedId = name;
    open = false;
  }
</script>

<Dropdown
  showIcon
  labelText="Branch"
  searchLabelText="Find a branch"
  search={matchWords}
  {items}
  bind:selectedId
  bind:open
>
  <Button
    slot="footer"
    kind="ghost"
    size="small"
    icon={Add}
    on:click={addBranch}
  >
    New branch
  </Button>
</Dropdown>
