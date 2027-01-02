<script lang="ts">
  import {
    BadgeIndicator,
    Box,
    Breadcrumb,
    BreadcrumbItem,
    Breakpoint,
    Button,
    ButtonSet,
    Column,
    CommandPalette,
    ContainedList,
    ContainedListItem,
    Content,
    createMessages,
    DataTable,
    DescriptionList,
    DescriptionListItem,
    downloadFile,
    Dropdown,
    Header,
    HeaderAction,
    HeaderGlobalAction,
    HeaderNav,
    HeaderNavItem,
    HeaderPanelLink,
    HeaderPanelLinks,
    HeaderSideNavItems,
    HeaderSwitcher,
    HeaderUtilities,
    IconIndicator,
    Link,
    matchWords,
    NotificationsPanel,
    OverflowMenu,
    OverflowMenuItem,
    PageHeader,
    ProfileMenu,
    ProfileMenuDivider,
    ProfileMenuHeader,
    ProfileMenuItem,
    ProfileMenuList,
    Row,
    SideNav,
    SideNavFilter,
    SideNavItems,
    SideNavLink,
    SideNavMenu,
    SideNavMenuItem,
    SkipToContent,
    Stack,
    Text,
    toCsv,
    Toolbar,
    ToolbarContent,
    ToolbarSearch,
    UserAvatar,
  } from "carbon-components-svelte";
  import Dashboard from "carbon-icons-svelte/lib/Dashboard.svelte";
  import Help from "carbon-icons-svelte/lib/Help.svelte";
  import Notification from "carbon-icons-svelte/lib/Notification.svelte";
  import Search from "carbon-icons-svelte/lib/Search.svelte";
  import Switcher from "carbon-icons-svelte/lib/Switcher.svelte";
  import { tick } from "svelte";
  import { createAddress } from "../../../app-frame-address";
  import {
    accounts,
    groups,
    headerPages,
    type Instance,
    instancesOf,
    otherPages,
    regions,
  } from "../../../app-frame-samples";

  const headers = [
    { key: "name", value: "Name" },
    { key: "state", value: "State" },
    { key: "region", value: "Region", priority: 2 },
    { key: "size", value: "Size", priority: 3 },
    { key: "address", value: "Address", priority: 2 },
  ] as const;

  const stateKinds = {
    Running: "succeeded",
    Starting: "in-progress",
    Stopped: "not-started",
  } as const;

  const pages = [
    ...groups.flatMap(({ text, icon, pages }) =>
      pages.map((page) => ({ ...page, icon, group: text })),
    ),
    ...[...headerPages, ...otherPages].map((page) => ({
      ...page,
      icon: undefined,
      group: "",
    })),
  ];

  const HOUR = 3_600_000;
  const messages = createMessages([
    {
      kind: "warning",
      title: "The certificate of api.example.com ends in 9 days",
      source: "Certificates",
      timestamp: Date.now() - HOUR,
    },
    {
      kind: "success",
      title: "worker-fra-02 is running again",
      source: "Instances",
      timestamp: Date.now() - 3 * HOUR,
    },
    {
      kind: "info",
      title: "The invoice for November is ready",
      source: "Invoices",
      read: true,
      timestamp: Date.now() - 70 * HOUR,
    },
  ]);
  const { unread } = messages;

  // Everything that a link to this page has to bring back.
  const address = createAddress();
  $: pageId = $address.get("page") ?? "overview";
  $: instanceId = $address.get("instance") ?? "";
  $: region = $address.get("region") ?? "";
  $: query = $address.get("q") ?? "";
  $: accountId = $address.get("account") ?? accounts[0].id;

  $: account = accounts.find(({ id }) => id === accountId) ?? accounts[0];
  $: accountParam = account === accounts[0] ? "" : `&account=${account.id}`;
  $: page = pages.find(({ id }) => id === pageId);

  /** Another account has other instances, so it starts from the list. */
  const switchAccount = (id: string) =>
    address.go(address.with({ account: id, instance: "", region: "", q: "" }));

  let recentIds = [accounts[12].id, accounts[3].id];
  let states: Record<string, Instance["state"]> = {};
  $: instances = instancesOf(account.id).map((instance) => ({
    ...instance,
    state: states[instance.id] ?? instance.state,
  }));
  $: rows = instances.filter((row) => !region || row.region === region);
  $: instance = instances.find(({ id }) => id === instanceId);

  let filteredRowIds: ReadonlyArray<string> = [];
  $: shownRows = rows.filter(({ id }) => filteredRowIds.includes(id));
  let isSideNavOpen = false;
  let searching = false;
  let wanted = "";
  let size: "sm" | "md" | "lg" | "xlg" | "max" | undefined;
  $: narrow = size === "sm";

  /** In place: Back would otherwise undo it letter by letter. */
  function search(event: Event) {
    const { value } = event.currentTarget as HTMLInputElement;
    address.replace(address.with({ q: value }));
  }

  function restart(id: string) {
    states = { ...states, [id]: "Starting" };
    setTimeout(() => {
      states = { ...states, [id]: "Running" };
    }, 3000);
  }

  function exportRows() {
    downloadFile(toCsv(headers, shownRows), "instances.csv");
  }

  // An instance takes the place of its list, so the focus moves to its name,
  // and from there back to its row.
  let shownId: string | undefined;
  $: moveFocus(instanceId);
  async function moveFocus(id: string) {
    const lastId = shownId;
    shownId = id;
    if (lastId === undefined || lastId === id) return;
    await tick();
    const target = id ? "page-title" : `instance-${lastId}`;
    document.getElementById(target)?.focus();
    if (id) window.scrollTo(0, 0);
  }
</script>

<Breakpoint bind:size />

<Header companyName="Ostmere" platformName="Cloud" href="?" bind:isSideNavOpen>
  <svelte:fragment slot="skipToContent"><SkipToContent /></svelte:fragment>
  <HeaderNav links aria-label="Ostmere Cloud">
    <HeaderNavItem
      href="?page=overview{accountParam}"
      text="Resources"
      isSelected={!headerPages.some(({ id }) => id === pageId)}
    />
    {#each headerPages as { id, text } (id)}
      <HeaderNavItem
        href="?page={id}{accountParam}"
        {text}
        isSelected={id === pageId}
      />
    {/each}
  </HeaderNav>
  <HeaderUtilities>
    <HeaderSwitcher
      hideWithNav
      items={accounts}
      selectedId={account.id}
      bind:recentIds
      search={matchWords}
      searchLabelText="Name or number"
      allText={(count) => `All ${count} accounts`}
      on:select={({ detail }) => switchAccount(detail.selectedId)}
    />
    <HeaderGlobalAction
      iconDescription="Search"
      icon={Search}
      shortcut="mod+k"
      on:click={() => (searching = true)}
    />
    <HeaderGlobalAction
      iconDescription="Help"
      icon={Help}
      on:click={() => address.go(`?page=help${accountParam}`)}
    />
    <HeaderAction
      anchored
      iconDescription="Notifications, {$unread} unread"
      icon={Notification}
      closeIcon={Notification}
      tooltipAlignment="end"
    >
      <svelte:fragment slot="badge">
        {#if $unread > 0}
          <BadgeIndicator kind="info" aria-hidden="true" />
        {/if}
      </svelte:fragment>
      <NotificationsPanel {messages} />
    </HeaderAction>
    <ProfileMenu>
      <UserAvatar slot="avatar" size="md" name="Priya Raman" />
      <ProfileMenuHeader name="Priya Raman" username={account.text} text="">
        <UserAvatar slot="avatar" size="lg" name="Priya Raman" />
      </ProfileMenuHeader>
      <ProfileMenuDivider />
      <ProfileMenuList>
        <ProfileMenuItem href="?page=profile{accountParam}">
          Profile
        </ProfileMenuItem>
        <ProfileMenuItem href="?page=sign-out{accountParam}">
          Sign out
        </ProfileMenuItem>
      </ProfileMenuList>
    </ProfileMenu>
    <HeaderAction iconDescription="Apps" icon={Switcher} tooltipAlignment="end">
      <HeaderPanelLinks>
        <HeaderPanelLink href="?" text="Cloud" isSelected />
        <HeaderPanelLink href="/framed/AppFrame/ServiceDesk" text="Desk" />
        <HeaderPanelLink href="/framed/AppFrame/RoomBooking" text="Rooms" />
      </HeaderPanelLinks>
    </HeaderAction>
  </HeaderUtilities>
</Header>

<SideNav bind:isOpen={isSideNavOpen} ariaLabel="Resources">
  <HeaderSwitcher
    labelText="Account"
    items={accounts}
    selectedId={account.id}
    bind:recentIds
    search={matchWords}
    searchLabelText="Name or number"
    allText={(count) => `All ${count} accounts`}
    on:select={({ detail }) => switchAccount(detail.selectedId)}
  />
  <SideNavFilter>
    <SideNavItems>
      <HeaderSideNavItems links hasDivider>
        {#each headerPages as { id, text } (id)}
          <HeaderNavItem
            href="?page={id}{accountParam}"
            {text}
            isSelected={id === pageId}
          />
        {/each}
      </HeaderSideNavItems>
      <SideNavLink
        icon={Dashboard}
        href="?page=overview{accountParam}"
        text="Overview"
        isSelected={pageId === "overview"}
      />
      {#each groups as { text, icon, pages } (text)}
        <SideNavMenu
          {icon}
          {text}
          expanded={pages.some(({ id }) => id === pageId)}
        >
          {#each pages as { id, text } (id)}
            {#if id === "instances"}
              <SideNavMenuItem
                href="?page={id}{accountParam}"
                {text}
                isSelected={id === pageId}
              >
                <Text slot="badge" type="body-compact-01" color="secondary"
                  >{instances.length}</Text
                >
              </SideNavMenuItem>
            {:else}
              <SideNavMenuItem
                href="?page={id}{accountParam}"
                {text}
                isSelected={id === pageId}
              />
            {/if}
          {/each}
        </SideNavMenu>
      {/each}
    </SideNavItems>
  </SideNavFilter>
</SideNav>

<Content style="padding: 0">
  {#if pageId === "instances" && instance}
    <PageHeader grid="full-width" sticky="compact" stickyOffset="stack">
      <svelte:fragment slot="breadcrumb">
        <Breadcrumb noTrailingSlash>
          <BreadcrumbItem href="?page=instances{accountParam}">
            Instances
          </BreadcrumbItem>
        </Breadcrumb>
      </svelte:fragment>
      <span slot="titleChildren" id="page-title" tabindex="-1">
        {instance.name}
      </span>
      <svelte:fragment slot="titleEnd">
        <IconIndicator
          kind={stateKinds[instance.state]}
          label={instance.state}
        />
      </svelte:fragment>
      <svelte:fragment slot="actions">
        <ButtonSet>
          <Button kind="tertiary" on:click={() => restart(instance.id)}>
            {instance.state === "Stopped" ? "Start" : "Restart"}
          </Button>
        </ButtonSet>
      </svelte:fragment>
      <Row padding>
        <Column>
          <Stack gap={7}>
            <DescriptionList columns={narrow ? 2 : 4}>
              <DescriptionListItem term="Address">
                {instance.address}
              </DescriptionListItem>
              <DescriptionListItem term="Region">
                {instance.region}
              </DescriptionListItem>
              <DescriptionListItem term="Size">
                {instance.size}
              </DescriptionListItem>
              <DescriptionListItem term="Created">
                {instance.created}
              </DescriptionListItem>
            </DescriptionList>
            <ContainedList labelText="Last changes">
              <ContainedListItem
                >Snapshot created, today at 02:00</ContainedListItem
              >
              <ContainedListItem>
                Restarted by Tomasz Nowak, December 18 at 16:42
              </ContainedListItem>
              <ContainedListItem>
                Moved to {instance.size}, December 11 at 09:15
              </ContainedListItem>
            </ContainedList>
          </Stack>
        </Column>
      </Row>
    </PageHeader>
  {:else if pageId === "instances"}
    <PageHeader
      grid="full-width"
      sticky="compact"
      stickyOffset="stack"
      title="Instances"
      subtitle="{shownRows.length < instances.length
        ? `${shownRows.length} of `
        : ''}{instances.length} instances in {account.text}"
    >
      <svelte:fragment slot="actions">
        {#if narrow}
          <Button href="?page=create-instance{accountParam}">Create</Button>
        {:else}
          <ButtonSet>
            <Button kind="tertiary" on:click={exportRows}>Export</Button>
            <Button href="?page=create-instance{accountParam}">Create</Button>
          </ButtonSet>
        {/if}
        <OverflowMenu size="xl" flipped iconDescription="More actions">
          {#if narrow}
            <OverflowMenuItem text="Export" on:click={exportRows} />
          {/if}
          <OverflowMenuItem href="?page=limits{accountParam}" text="Limits" />
        </OverflowMenu>
      </svelte:fragment>
      <Row padding>
        <Column>
          <DataTable
            sortable
            {headers}
            {rows}
            emptyText="No instances in this region"
            noResultsText="No instance has this name"
          >
            <Toolbar>
              <ToolbarSearch
                persistent
                shouldFilterRows
                labelText="Search instances"
                placeholder="Search instances"
                value={query}
                bind:filteredRowIds
                on:input={search}
                on:clear={() => address.replace(address.with({ q: "" }))}
              />
              <ToolbarContent>
                <Dropdown
                  type="inline"
                  labelText="Region"
                  hideLabel
                  items={[
                    { id: "", text: "All regions" },
                    ...regions.map((name) => ({ id: name, text: name })),
                  ]}
                  selectedId={region}
                  on:select={({ detail }) =>
                    address.replace(
                      address.with({ region: detail.selectedId }),
                    )}
                />
              </ToolbarContent>
            </Toolbar>
            <svelte:fragment slot="cell" let:row let:cell>
              {#if cell.key === "name"}
                <Link
                  id="instance-{row.id}"
                  href="?page=instances&instance={row.id}{accountParam}"
                >
                  {cell.value}
                </Link>
              {:else if cell.key === "state"}
                <IconIndicator
                  kind={stateKinds[row.state]}
                  label={cell.value}
                />
              {:else}
                {cell.value}
              {/if}
            </svelte:fragment>
          </DataTable>
        </Column>
      </Row>
    </PageHeader>
  {:else if pageId === "overview"}
    <PageHeader grid="full-width" title="Overview" subtitle={account.text}>
      <Row padding>
        <Column sm={4} md={8} lg={8}>
          <ContainedList labelText="Look at these next">
            <ContainedListItem href="?page=backups{accountParam}">
              2 backups failed last night
            </ContainedListItem>
            <ContainedListItem href="?page=image-scans{accountParam}">
              3 container images have a known weakness
            </ContainedListItem>
            <ContainedListItem href="?page=certificates{accountParam}">
              1 certificate ends in 9 days
            </ContainedListItem>
          </ContainedList>
        </Column>
        <Column sm={4} md={8} lg={8}>
          <Box padding={5}
            ><Stack gap={4}>
              <Text tag="h2" type="heading-compact-01">Costs in December</Text>
              <Text type="heading-05">€18,420</Text>
              <Text tag="p">€1,130 less than in November</Text>
              <Link href="?page=costs{accountParam}">See costs</Link>
            </Stack></Box
          >
        </Column>
      </Row>
    </PageHeader>
  {:else}
    <PageHeader grid="full-width" title={page?.text ?? "No such page"}>
      <Row padding>
        <Column>
          <Text tag="p">{page?.about ?? "The link may be old."}</Text>
        </Column>
      </Row>
    </PageHeader>
  {/if}
</Content>

<CommandPalette
  bind:open={searching}
  bind:query={wanted}
  placeholder="Pages and instances"
  groups={[
    {
      id: "pages",
      label: "Pages",
      items: pages.map(({ id, text, group, icon }) => ({
        id,
        text,
        icon,
        endText: group,
        href: `?page=${id}${accountParam}`,
      })),
    },
    {
      id: "instances",
      label: "Instances",
      items: instances.map(({ id, name, state }) => ({
        id: `instance-${id}`,
        text: name,
        endText: state,
        href: `?page=instances&instance=${id}${accountParam}`,
      })),
    },
    {
      id: "more",
      label: "More",
      items: wanted.trim()
        ? [
            {
              id: "all",
              text: `All results for ${wanted.trim()}`,
              icon: Search,
              href: `/framed/AppFrame/SearchResults?q=${encodeURIComponent(wanted.trim())}`,
            },
          ]
        : [],
    },
  ]}
/>
