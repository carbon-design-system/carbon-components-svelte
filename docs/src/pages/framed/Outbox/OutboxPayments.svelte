<script lang="ts">
  import {
    Button,
    createOutbox,
    DataTable,
    Stack,
    Tag,
    Toggle,
  } from "carbon-components-svelte";
  import { onMount } from "svelte";

  type Payment = { payee: string; amount: number };

  /** A server that remembers what it booked, by key. */
  const booked = new Set<string>();
  let breaksOff = false;

  const wait = (ms: number) =>
    new Promise((resolve) => {
      setTimeout(resolve, ms);
    });

  const outbox = createOutbox<Payment>(
    async (_payment, { key }) => {
      await wait(900);
      booked.add(key);
      // The payment was booked, but the answer gets lost.
      if (breaksOff) throw new TypeError("Failed to fetch");
    },
    {
      check: async (key) => {
        if (breaksOff) return undefined;
        await wait(900);
        return booked.has(key) ? "done" : "missing";
      },
      hold: (payment) =>
        payment.amount > 25_000 && "Over 25,000, needs a second person",
      offline: false,
    },
  );

  onMount(() => {
    for (const payment of payments.slice(0, 3)) outbox.add(payment);
    return outbox.destroy;
  });

  const payments: Payment[] = [
    { payee: "Harlan Optik GmbH", amount: 1240 },
    { payee: "Veldkamp Bloemen B.V.", amount: 48_000 },
    { payee: "Lenné Keramik GmbH", amount: 310 },
    { payee: "Kuusi Design Oy", amount: 2875 },
  ];
  let added = 3;

  const STATES = {
    waiting: { text: "Not sent", type: "gray" },
    held: { text: "On hold", type: "purple" },
    sending: { text: "Sending", type: "blue" },
    unknown: { text: "No answer yet", type: "magenta" },
    rejected: { text: "Refused", type: "red" },
    done: { text: "Sent", type: "green" },
  } as const;

  $: rows = $outbox.items.map(({ key, value, state, reason }) => ({
    id: key,
    ...value,
    state,
    reason,
  }));
</script>

<Stack gap={6}>
  <Stack orientation="horizontal" gap={7}>
    <Toggle
      size="sm"
      labelText="Connected"
      toggled
      on:toggle={({ detail }) => outbox.setOnline(detail.toggled)}
    />
    <Toggle size="sm" labelText="Answers get lost" bind:toggled={breaksOff} />
  </Stack>
  <DataTable
    title="Payments"
    description="{$outbox.counts.done} of {rows.length} sent"
    headers={[
      { key: "payee", value: "Payee" },
      { key: "amount", value: "Amount", kind: "number" },
      { key: "state", value: "Status", minWidth: "12rem" },
    ]}
    {rows}
  >
    <svelte:fragment slot="cell" let:row let:cell>
      {#if cell.key === "state"}
        <Stack orientation="horizontal" gap={3} align="center">
          <Tag size="sm" type={STATES[row.state].type} title={row.reason}
            >{STATES[row.state].text}</Tag
          >
          {#if row.state === "held"}
            <Button
              kind="ghost"
              size="small"
              on:click={() => outbox.release(row.id)}>Release</Button
            >
          {/if}
        </Stack>
      {:else}
        {cell.value.toLocaleString("en-US")}
      {/if}
    </svelte:fragment>
  </DataTable>
  <div>
    <Button
      size="small"
      on:click={() => outbox.add(payments[added++ % payments.length])}
      >Pay another</Button
    >
  </div>
</Stack>
