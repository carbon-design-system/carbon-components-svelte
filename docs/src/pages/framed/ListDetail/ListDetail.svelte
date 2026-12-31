<script>
  import {
    Button,
    ContainedList,
    DescriptionList,
    DescriptionListItem,
    ListDetail,
    ListDetailItem,
    queryParam,
    Stack,
    TextArea,
  } from "carbon-components-svelte";

  const requests = [
    {
      id: "REQ-48213",
      title: "Laptop does not start after the update",
      from: "Elena Fischer",
      time: "09:42",
      text: "It stops at a black screen. Restarting it twice did not help.",
    },
    {
      id: "REQ-48210",
      title: "New monitor for the Munich office",
      from: "Marta Silva",
      time: "09:15",
      text: "The one at desk 14 flickers. Is there a spare one in the store?",
    },
    {
      id: "REQ-48207",
      title: "Slow network in building 4",
      from: "Noah Klein",
      time: "08:50",
      text: "It started this morning, for all three of us in the office.",
    },
    {
      id: "REQ-48204",
      title: "Docking station loses the second screen",
      from: "Aiko Tanaka",
      time: "08:31",
      text: "The second screen goes dark when I plug in the headset.",
    },
    {
      id: "REQ-48201",
      title: "VPN disconnects every hour",
      from: "Tomasz Nowak",
      time: "08:04",
      text: "I have to sign in again each time, also at home.",
    },
  ];

  const requestId = queryParam("request", {
    defaultValue: "",
    addHistory: true,
  });

  $: request = requests.find(({ id }) => id === $requestId);
</script>

<ListDetail
  ids={requests.map(({ id }) => id)}
  bind:selectedId={$requestId}
  listText="Requests"
  detailText={request?.title}
>
  <ContainedList slot="list" labelText="Requests" hideLabel>
    {#each requests as { id, title, from, time } (id)}
      <ListDetailItem {id} href="?request={id}">
        <strong>{title}</strong>
        <div>{from}, {time}</div>
      </ListDetailItem>
    {/each}
  </ContainedList>
  <svelte:fragment slot="detail">
    {#if request}
      <Stack gap={6}>
        <h3>{request.title}</h3>
        <DescriptionList>
          <DescriptionListItem term="Request">{request.id}</DescriptionListItem>
          <DescriptionListItem term="From">{request.from}</DescriptionListItem>
        </DescriptionList>
        <p>{request.text}</p>
        <TextArea labelText="Answer" />
        <div><Button>Send</Button></div>
      </Stack>
    {/if}
  </svelte:fragment>
</ListDetail>
