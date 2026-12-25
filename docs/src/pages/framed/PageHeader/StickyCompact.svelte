<script>
  import {
    Breadcrumb,
    BreadcrumbItem,
    Breakpoint,
    Button,
    ButtonSet,
    ContainedList,
    ContainedListItem,
    Content,
    Header,
    OverflowMenu,
    OverflowMenuItem,
    PageHeader,
    Tab,
    TabContent,
    Tabs,
    Tag,
  } from "carbon-components-svelte";

  let size;

  $: isPhone = size === "sm";

  const events = Array.from({ length: 30 }, (_, index) => ({
    id: index,
    text: `Backup ${30 - index} completed`,
  }));
</script>

<Breakpoint bind:size />

<Header companyName="IBM" platformName="Cloud" />

<Content style="padding: 0">
  <PageHeader
    sticky="compact"
    stickyOffset="stack"
    title="billing-api-01"
    subtitle="4 vCPU, 16 GiB, Frankfurt"
  >
    <Breadcrumb slot="breadcrumb" noTrailingSlash>
      <BreadcrumbItem href="/instances">Instances</BreadcrumbItem>
    </Breadcrumb>
    <Tag slot="titleEnd" type="green" size="sm">Running</Tag>
    <svelte:fragment slot="actions">
      {#if isPhone}
        <Button>Connect</Button>
        <OverflowMenu size="xl" flipped iconDescription="More actions">
          <OverflowMenuItem text="Restart" />
          <OverflowMenuItem text="Create backup" />
        </OverflowMenu>
      {:else}
        <ButtonSet>
          <Button kind="secondary">Restart</Button>
          <Button>Connect</Button>
        </ButtonSet>
      {/if}
    </svelte:fragment>
    <Tabs slot="tabs">
      <Tab label="Activity" />
      <Tab label="Monitoring" />
    </Tabs>
    <TabContent>
      <ContainedList labelText="Recent activity" hideLabel>
        {#each events as event (event.id)}
          <ContainedListItem>{event.text}</ContainedListItem>
        {/each}
      </ContainedList>
    </TabContent>
    <TabContent>Monitoring</TabContent>
  </PageHeader>
</Content>
