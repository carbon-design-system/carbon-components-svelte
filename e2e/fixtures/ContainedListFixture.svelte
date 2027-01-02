<script lang="ts">
  import {
    Button,
    ContainedList,
    ContainedListItem,
    ItemLabel,
    Search,
  } from "carbon-components-svelte";

  let clickedItem: string | null = null;
</script>

<div data-testid="contained-list">
  <ContainedList labelText="List title">
    <ContainedListItem interactive on:click={() => (clickedItem = "1")}>
      Item 1
    </ContainedListItem>
    <ContainedListItem interactive on:click={() => (clickedItem = "2")}>
      Item 2
    </ContainedListItem>
    <ContainedListItem data-testid="link-item" href="https://example.com">
      Item 3
    </ContainedListItem>
  </ContainedList>
</div>
<div data-testid="clicked-item">{clickedItem ?? "none"}</div>

<div data-testid="search-scroller" style="height: 200px; overflow: auto;">
  <ContainedList labelText="Members">
    <Search slot="search" placeholder="Filter members" />
    {#each Array.from({ length: 30 }, (_, i) => i + 1) as n}
      <ContainedListItem>Member {n}</ContainedListItem>
    {/each}
  </ContainedList>
</div>

<ContainedList data-testid="small-action" labelText="New since Friday">
  <Button slot="action" kind="ghost" size="small">See all</Button>
  <ContainedListItem>orders-nightly stopped</ContainedListItem>
</ContainedList>

<ContainedList data-testid="tall-row" labelText="Reviewers">
  <ContainedListItem>
    <ItemLabel titleText="Lena Voss" subtitleText="Design" />
    <Button slot="action" kind="ghost">Pause</Button>
  </ContainedListItem>
</ContainedList>

<div style="width: 320px">
  <ContainedList data-testid="wide-action" labelText="Free rooms">
    <ContainedListItem interactive>
      8 seats, screen and camera, free until 12:00
      <Button slot="action" kind="tertiary" size="field">Book 1 hour</Button>
    </ContainedListItem>
  </ContainedList>
</div>
