<script lang="ts">
  import {
    Button,
    ContainedList,
    Dropdown,
    IconIndicator,
    LayoutDirection,
    ListDetail,
    ListDetailItem,
    OverflowMenu,
    OverflowMenuItem,
    queryParam,
    Stack,
    TextArea,
  } from "carbon-components-svelte";

  const params = new URLSearchParams(location.search);
  const has = (name: string) => params.has(name);
  const count = Number(params.get("count") ?? 24);
  const width = params.get("width");

  const titles = [
    "Laptop does not start after the update",
    "New monitor for the Munich office",
    "Slow network in building 4",
    "Docking station loses the second screen",
    "Battery lasts less than an hour",
    "Keyboard types the wrong letters",
    "VPN disconnects every hour",
  ];
  const people = ["Elena Fischer", "Marta Silva", "Noah Klein"];
  const requests = Array.from({ length: count }, (_, index) => ({
    id: `REQ-${48213 - index * 3}`,
    title: titles[index % titles.length],
    from: people[index % people.length],
    isOpen: index % 9 !== 8,
  }));

  const id = queryParam("request", { defaultValue: "", addHistory: true });
  let openOnly = false;
  let prevented = false;
  const events: string[] = [];
  Object.assign(window, { events });

  $: shown = openOnly ? requests.filter(({ isOpen }) => isOpen) : requests;
  $: request = requests.find((request) => request.id === $id);

  function note(event: CustomEvent<{ id: string | number; trigger: string }>) {
    events.push(`${event.type} ${event.detail.id} ${event.detail.trigger}`);
    if (prevented) event.preventDefault();
  }
</script>

<main
  style:inline-size={width ? `${width}px` : undefined}
  style:block-size={has("fill") ? "480px" : undefined}
>
  {#if has("controls")}
    <Button size="small" on:click={() => (openOnly = true)}>Open only</Button>
    <Button size="small" on:click={() => (prevented = true)}>Prevent</Button>
    <Button size="small" on:click={() => ($id = "")}>Close outside</Button>
  {/if}
  <LayoutDirection dir={has("rtl") ? "rtl" : "ltr"} style="block-size: 100%">
    <ListDetail
      ids={shown.map(({ id }) => id)}
      bind:selectedId={$id}
      listText="Requests"
      detailText={request?.title}
      fill={has("fill")}
      on:open={note}
      on:close={note}
    >
      <ContainedList slot="list" labelText="Requests" hideLabel>
        {#each shown as { id, title, from, isOpen }, index (id)}
          <ListDetailItem {id} href="?request={id}">
            <div class="row">
              <strong>{title}</strong>
              <span class="small">{index < 5 ? "Today" : "Yesterday"}</span>
              <span class="small">{id} · {from}</span>
              <IconIndicator
                kind={isOpen ? "in-progress" : "pending"}
                label={isOpen ? "Open" : "Waiting"}
              />
            </div>
          </ListDetailItem>
        {/each}
      </ContainedList>
      <svelte:fragment slot="detail">
        {#if request}
          <Stack gap={6}>
            <div>
              <h2>{request.title}</h2>
              <span class="small">{request.id} · {request.from}</span>
            </div>
            <div class="row">
              <Dropdown
                labelText="Priority"
                selectedId="high"
                items={[
                  { id: "high", text: "High" },
                  { id: "low", text: "Low" },
                ]}
              />
              <OverflowMenu><OverflowMenuItem text="Assign" /></OverflowMenu>
            </div>
            <p>It started this morning, for all three of us in the office.</p>
            <TextArea labelText="Answer" />
            <div><Button>Send</Button></div>
          </Stack>
        {/if}
      </svelte:fragment>
    </ListDetail>
  </LayoutDirection>
</main>

<style>
  .row {
    display: grid;
    align-items: end;
    gap: 0.25rem 1rem;
    grid-template-columns: 1fr auto;
  }

  .row > :nth-child(even) {
    justify-self: end;
  }

  .small {
    color: var(--cds-text-secondary);
    font-size: 0.75rem;
  }

  h2 {
    font-size: 1.25rem;
    line-height: 1.4;
  }

  p {
    font-size: 0.875rem;
  }
</style>
