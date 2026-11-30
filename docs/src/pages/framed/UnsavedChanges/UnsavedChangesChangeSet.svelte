<script>
  import {
    Button,
    createChangeSet,
    createUnsavedChanges,
    Dropdown,
    Select,
    SelectionBar,
    SelectItem,
    Stack,
    TextInput,
    trackUnsavedChanges,
  } from "carbon-components-svelte";

  const plans = { standard: "Standard", enterprise: "Enterprise" };
  const regions = [
    { id: "us-east", text: "US East" },
    { id: "eu-west", text: "EU West" },
    { id: "ap-south", text: "Asia Pacific South" },
  ];

  const changes = createChangeSet({
    name: "Payments API",
    plan: "standard",
    region: "us-east",
  });

  // The frame is a page of its own; skip the browser's leave prompt here.
  const unsaved = createUnsavedChanges({ beforeUnload: false });
  unsaved.onSaved(() => changes.commit());

  let saving = false;

  function regionText(id) {
    return regions.find((region) => region.id === id)?.text;
  }

  function unsavedText(count) {
    return count === 1 ? "1 unsaved change" : `${count} unsaved changes`;
  }

  async function save() {
    saving = true;
    // Send `$changes.patch`: only the fields that changed.
    await new Promise((resolve) => setTimeout(resolve, 300));
    saving = false;
    unsaved.markSaved();
  }
</script>

<div use:trackUnsavedChanges={{ store: unsaved, dirty: $changes.count > 0 }}>
  <Stack gap={6}>
    <TextInput
      labelText="Service name"
      value={$changes.values.name}
      changed={$changes.keys.has("name")}
      originalText={$changes.original.name}
      on:input={(event) => changes.set("name", String(event.detail))}
    />
    <Select
      labelText="Plan"
      selected={$changes.values.plan}
      changed={$changes.keys.has("plan")}
      originalText={plans[$changes.original.plan]}
      on:update={(event) => changes.set("plan", event.detail)}
    >
      <SelectItem value="standard" text="Standard" />
      <SelectItem value="enterprise" text="Enterprise" />
    </Select>
    <Dropdown
      labelText="Region"
      items={regions}
      selectedId={$changes.values.region}
      changed={$changes.keys.has("region")}
      originalText={regionText($changes.original.region)}
      on:select={(event) => changes.set("region", event.detail.selectedId)}
    />
    <SelectionBar
      count={$changes.count}
      selectedText={unsavedText}
      clearText="Discard"
      on:clear={() => changes.discard()}
    >
      <Button slot="actions" disabled={saving} on:click={save}>Save</Button>
    </SelectionBar>
  </Stack>
</div>
