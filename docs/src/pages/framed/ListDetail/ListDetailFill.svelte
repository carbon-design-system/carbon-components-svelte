<script>
  import {
    ContainedList,
    ListDetail,
    ListDetailItem,
    Stack,
  } from "carbon-components-svelte";

  const messages = Array.from({ length: 20 }, (_, index) => ({
    id: 20 - index,
    title: `Release notes, week ${20 - index}`,
  }));

  let selectedId = 18;

  $: message = messages.find(({ id }) => id === selectedId);
</script>

<div style="block-size: 24rem">
  <ListDetail
    fill
    ids={messages.map(({ id }) => id)}
    bind:selectedId
    listText="Messages"
    detailText={message?.title}
  >
    <ContainedList slot="list" labelText="Messages" hideLabel>
      {#each messages as { id, title } (id)}
        <ListDetailItem {id}>{title}</ListDetailItem>
      {/each}
    </ContainedList>
    <svelte:fragment slot="detail">
      {#if message}
        <Stack gap={5}>
          <h3>{message.title}</h3>
          <p>What changed this week, and what to test before Friday.</p>
        </Stack>
      {/if}
    </svelte:fragment>
  </ListDetail>
</div>
