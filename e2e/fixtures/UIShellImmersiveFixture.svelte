<script lang="ts">
  import {
    Content,
    Header,
    HeaderGlobalAction,
    HeaderUtilities,
    PageHeader,
    SideNav,
    SideNavItems,
    SideNavLink,
    SkipToContent,
  } from "carbon-components-svelte";
  import Maximize from "carbon-icons-svelte/lib/Maximize.svelte";

  const params = new URLSearchParams(location.search);
  let immersive = params.has("immersive");
  const rail = params.has("rail");

  const sections = Array.from({ length: 6 }, (_, index) => ({
    id: `region-${index + 1}`,
    title: `Region ${index + 1}`,
  }));
</script>

<Header
  companyName="IBM"
  platformName="Docs"
  bind:immersive
  data-testid="header-name"
>
  <svelte:fragment slot="skipToContent">
    <SkipToContent />
  </svelte:fragment>
  <HeaderUtilities>
    <HeaderGlobalAction
      icon={Maximize}
      iconDescription="Focus mode"
      aria-pressed={immersive}
      shortcut="mod+shift+f"
      on:click={() => (immersive = !immersive)}
    />
  </HeaderUtilities>
</Header>
<SideNav isOpen {rail} ariaLabel="Side navigation">
  <SideNavItems>
    <SideNavLink href="#region-1" text="Overview" isSelected />
    <SideNavLink href="#region-2" text="Billing" />
  </SideNavItems>
</SideNav>
<Content data-testid="content">
  <PageHeader
    sticky
    stickyOffset="stack"
    data-testid="page-header"
    title="Release notes"
  />
  <p data-testid="paragraph">
    Focus mode moves the header and side navigation out of view.
  </p>
  <button type="button" data-testid="content-button">Export</button>
  {#each sections as section (section.id)}
    <section id={section.id} class="bx--box-p-5">
      <h2>{section.title}</h2>
      <p>Usage is billed by the hour in each region.</p>
    </section>
  {/each}
</Content>
