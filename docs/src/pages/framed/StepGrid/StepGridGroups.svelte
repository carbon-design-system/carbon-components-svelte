<script>
  import { DataTable, Stack, StepGrid } from "carbon-components-svelte";

  const steps = [
    { id: "till", text: "Till" },
    { id: "labels", text: "Labels" },
    { id: "mail", text: "Mail" },
  ];

  const groups = [
    { id: "done", text: "Done" },
    { id: "half", text: "Half done" },
    { id: "none", text: "Not begun" },
  ];

  const halfDone = [
    { id: "Lurup", shares: [1, 0.84, 0] },
    { id: "Niendorf", shares: [1, 0.52, 0] },
    { id: "Osdorf", shares: [1, 0.2, 0] },
    { id: "Ottensen", shares: [0.4, 0, 0] },
  ];

  const shops = (group, count, share) =>
    Array.from({ length: count }, (_, index) => ({
      id: `${group}-${index}`,
      group,
      shares: steps.map(() => share),
    }));

  const items = [
    ...shops("done", 23, 1),
    ...halfDone.map((shop) => ({ ...shop, group: "half" })),
    ...shops("none", 11, 0),
  ];

  const begun = items.filter((item) => item.shares[0] > 0);

  const headers = [
    { key: "id", value: "Shop" },
    { key: "till", value: "Till" },
    { key: "labels", value: "Labels" },
  ];

  const percent = (share) => `${share * 100}%`;

  let selectedGroupId = "half";

  $: rows =
    selectedGroupId === "half"
      ? halfDone.map(({ id, shares }) => ({
          id,
          till: percent(shares[0]),
          labels: percent(shares[1]),
        }))
      : [];
</script>

<Stack gap={6}>
  <StepGrid
    labelText="Shops with new prices"
    {items}
    {steps}
    {groups}
    bind:selectedGroupId
    box={{
      itemIds: begun.map((item) => item.id),
      stepIds: ["till", "labels"],
    }}
  />
  {#if rows.length > 0}
    <DataTable size="medium" {headers} {rows} />
  {/if}
</Stack>
