<script lang="ts">
  import RunPlan from "carbon-components-svelte/viz/RunPlan/RunPlan.svelte";
  import type { RunPlanNode } from "carbon-components-svelte/viz/utils/plan.js";
  import type { ComponentProps } from "svelte";

  export let plan: RunPlanNode | undefined = {
    type: "sequence",
    children: [
      { id: "build", label: "Build", status: "complete" },
      {
        type: "parallel",
        children: [
          { id: "unit", label: "Unit tests", status: "active" },
          {
            type: "group",
            label: "Site",
            children: [{ id: "docs", label: "Docs", secondaryLabel: "2 min" }],
          },
        ],
      },
      {
        type: "loop",
        max: 3,
        value: 1,
        children: [
          { id: "fix", label: "Fix" },
          { id: "check", label: "Check" },
        ],
      },
    ],
  };
  export let options: Partial<ComponentProps<RunPlan>> = {};
  export let selected: string | number | undefined = undefined;
  export let onselect: (detail: unknown) => void = () => {};
  export let slotted = false;
</script>

{#if slotted}
  <RunPlan {plan} label="Release" let:step>
    <i>{step.id}</i>
    <b slot="group" let:group>{group.children.length} step</b>
  </RunPlan>
{:else}
  <RunPlan
    {plan}
    label="Release"
    bind:selected
    on:select={(e) => onselect(e.detail)}
    {...options}
  />
{/if}
<output data-testid="selected">{selected ?? ""}</output>
