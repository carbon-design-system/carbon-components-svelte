<script lang="ts">
  import {
    Button,
    ContainedList,
    ContainedListItem,
    countPeople,
    createAsyncSource,
    ItemLabel,
    Modal,
    PeoplePicker,
  } from "carbon-components-svelte";
  import type { ComponentProps } from "svelte";

  type Person = NonNullable<ComponentProps<PeoplePicker>["value"]>[number];

  const FIRST = ["Aiko", "Ana", "Carlos", "Elena", "Hana", "Lena", "Mei"];
  const LAST = [
    "Haddad",
    "Lindqvist",
    "Osei",
    "Ito",
    "Meyer",
    "Petrov",
    "Vogt",
  ];
  const ROLES = ["Designer", "Engineer", "Architect", "Consultant"];
  const CITIES = ["Berlin", "Austin", "Tokyo", "São Paulo", "Dublin"];

  const people: Person[] = FIRST.flatMap((first, i) =>
    LAST.map((last, j) => ({
      id: i * LAST.length + j,
      name: `${first} ${last}`,
      email: `${first}.${last}@ibm.com`.toLowerCase(),
      description: `${ROLES[(i + j) % 4]}, ${CITIES[(i * 2 + j) % 5]}`,
    })),
  );
  const groups: Person[] = [
    { id: 1, type: "group", name: "Platform", memberCount: 61 },
    {
      id: 2,
      type: "group",
      name: "Billing",
      memberCount: 34,
      disabled: true,
      disabledReason: "Has access already",
    },
  ];
  const directory = [...groups, ...people];

  const query = new URLSearchParams(window.location.search);
  const only = query.get("only");

  let shared: Person[] = [groups[0], people[16], people[27]];
  let reviewers: Person[] = [];
  let owner: Person[] = [people[1]];
  let remote: Person[] = [];
  let open = query.has("modal");
  let shareWith: Person[] = [groups[0], people[16]];

  const source = createAsyncSource<Person[]>(
    (query, { signal }) =>
      new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          if (query === "fail") reject(new Error("offline"));
          else {
            const text = query.toLowerCase();
            resolve(
              people.filter(({ name }) => name.toLowerCase().includes(text)),
            );
          }
        }, 50);
        signal.addEventListener("abort", () => clearTimeout(timer));
      }),
  );
</script>

<main
  dir={query.get("dir") === "rtl" ? "rtl" : undefined}
  style="max-width: 40rem; padding: 1.5rem;"
>
  {#if !only || only === "share"}
    <PeoplePicker
      labelText="People and groups"
      helperText="They get an email with a link."
      placeholder="Name or email"
      allowEmail
      items={directory}
      suggestions={people.slice(10, 13)}
      bind:value={shared}
    />
    <p data-testid="count">{countPeople(shared)}</p>
  {/if}
  {#if !only || only === "owner"}
    <PeoplePicker
      labelText="Owner"
      multiple={false}
      items={people}
      bind:value={owner}
    />
    <p data-testid="owner">{owner.map(({ name }) => name).join()}</p>
  {/if}
  {#if !only || only === "source"}
    <PeoplePicker
      labelText="Reviewers"
      {source}
      loadingDelay={0}
      bind:value={remote}
    />
  {/if}
  {#if !only || only === "states"}
    {#each ["xs", "sm", "md", "xl"] as const as size (size)}
      <PeoplePicker
        labelText="Size {size}"
        {size}
        items={people}
        value={[
          groups[0],
          people[3],
          {
            id: "j@acme.com",
            name: "j@acme.com",
            email: "j@acme.com",
            invited: true,
          },
        ]}
      />
    {/each}
    <PeoplePicker labelText="Many" items={people} value={people.slice(0, 12)} />
    <PeoplePicker
      labelText="Invalid"
      items={people}
      value={people.slice(0, 2)}
      invalid
      invalidText="Pick somebody outside the team."
    />
    <PeoplePicker
      labelText="Warning"
      items={people}
      warn
      warnText="Nobody is picked."
    />
    <PeoplePicker
      labelText="Read-only"
      readonly
      items={people}
      value={people.slice(0, 2)}
    />
    <PeoplePicker
      labelText="Disabled"
      disabled
      items={people}
      value={[groups[0], ...people.slice(0, 2)]}
    />
  {/if}
  {#if !only || only === "expand"}
    <PeoplePicker
      labelText="Attendees"
      groups="expand"
      items={[
        {
          id: 3,
          type: "group",
          name: "Design",
          members: people.slice(0, 3),
          memberCount: 3,
        },
        ...people,
      ]}
      bind:value={reviewers}
    />
  {/if}
  <Button on:click={() => (open = true)}>Share</Button>
</main>

<Modal
  bind:open
  hasForm
  modalHeading="Share “Too many failed payments”"
  modalLabel="Alert in Production"
  primaryButtonText={shareWith.length > 0
    ? `Share with ${countPeople(shareWith)}`
    : "Share"}
  primaryButtonDisabled={shareWith.length === 0}
  secondaryButtonText="Cancel"
  on:click:button--secondary={() => (open = false)}
>
  <PeoplePicker
    labelText="Share with"
    allowEmail
    items={directory}
    bind:value={shareWith}
  />
  <ContainedList labelText="Who has access" style="margin-block-start: 2rem;">
    <ContainedListItem>
      <ItemLabel titleText="Lena Vogt" subtitleText="lena.vogt@ibm.com" />
    </ContainedListItem>
    <ContainedListItem>
      <ItemLabel titleText="Billing" subtitleText="34 people" />
    </ContainedListItem>
  </ContainedList>
</Modal>
