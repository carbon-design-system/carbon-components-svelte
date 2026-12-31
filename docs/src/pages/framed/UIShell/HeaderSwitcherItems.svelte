<script>
  import {
    Content,
    Header,
    HeaderSwitcher,
    LocalStorage,
    matchWords,
    ProfileMenuItem,
    ProfileMenuList,
    SkipToContent,
  } from "carbon-components-svelte";
  import Add from "carbon-icons-svelte/lib/Add.svelte";

  const teams = ["Finance", "Retail", "Logistics"];
  const places = [
    "Europe",
    "Germany",
    "France",
    "Spain",
    "Italy",
    "Poland",
    "Norway",
    "Japan",
    "Canada",
    "Brazil",
  ];
  const roles = ["Administrator", "Editor", "Viewer"];

  const items = teams.flatMap((team, i) =>
    places.map((place, j) => ({
      id: `${team}-${place}`,
      text: `${team} ${place}`,
      description: `${2041177 + 7919 * (i * 10 + j)}, ${roles[j % 3]}`,
    })),
  );

  let selectedId = "Finance-Europe";
  let recentIds = ["Retail-France", "Finance-Spain"];

  $: selected = items.find((item) => item.id === selectedId);
</script>

<LocalStorage key="recent-accounts" bind:value={recentIds} />

<Header companyName="IBM" platformName="Cloud">
  <svelte:fragment slot="skipToContent"><SkipToContent /></svelte:fragment>
  <HeaderSwitcher
    {items}
    bind:selectedId
    bind:recentIds
    search={matchWords}
    searchLabelText="Name or number"
    allText={(count) => `All ${count} accounts`}
    noResultsText={(value) =>
      `No account has "${value}" in its name or number.`}
  >
    <ProfileMenuList>
      <ProfileMenuItem icon={Add}>Create account</ProfileMenuItem>
    </ProfileMenuList>
  </HeaderSwitcher>
</Header>

<Content>
  <h1>{selected?.text}</h1>
  <p>{selected?.description}</p>
</Content>
