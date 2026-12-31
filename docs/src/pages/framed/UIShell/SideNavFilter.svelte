<script>
  import {
    Column,
    Content,
    Grid,
    Header,
    Row,
    SideNav,
    SideNavFilter,
    SideNavItems,
    SideNavLink,
    SideNavMenu,
    SideNavMenuItem,
    SkipToContent,
  } from "carbon-components-svelte";
  import Chip from "carbon-icons-svelte/lib/Chip.svelte";
  import Dashboard from "carbon-icons-svelte/lib/Dashboard.svelte";
  import DataBase from "carbon-icons-svelte/lib/DataBase.svelte";
  import Network_3 from "carbon-icons-svelte/lib/Network_3.svelte";
  import Receipt from "carbon-icons-svelte/lib/Receipt.svelte";
  import Security from "carbon-icons-svelte/lib/Security.svelte";

  let isSideNavOpen = false;

  const groups = [
    {
      text: "Compute",
      icon: Chip,
      pages: [
        "Instances",
        "Images",
        "Snapshots",
        "Placement groups",
        "Reservations",
        "Dedicated hosts",
        "Templates",
      ],
    },
    {
      text: "Storage and data",
      icon: DataBase,
      pages: [
        "Volumes",
        "File shares",
        "Object storage",
        "Databases",
        "Database backups",
        "Data streams",
      ],
    },
    {
      text: "Network",
      icon: Network_3,
      pages: [
        "Virtual networks",
        "Subnets",
        "Floating IPs",
        "Load balancers",
        "VPN gateways",
        "Domains",
      ],
    },
    {
      text: "Security",
      icon: Security,
      pages: [
        "Users",
        "Access groups",
        "Service IDs",
        "SSH keys",
        "Certificates",
        "Audit log",
      ],
    },
    {
      text: "Billing",
      icon: Receipt,
      pages: ["Invoices", "Usage", "Budgets", "Payment methods"],
    },
  ];
</script>

<Header companyName="IBM" platformName="Cloud" bind:isSideNavOpen>
  <svelte:fragment slot="skipToContent"><SkipToContent /></svelte:fragment>
</Header>

<SideNav bind:isOpen={isSideNavOpen} ariaLabel="Pages">
  <SideNavFilter>
    <SideNavItems>
      <SideNavLink icon={Dashboard} href="#overview" text="Overview" />
      {#each groups as { text, icon, pages } (text)}
        <SideNavMenu {icon} {text}>
          {#each pages as page (page)}
            <SideNavMenuItem
              href="#{page.toLowerCase().replaceAll(' ', '-')}"
              text={page}
              isSelected={page === "Instances"}
            />
          {/each}
        </SideNavMenu>
      {/each}
    </SideNavItems>
  </SideNavFilter>
</SideNav>

<Content>
  <Grid>
    <Row>
      <Column><h1>Instances</h1></Column>
    </Row>
  </Grid>
</Content>
