<script lang="ts">
  import OrgChart from "carbon-components-svelte/viz/OrgChart/OrgChart.svelte";
  import type { ComponentProps } from "svelte";

  type Row = {
    id: string;
    lead: string | null;
    name: string;
    job: string;
    team?: string;
  };

  export let options: Partial<ComponentProps<OrgChart<Row>>> = {};
  export let collapsed: ReadonlyArray<string | number> = [];
  export let hidden: ReadonlyArray<string | number> = [];
  export let onselect: (detail: unknown) => void = () => {};
  export let ontoggle: (detail: unknown) => void = () => {};
  export let onlegend: (detail: unknown) => void = () => {};

  const data: Row[] = [
    { id: "i", lead: null, name: "Inês Duarte", job: "Site manager" },
    { id: "t", lead: "i", name: "Tomás Reis", job: "Production", team: "Make" },
    { id: "r", lead: "t", name: "Rita Lopes", job: "Press shop", team: "Make" },
    { id: "n", lead: "i", name: "Noor Haddad", job: "Quality", team: "Test" },
  ];
</script>

<OrgChart
  {data}
  id="id"
  parent="lead"
  label="name"
  sublabel="job"
  group="team"
  title="People"
  bind:collapsed
  bind:hidden
  on:select={(e) => onselect(e.detail)}
  on:toggle={(e) => ontoggle(e.detail)}
  on:legend:toggle={(e) => onlegend(e.detail)}
  {...options}
/>
