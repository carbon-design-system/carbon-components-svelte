<script lang="ts">
  import Heatmap from "carbon-components-svelte/viz/Heatmap/Heatmap.svelte";

  const data = [
    { who: "Ada Lind", other: "Hana Mori", minutes: 12 },
    { who: "Hana Mori", other: "Ada Lind", minutes: 3 },
  ];
</script>

<Heatmap {data} x="other" y="who" value="minutes" selectable>
  <svelte:fragment slot="column" let:column>{column[0]}</svelte:fragment>
  <a slot="row" let:row href="#{row}">{row[0]}</a>
</Heatmap>
