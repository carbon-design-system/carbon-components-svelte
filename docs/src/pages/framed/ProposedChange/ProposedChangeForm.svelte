<script lang="ts">
  import {
    Button,
    ButtonSet,
    createProposals,
    ProposedChange,
    Stack,
    TextInput,
  } from "carbon-components-svelte";

  const before = (time: string, minutes: number) => {
    const [hours, rest] = time.split(":").map(Number);
    const total = Math.max(0, (hours || 0) * 60 + (rest || 0) - minutes);
    const pad = (value: number) => String(value).padStart(2, "0");
    return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
  };

  const proposals = createProposals([
    { id: "Cut-off", from: "15:30", to: "15:00", by: "bank" },
    {
      id: "Approve until",
      from: "15:00",
      to: (now) => before(now["Cut-off"], 30),
      by: "bank",
    },
    {
      id: "Remind the approvers",
      from: "14:30",
      to: (now) => before(now["Cut-off"], 60),
      by: "bank",
    },
  ]);

  $: [reason] = $proposals.reasons;
</script>

<Stack gap={6}>
  <p>The bank closes 30 minutes earlier from January 1.</p>
  {#each Object.values($proposals.items) as { id, from, shown, status } (id)}
    <ProposedChange {status} {from} let:describedby>
      <TextInput
        labelText={id}
        value={shown}
        aria-describedby={describedby}
        on:input={({ detail }) => proposals.type(id, String(detail ?? ""))}
      />
    </ProposedChange>
  {/each}
  <ButtonSet>
    <Button
      kind="secondary"
      disabled={reason.accepted === 0}
      on:click={() => proposals.undo("bank")}>Undo</Button
    >
    <Button
      disabled={reason.ready === 0}
      on:click={() => proposals.accept("bank")}
    >
      {reason.ready > 0 ? `Accept ${reason.ready}` : "Accept"}
    </Button>
  </ButtonSet>
</Stack>
