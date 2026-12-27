<script>
  import {
    Button,
    CommandPalette,
    ConfirmModal,
    InlineNotification,
  } from "carbon-components-svelte";
  import Restart from "carbon-icons-svelte/lib/Restart.svelte";
  import TrashCan from "carbon-icons-svelte/lib/TrashCan.svelte";

  const step = {
    placeholder: "Name of an instance",
    items: ["worker-fra-01", "worker-fra-02", "billing-api-01"].map((text) => ({
      id: text,
      text,
      endText: "Running",
    })),
  };

  const commands = [
    {
      id: "restart",
      text: "Restart an instance",
      icon: Restart,
      step: { ...step, label: "Restart" },
    },
    {
      id: "delete",
      text: "Delete an instance",
      icon: TrashCan,
      step: { ...step, label: "Delete" },
    },
  ];

  let open = false;
  let deleting = "";
  let done = "";
</script>

<Button on:click={() => (open = true)}>Run a command</Button>

{#if done}
  <InlineNotification
    lowContrast
    kind="success"
    title={done}
    on:close={() => (done = "")}
  />
{/if}

<CommandPalette
  bind:open
  labelText="Commands"
  placeholder="Commands"
  groups={[{ id: "commands", label: "Commands", items: commands }]}
  on:select={({ detail: { item, step } }) => {
    if (item.id === "delete") deleting = step.text;
    else done = `Restarting ${step.text}`;
  }}
/>

<ConfirmModal
  open={deleting !== ""}
  title="Delete {deleting}?"
  confirmText="Delete"
  on:confirm={() => (done = `Deleted ${deleting}`)}
  on:close={() => (deleting = "")}
>
  <p>Its disk is deleted too. Backups stay for 30 days.</p>
</ConfirmModal>
