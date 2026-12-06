<script>
  import {
    Content,
    Header,
    ShellBanner,
    SideNav,
    SideNavItems,
    SideNavLink,
    SkipToContent,
    Stack,
  } from "carbon-components-svelte";

  let isSideNavOpen = false;

  const checks = Array.from({ length: 30 }, (_, index) => {
    const hour = String(9 + Math.floor(index / 4)).padStart(2, "0");
    const minute = String((index % 4) * 15).padStart(2, "0");
    const result = index % 5 === 4 ? "failed" : "passed";
    return `${hour}:${minute} UTC: health check on api-gateway ${result}`;
  });
</script>

<Header companyName="Acme" platformName="Status" bind:isSideNavOpen>
  <svelte:fragment slot="skipToContent"><SkipToContent /></svelte:fragment>
</Header>

<SideNav ariaLabel="Side navigation" rail bind:isOpen={isSideNavOpen}>
  <SideNavItems>
    <SideNavLink href="/overview" text="Overview" />
    <SideNavLink href="/incidents" text="Incidents" />
  </SideNavItems>
</SideNav>

<Content>
  <ShellBanner
    sticky
    kind="error"
    label="Incident"
    title="Some API requests are failing."
    subtitle="We are investigating and will post an update within the hour."
  />
  <Stack gap={5}>
    <h1>Health checks</h1>
    <p>Scroll to see the banner stick under the header.</p>
    {#each checks as check (check)}
      <p>{check}</p>
    {/each}
  </Stack>
</Content>
