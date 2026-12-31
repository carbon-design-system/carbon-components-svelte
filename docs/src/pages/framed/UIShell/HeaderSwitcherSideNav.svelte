<script>
  import {
    Content,
    Header,
    HeaderNav,
    HeaderNavItem,
    HeaderSideNavItems,
    HeaderSwitcher,
    SideNav,
    SideNavItems,
    SideNavLink,
    SkipToContent,
  } from "carbon-components-svelte";
  import Dashboard from "carbon-icons-svelte/lib/Dashboard.svelte";
  import Settings from "carbon-icons-svelte/lib/Settings.svelte";
  import VirtualMachine from "carbon-icons-svelte/lib/VirtualMachine.svelte";

  const items = [
    { id: "2041177", text: "Finance Europe", description: "Administrator" },
    { id: "2049096", text: "Finance Germany", description: "Editor" },
    { id: "2057015", text: "Retail France", description: "Viewer" },
  ];

  let isSideNavOpen = false;
  let selectedId = "2041177";

  $: selected = items.find((item) => item.id === selectedId);
</script>

<Header companyName="IBM" platformName="Cloud" bind:isSideNavOpen>
  <svelte:fragment slot="skipToContent"><SkipToContent /></svelte:fragment>
  <HeaderSwitcher hideWithNav {items} bind:selectedId />
  <HeaderNav aria-label="IBM Cloud">
    <HeaderNavItem href="#catalog" text="Catalog" />
    <HeaderNavItem href="#docs" text="Docs" />
  </HeaderNav>
</Header>

<SideNav ariaLabel="Pages" bind:isOpen={isSideNavOpen}>
  <HeaderSwitcher labelText="Account" {items} bind:selectedId />
  <SideNavItems>
    <HeaderSideNavItems hasDivider>
      <HeaderNavItem href="#catalog" text="Catalog" />
      <HeaderNavItem href="#docs" text="Docs" />
    </HeaderSideNavItems>
    <SideNavLink icon={Dashboard} href="#overview" text="Overview" isSelected />
    <SideNavLink icon={VirtualMachine} href="#instances" text="Instances" />
    <SideNavLink icon={Settings} href="#settings" text="Settings" />
  </SideNavItems>
</SideNav>

<Content>
  <h1>{selected?.text}</h1>
</Content>
