<script lang="ts">
  import {
    DescriptionList,
    DescriptionListItem,
  } from "carbon-components-svelte";

  const params = new URLSearchParams(location.search);
  if (params.has("rtl")) document.documentElement.dir = "rtl";

  const pods = Array.from({ length: 8 }, (_, i) => ({
    term: String(i),
    version: i === 0 ? "3.15.0, new" : "3.14.2",
  }));
</script>

<div class="page">
  <div class="panel">
    <DescriptionList
      columns={4}
      dividers
      size="sm"
      aria-label="Versions, 32px"
      data-testid="sm"
    >
      {#each pods as { term, version }, i (term)}
        <DescriptionListItem {term} highlight={i === 0}
          >{version}</DescriptionListItem
        >
      {/each}
    </DescriptionList>
  </div>
  <div class="panel">
    <DescriptionList
      columns={4}
      dividers
      aria-label="Versions"
      data-testid="md"
    >
      {#each pods.slice(0, 6) as { term }, i (term)}
        <DescriptionListItem {term} highlight={i === 2} kind="error"
          >{i === 2 ? "Failed" : "3.14.2"}</DescriptionListItem
        >
      {/each}
    </DescriptionList>
  </div>
  <div class="panel">
    <DescriptionList columns={2} dividers size="sm" aria-label="Release">
      <DescriptionListItem term="Version">3.15.0</DescriptionListItem>
      <DescriptionListItem term="Region">eu-de</DescriptionListItem>
      <DescriptionListItem term="Started">10:32</DescriptionListItem>
      <DescriptionListItem term="Goes back over">120 ms</DescriptionListItem>
    </DescriptionList>
  </div>
</div>

<style>
  .page {
    display: grid;
    gap: 1.5rem;
    max-inline-size: 36rem;
  }

  .panel {
    border: 1px solid var(--cds-border-subtle);
  }
</style>
