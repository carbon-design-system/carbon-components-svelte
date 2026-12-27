<script lang="ts">
  import StepGrid from "carbon-components-svelte/StepGrid/StepGrid.svelte";

  export let onChange: (detail: {
    selectedGroupId: string | number | undefined;
  }) => void = () => {};

  let selectedGroupId: string | number | undefined;
</script>

<StepGrid
  labelText="Shops"
  items={[
    { id: "altona", group: "done", shares: [1, 1] },
    { id: "lurup", group: "half", shares: [1, 0] },
    { id: "ottensen", group: "half", shares: [0.4, 0] },
    { id: "wedel", group: "none", shares: [0, 0] },
  ]}
  steps={[
    { id: "till", text: "Till" },
    { id: "mail", text: "Mail" },
  ]}
  groups={[
    { id: "done", text: "Done" },
    { id: "half", text: "Half done" },
    { id: "none", text: "Not begun" },
  ]}
  bind:selectedGroupId
  on:change={({ detail }) => onChange(detail)}
/>
<span data-testid="selected">{selectedGroupId}</span>
