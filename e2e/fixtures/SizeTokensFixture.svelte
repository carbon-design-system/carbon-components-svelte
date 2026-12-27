<script lang="ts">
  import {
    Button,
    DataTable,
    Dropdown,
    Stack,
    TextInput,
  } from "carbon-components-svelte";
  import Add from "carbon-icons-svelte/lib/Add.svelte";

  const servers = Array.from({ length: 200 }, (_, i) => ({
    id: `s${i + 1}`,
    text: `Server ${i + 1}`,
  }));
  const headers = [{ key: "text", value: "Name" }] as const;
</script>

<!-- A theme of its own, taller than the page's. -->
<div
  data-testid="zone"
  style:--cds-size-medium="3.5rem"
  style:--cds-size-large="4rem"
>
  <Stack gap={5}>
    <div>
      <Button>Save</Button>
      <Button icon={Add} iconDescription="Add" />
    </div>
    <TextInput labelText="Name" />
    <Dropdown labelText="Server" items={servers} />
    <DataTable size="medium" virtualize {headers} rows={servers} />
  </Stack>
</div>
