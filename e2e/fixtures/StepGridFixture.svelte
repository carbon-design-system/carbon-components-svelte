<script lang="ts">
  import { Stack, StepGrid } from "carbon-components-svelte";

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
  const shops = (done: number, none: number) => [
    ...Array.from({ length: done }, (_, i) => ({
      id: `done-${i}`,
      group: "done",
      shares: [1, 1, 1],
    })),
    { id: "Lurup", group: "half", shares: [1, 0.84, 0] },
    { id: "Niendorf", group: "half", shares: [1, 0.52, 0] },
    { id: "Osdorf", group: "half", shares: [1, 0.2, 0] },
    { id: "Ottensen", group: "half", shares: [0.4, 0, 0] },
    ...Array.from({ length: none }, (_, i) => ({
      id: `none-${i}`,
      group: "none",
      shares: [0, 0, 0],
    })),
  ];
  const items = shops(23, 11);
  const begun = items.filter((item) => item.shares[0] > 0);
  const open = items.filter((item) => item.shares[2] < 1);

  let selectedGroupId: string | number | undefined = "half";
</script>

<Stack gap={7}>
  <div data-testid="groups">
    <StepGrid
      labelText="Shops"
      {items}
      {steps}
      {groups}
      bind:selectedGroupId
      box={{ itemIds: begun.map(({ id }) => id), stepIds: ["till", "labels"] }}
    />
  </div>
  <div data-testid="rtl" dir="rtl">
    <StepGrid
      labelText="Seven shops"
      items={shops(1, 2)}
      {steps}
      {groups}
      box={{ itemIds: ["Lurup", "Osdorf"], stepIds: ["till", "mail"] }}
    />
  </div>
  <div data-testid="plain">
    <StepGrid
      labelText="New prices in all shops"
      {items}
      {steps}
      box={{
        itemIds: open.map(({ id }) => id),
        stepIds: ["till", "labels", "mail"],
      }}
    />
  </div>
  <div data-testid="many">
    <StepGrid labelText="Many shops" items={shops(1, 155)} {steps} {groups} />
  </div>
</Stack>
