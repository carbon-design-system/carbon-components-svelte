<script>
  import {
    Button,
    ContainedList,
    ContainedListItem,
    countPeople,
    ItemLabel,
    Modal,
    PeoplePicker,
  } from "carbon-components-svelte";

  const reason = "Has access already";
  const directory = [
    {
      id: "g-7",
      type: /** @type {const} */ ("group"),
      name: "Platform",
      memberCount: 61,
    },
    {
      id: "g-9",
      type: /** @type {const} */ ("group"),
      name: "Billing",
      memberCount: 34,
      disabled: true,
      disabledReason: reason,
    },
    {
      id: "u-1042",
      name: "Priya Raman",
      email: "priya.raman@example.com",
      description: "Engineer, Berlin",
      disabled: true,
      disabledReason: reason,
    },
    {
      id: "u-2290",
      name: "Marcus Oyelaran",
      email: "marcus.oyelaran@example.com",
      description: "Designer, Austin",
    },
    {
      id: "u-3118",
      name: "Hannah Lindqvist",
      email: "hannah.lindqvist@example.com",
      description: "Product manager, Dublin",
    },
  ];
  const withAccess = directory.filter((person) => person.disabled);

  let open = false;
  let value = [];

  $: count = countPeople(value);
</script>

<Button on:click={() => (open = true)}>Share</Button>

<Modal
  bind:open
  hasForm
  modalLabel="Alert in Production"
  modalHeading="Share “Too many failed payments”"
  primaryButtonText={count > 0 ? `Share with ${count}` : "Share"}
  primaryButtonDisabled={count === 0}
  secondaryButtonText="Cancel"
  on:click:button--secondary={() => (open = false)}
  on:submit={() => {
    open = false;
    value = [];
  }}
>
  <PeoplePicker
    labelText="People and groups"
    placeholder="Name or email"
    allowEmail
    inviteText={(people) =>
      people.length === 1
        ? `${people[0].email} gets an email and sees this alert only.`
        : `${people.length} people get an email and see this alert only.`}
    items={directory}
    bind:value
  />
  <ContainedList
    labelText="Who has access"
    style="margin-block-start: var(--cds-spacing-07)"
  >
    {#each withAccess as person (person.id)}
      <ContainedListItem>
        <ItemLabel
          titleText={person.name}
          subtitleText={person.email ?? `${person.memberCount} people`}
        />
      </ContainedListItem>
    {/each}
  </ContainedList>
</Modal>
