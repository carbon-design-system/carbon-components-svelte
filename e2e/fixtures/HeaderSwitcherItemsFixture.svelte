<script lang="ts">
  import {
    Header,
    HeaderSwitcher,
    HeaderUtilities,
    matchWords,
    ProfileMenuItem,
    ProfileMenuList,
  } from "carbon-components-svelte";
  import Add from "carbon-icons-svelte/lib/Add.svelte";

  const params = new URLSearchParams(window.location.search);
  const count = Number(params.get("count") ?? 30);
  const statusParam = params.get("status");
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
  const teams = ["Finance", "Retail", "Logistics", "Research", "Procurement"];
  const roles = ["Administrator", "Editor", "Viewer"];

  const all = Array.from({ length: count }, (_, i) => {
    const round = Math.floor(i / 50);
    const team = teams[Math.floor(i / 10) % teams.length];
    return {
      id: `a${i}`,
      text: `${team} ${places[i % 10]}${round ? ` ${round + 1}` : ""}`,
      description: params.has("one-line")
        ? undefined
        : `${2041177 + 7919 * i}, ${roles[i % 3]}`,
      group: params.has("groups") ? team : undefined,
      href: params.has("links") ? `?count=${count}&links&to=${i}` : undefined,
    };
  });
  if (params.has("long") && all[1]) {
    all[1].text =
      "Umbrella Regional Distribution and Logistics Cooperative of Lower Saxony";
  }

  let items = params.has("empty") ? [] : all;
  let status = (statusParam ?? undefined) as "loading" | "error" | undefined;
  let selectedId = params.get("selected") ?? "a0";
  let recentIds = params.get("recent")?.split(",") ?? [];
  let log = "";

  function retry() {
    status = "loading";
    log += "retry ";
  }

  function load() {
    items = all;
    status = undefined;
  }
</script>

<Header companyName="IBM" platformName="Cloud">
  {#if !params.has("end")}
    <HeaderSwitcher
      {items}
      {status}
      bind:selectedId
      bind:recentIds
      search={params.has("no-search") ? undefined : matchWords}
      searchLabelText="Name or number"
      allText={(count) => `All ${count} accounts`}
      noResultsText={(value) =>
        `No account has "${value}" in its name or number.`}
      errorText="The accounts didn't load."
      on:select={(event) => {
        log += `${event.detail.selectedId} `;
        if (params.has("cancel")) event.preventDefault();
      }}
      on:retry={retry}
    >
      <ProfileMenuList>
        <ProfileMenuItem icon={Add}>Create account</ProfileMenuItem>
      </ProfileMenuList>
    </HeaderSwitcher>
  {:else}
    <HeaderUtilities>
      {#if params.get("end") === "slot"}
        <HeaderSwitcher text="Finance Europe">
          <ProfileMenuList>
            <ProfileMenuItem icon={Add}>Create account</ProfileMenuItem>
          </ProfileMenuList>
        </HeaderSwitcher>
      {:else}
        <HeaderSwitcher {items} {selectedId} />
      {/if}
    </HeaderUtilities>
  {/if}
</Header>
<main style:padding="5rem 1rem 1rem">
  <button type="button" on:click={load}>Load</button>
  <p>Selected: <span data-testid="selected">{selectedId}</span></p>
  <p>Recent: <span data-testid="recent">{recentIds.join(",")}</span></p>
  <p>Events: <span data-testid="log">{log.trim()}</span></p>
</main>
