<script>
  import {
    Button,
    ContainedList,
    ContainedListItem,
  } from "carbon-components-svelte";

  let clickedItem = null;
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

<ContainedList data-testid="small-action" labelText="New since Friday">
  <Button slot="action" kind="ghost" size="small">See all</Button>
  <ContainedListItem>orders-nightly stopped</ContainedListItem>
</ContainedList>
