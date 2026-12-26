<script lang="ts">
  import {
    BottomNav,
    BottomNavLink,
    Content,
    Header,
    SideNav,
    SideNavItems,
    SideNavLink,
  } from "carbon-components-svelte";
  import Chip from "carbon-icons-svelte/lib/Chip.svelte";
  import Dashboard from "carbon-icons-svelte/lib/Dashboard.svelte";
  import DataBase from "carbon-icons-svelte/lib/DataBase.svelte";
  import Security from "carbon-icons-svelte/lib/Security.svelte";

  const params = new URLSearchParams(window.location.search);
  const root = document.documentElement;
  if (params.get("theme") === "g100") root.classList.add("bx--g100");
  if (params.get("dir") === "rtl") root.dir = "rtl";
  if (params.has("large")) root.style.fontSize = "200%";

  const german = params.get("lang") === "de";
  const long = params.has("long");
  const names = long
    ? ["Verladetore", "Fahrzeuge", "Ladungsträger", "Schadensmeldungen"]
    : german
      ? ["Übersicht", "Instanzen", "Datenbanken", "Zugriffe"]
      : ["Overview", "Instances", "Databases", "Access"];
  const moreText = long ? "Weitere" : german ? "Mehr" : "More";
  const icons = [Dashboard, Chip, DataBase, Security];
  const pages = names.map((text, index) => ({
    text,
    icon: icons[index],
    isSelected: index === 1,
  }));

  let isSideNavOpen = false;
</script>

<Header companyName="IBM" platformName="Cloud" bind:isSideNavOpen />
<SideNav ariaLabel="All pages" bind:isOpen={isSideNavOpen}>
  <SideNavItems>
    {#each pages as page (page.text)}
      <SideNavLink href="#main" {...page} />
    {/each}
  </SideNavItems>
</SideNav>
<Content id="main">
  <h1>{names[1]}</h1>
  {#each Array(30) as _, row}
    <p>Row {row + 1}</p>
  {/each}
  <button type="button">Last button</button>
</Content>
<BottomNav bind:isSideNavOpen {moreText}>
  {#each pages as page, index (page.text)}
    <BottomNavLink href="#main" {...page} badge={index === 3 ? 2 : undefined} />
  {/each}
</BottomNav>
