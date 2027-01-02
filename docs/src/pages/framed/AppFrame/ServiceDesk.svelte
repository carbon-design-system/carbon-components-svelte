<script lang="ts">
  import {
    AppliedFilters,
    BadgeIndicator,
    Box,
    Button,
    Column,
    ContainedList,
    Content,
    defineFacets,
    DescriptionList,
    DescriptionListItem,
    EmptyState,
    facetCounts,
    FilterFlyout,
    FilterPanel,
    filterRecords,
    filtersFromSearchParams,
    filtersToSearchParams,
    Form,
    Grid,
    Header,
    HeaderAction,
    HeaderGlobalAction,
    HeaderPanelLink,
    HeaderPanelLinks,
    HeaderUtilities,
    IconIndicator,
    InlineNotification,
    ListDetail,
    ListDetailItem,
    NotificationActionButton,
    PageHeader,
    ProfileMenu,
    ProfileMenuDivider,
    ProfileMenuHeader,
    ProfileMenuItem,
    ProfileMenuList,
    queryParam,
    relaxFilters,
    Row,
    Search,
    ShapeIndicator,
    SideNav,
    SideNavItems,
    SideNavLink,
    SkipToContent,
    Stack,
    Text,
    TextArea,
    UserAvatar,
  } from "carbon-components-svelte";
  import type { DataTableFilter } from "carbon-components-svelte/src/DataTable/DataTable.svelte";
  import Education from "carbon-icons-svelte/lib/Education.svelte";
  import Filter from "carbon-icons-svelte/lib/Filter.svelte";
  import Help from "carbon-icons-svelte/lib/Help.svelte";
  import List from "carbon-icons-svelte/lib/List.svelte";
  import PauseOutline from "carbon-icons-svelte/lib/PauseOutline.svelte";
  import Report from "carbon-icons-svelte/lib/Report.svelte";
  import Settings from "carbon-icons-svelte/lib/Settings.svelte";
  import Switcher from "carbon-icons-svelte/lib/Switcher.svelte";
  import User from "carbon-icons-svelte/lib/User.svelte";
  import UserFollow from "carbon-icons-svelte/lib/UserFollow.svelte";
  import { tick } from "svelte";
  import { createAddress } from "../../../app-frame-address";
  import {
    me,
    nobody,
    type Request,
    requests,
    type Status,
  } from "../../../app-frame-samples";

  const facets = defineFacets([
    {
      key: "status",
      label: "Status",
      type: "list",
      options: [
        { value: "Open" },
        { value: "In progress" },
        { value: "Waiting" },
        { value: "Solved" },
      ],
    },
    {
      key: "owner",
      label: "Owner",
      type: "list",
      options: [
        me,
        "Jonas Weber",
        "Kenji Mori",
        "Lena Vogt",
        "Sofia Rossi",
        nobody,
      ].map((value) => ({ value })),
    },
    {
      key: "priority",
      label: "Priority",
      type: "list",
      options: [{ value: "High" }, { value: "Medium" }, { value: "Low" }],
    },
    {
      key: "kind",
      label: "Kind",
      type: "list",
      options: ["Access", "Email", "Hardware", "Network", "Software"].map(
        (value) => ({ value }),
      ),
    },
  ]);

  const statusKinds = {
    Open: "not-started",
    "In progress": "in-progress",
    Waiting: "pending",
    Solved: "succeeded",
  } as const;

  const is = (key: string, ...values: string[]): DataTableFilter => ({
    key,
    op: "eq",
    values,
  });
  const todo = is("status", "Open", "In progress", "Waiting");

  /** Filters that people use every day, as pages of the side nav. */
  const views = [
    {
      id: "mine",
      text: "My requests",
      icon: User,
      filters: [todo, is("owner", me)],
    },
    {
      id: "no-owner",
      text: "Without an owner",
      icon: UserFollow,
      filters: [todo, is("owner", nobody)],
    },
    {
      id: "waiting",
      text: "Waiting",
      icon: PauseOutline,
      filters: [is("status", "Waiting")],
    },
    { id: "all", text: "All requests", icon: List, filters: [] },
  ];

  const pages = [
    {
      id: "knowledge-base",
      text: "Knowledge base",
      icon: Education,
      about: "Answers to questions that come often.",
    },
    {
      id: "reports",
      text: "Reports",
      icon: Report,
      about: "How many requests came in, and how long they took.",
    },
    {
      id: "settings",
      text: "Settings",
      icon: Settings,
      about: "Kinds of requests, groups and working hours.",
    },
  ];

  const otherPages = [
    {
      id: "new-request",
      text: "New request",
      about: "The form for a request that came in by phone.",
    },
    { id: "help", text: "Help", about: "How the service desk works." },
    {
      id: "profile",
      text: "Profile",
      about: "Your name, your language and your working hours.",
    },
    {
      id: "sign-out",
      text: "Sign out",
      about: "You would be signed out here.",
    },
  ];

  const text = (filters: ReadonlyArray<DataTableFilter>) => {
    const params = filtersToSearchParams(facets, filters);
    params.sort();
    return String(params);
  };

  const viewOf = (filters: ReadonlyArray<DataTableFilter>) =>
    views.find((view) => text(view.filters) === text(filters));

  // The address names a saved filter, or spells out the filters of its own.
  const address = createAddress();
  const requestId = queryParam("request", {
    defaultValue: "",
    addHistory: true,
  });
  $: ownFilters = filtersFromSearchParams(facets, $address);
  $: pageId =
    ownFilters.length > 0
      ? viewOf(ownFilters)?.id
      : ($address.get("page") ?? "mine");
  $: saved = views.find(({ id }) => id === pageId);
  $: filters = ownFilters.length > 0 ? ownFilters : (saved?.filters ?? []);
  $: query = $address.get("q") ?? "";
  $: page = [...pages, ...otherPages].find(({ id }) => id === pageId);

  /** One step in the browser's history for each Apply. */
  function applyFilters(next: ReadonlyArray<DataTableFilter>) {
    const view = viewOf(next);
    const params = view
      ? new URLSearchParams({ page: view.id })
      : filtersToSearchParams(facets, next);
    if (query) params.set("q", query);
    address.go(`?${params}`);
  }

  /** The button that was pressed is gone, so the focus moves to the title. */
  async function leaveOut(next: ReadonlyArray<DataTableFilter>) {
    applyFilters(next);
    await tick();
    document.getElementById("page-title")?.focus();
  }

  /** In place: Back would otherwise undo it letter by letter. */
  function search(event: Event) {
    const { value } = event.currentTarget as HTMLInputElement;
    address.replace(address.with({ q: value }));
  }

  let rows = requests;
  let answers: Record<string, { id: number; text: string }[]> = {};
  let answer = "";
  let answerInvalid = false;
  let answerRef: HTMLTextAreaElement | null = null;
  let isSideNavOpen = false;
  let filtersOpen = false;
  let flyout = false;
  let width = 0;
  let draft: ReadonlyArray<DataTableFilter> = [];

  $: found = rows.filter(({ id, title, from }) =>
    `${title} ${id} ${from}`.toLowerCase().includes(query.trim().toLowerCase()),
  );
  $: shown = filterRecords(found, facets, filters);
  $: ways = relaxFilters(found, facets, filters);
  $: ({ counts, total } = facetCounts(found, facets, draft));
  $: count = (filters: ReadonlyArray<DataTableFilter>) =>
    filterRecords(rows, facets, filters).length;
  $: request = rows.find(({ id }) => id === $requestId);
  $: resetAnswer($requestId);
  // `$address`: a link opens the request in the list it was taken from.
  $: requestHref = (id: string) => `?${withRequest($address, id)}`;
  // Too narrow for both sides, so the details are the page.
  $: detailOnly = request !== undefined && width > 0 && width < 832;

  function withRequest(address: URLSearchParams, id: string) {
    const params = new URLSearchParams(address);
    params.set("request", id);
    return params;
  }

  function resetAnswer(_id: string) {
    answer = "";
    answerInvalid = false;
  }

  const requestsText = (count: number) =>
    count === 1 ? "1 request" : `${count} requests`;

  function setStatus({ id }: Request, status: Status) {
    rows = rows.map((row) => (row.id === id ? { ...row, status } : row));
  }

  async function send(request: Request, solve: boolean) {
    answerInvalid = answer.trim() === "";
    if (answerInvalid) {
      answerRef?.focus();
      return;
    }
    const sent = answers[request.id] ?? [];
    answers = {
      ...answers,
      [request.id]: [...sent, { id: sent.length, text: answer }],
    };
    answer = "";
    if (!solve) return;
    setStatus(request, "Solved");
    await tick();
    document.getElementById("reopen")?.focus();
  }

  async function reopen(request: Request) {
    setStatus(request, "Open");
    await tick();
    answerRef?.focus();
  }
</script>

<Header companyName="Ostmere" platformName="Desk" href="?" bind:isSideNavOpen>
  <svelte:fragment slot="skipToContent"><SkipToContent /></svelte:fragment>
  <HeaderUtilities>
    <HeaderGlobalAction
      iconDescription="Help"
      icon={Help}
      on:click={() => address.go("?page=help")}
    />
    <ProfileMenu>
      <UserAvatar slot="avatar" size="md" name={me} />
      <ProfileMenuHeader name={me} username="Service desk" text="">
        <UserAvatar slot="avatar" size="lg" name={me} />
      </ProfileMenuHeader>
      <ProfileMenuDivider />
      <ProfileMenuList>
        <ProfileMenuItem href="?page=profile">Profile</ProfileMenuItem>
        <ProfileMenuItem href="?page=sign-out">Sign out</ProfileMenuItem>
      </ProfileMenuList>
    </ProfileMenu>
    <HeaderAction iconDescription="Apps" icon={Switcher} tooltipAlignment="end">
      <HeaderPanelLinks>
        <HeaderPanelLink href="/framed/AppFrame/Console" text="Cloud" />
        <HeaderPanelLink href="?" text="Desk" isSelected />
        <HeaderPanelLink href="/framed/AppFrame/RoomBooking" text="Rooms" />
      </HeaderPanelLinks>
    </HeaderAction>
  </HeaderUtilities>
</Header>

<SideNav bind:isOpen={isSideNavOpen} ariaLabel="Requests">
  <SideNavItems>
    {#each views as { id, text, icon, filters } (id)}
      {#if id === "all"}
        <SideNavLink
          {icon}
          {text}
          href="?page={id}"
          isSelected={id === pageId}
        />
      {:else}
        <SideNavLink {icon} {text} href="?page={id}" isSelected={id === pageId}>
          <svelte:fragment slot="badge">
            {#if id === "no-owner"}
              {#if count(filters) > 0}
                <BadgeIndicator count={count(filters)} />
              {/if}
            {:else}
              <Text type="body-compact-01" color="secondary">
                {count(filters)}
              </Text>
            {/if}
          </svelte:fragment>
        </SideNavLink>
      {/if}
    {/each}
    {#each pages as { id, text, icon } (id)}
      <SideNavLink {icon} {text} href="?page={id}" isSelected={id === pageId} />
    {/each}
  </SideNavItems>
</SideNav>

<Content style="padding: 0">
  {#if page}
    <PageHeader grid="full-width" title={page.text}>
      <Row padding>
        <Column><Text tag="p">{page.about}</Text></Column>
      </Row>
    </PageHeader>
  {:else}
    {#if !detailOnly}
      <PageHeader grid="full-width" subtitle={requestsText(shown.length)}>
        <svelte:fragment slot="actions">
          <Button href="?page=new-request">New request</Button>
        </svelte:fragment>
        <span slot="titleChildren" id="page-title" tabindex="-1"
          >{saved?.text ?? "Requests"}</span
        >
      </PageHeader>
    {/if}
    <Grid fullWidth>
      <Row padding>
        <Column>
          <div class="page">
            <FilterFlyout bind:open={filtersOpen} bind:flyout breakpoint="max">
              <FilterPanel
                mode="batch"
                {facets}
                {filters}
                bind:draft
                {counts}
                resultCount={total}
                resultsText={requestsText}
                on:change={({ detail }) => applyFilters(detail)}
              />
            </FilterFlyout>
            <div class="list" bind:clientWidth={width}>
              <Stack gap={5}>
                {#if !detailOnly}
                  <div class="filters">
                    <Search
                      labelText="Search requests"
                      placeholder="Search requests"
                      value={query}
                      on:input={search}
                      on:clear={() => address.replace(address.with({ q: "" }))}
                    />
                    {#if flyout}
                      <Button
                        kind="ghost"
                        icon={Filter}
                        aria-expanded={filtersOpen}
                        on:click={() => (filtersOpen = true)}
                      >
                        Filters
                      </Button>
                    {/if}
                  </div>
                  <AppliedFilters
                    {facets}
                    {filters}
                    on:change={({ detail }) => applyFilters(detail)}
                  />
                {/if}
                <ListDetail
                  ids={shown.map(({ id }) => id)}
                  bind:selectedId={$requestId}
                  listText={saved?.text ?? "Requests"}
                  detailText={request?.title}
                >
                  <svelte:fragment slot="list">
                    {#if shown.length > 0}
                      <ContainedList labelText="Requests" hideLabel>
                        {#each shown as row (row.id)}
                          <ListDetailItem
                            id={row.id}
                            href={requestHref(row.id)}
                          >
                            <div class="line">
                              <strong>{row.title}</strong>
                              <span>{row.date}</span>
                            </div>
                            <div class="line facts">
                              <span>{row.from}</span>
                              {#if row.priority === "High"}
                                <ShapeIndicator
                                  kind="high"
                                  label="High"
                                  textSize={14}
                                />
                              {/if}
                              <div class="status">
                                <IconIndicator
                                  kind={statusKinds[row.status]}
                                  label={row.status}
                                />
                              </div>
                            </div>
                          </ListDetailItem>
                        {/each}
                      </ContainedList>
                    {:else}
                      <EmptyState
                        kind="not-found"
                        size="sm"
                        align="start"
                        resultsText={requestsText}
                        suggestions={ways.map(({ removed, count }, id) => ({
                          id,
                          label: "Without",
                          value: removed
                            .flatMap(({ values }) => values)
                            .join(", "),
                          count,
                        }))}
                        on:select={({ detail }) =>
                          leaveOut(ways[Number(detail.id)].filters)}
                      />
                    {/if}
                  </svelte:fragment>
                  <svelte:fragment slot="detail">
                    {#if request}
                      <Stack gap={6}>
                        <div>
                          <Text tag={detailOnly ? "h1" : "h2"} type="heading-03"
                            >{request.title}</Text
                          >
                          <div class="line facts">
                            <span>{request.id}</span>
                            <IconIndicator
                              kind={statusKinds[request.status]}
                              label={request.status}
                            />
                          </div>
                        </div>
                        <DescriptionList columns={3}>
                          <DescriptionListItem term="Owner">
                            {request.owner}
                          </DescriptionListItem>
                          <DescriptionListItem term="Kind">
                            {request.kind}
                          </DescriptionListItem>
                          <DescriptionListItem term="Priority">
                            {request.priority}
                          </DescriptionListItem>
                        </DescriptionList>
                        <div>
                          <Text type="heading-compact-01">{request.from}</Text>
                          <Text tag="p" maxWidth="70ch">{request.text}</Text>
                        </div>
                        {#each answers[request.id] ?? [] as { id, text } (id)}
                          <div>
                            <Text type="heading-compact-01">{me}</Text>
                            <Text tag="p" maxWidth="70ch">{text}</Text>
                          </div>
                        {/each}
                        {#if request.status === "Solved"}
                          <InlineNotification
                            kind="success"
                            lowContrast
                            hideCloseButton
                            title="This request is solved."
                          >
                            <svelte:fragment slot="actions">
                              <NotificationActionButton
                                id="reopen"
                                on:click={() => reopen(request)}
                              >
                                Reopen
                              </NotificationActionButton>
                            </svelte:fragment>
                          </InlineNotification>
                        {:else}
                          <Form
                            on:submit={(event) => {
                              event.preventDefault();
                              send(request, false);
                            }}
                          >
                            <Stack gap={5}>
                              <TextArea
                                labelText="Answer"
                                rows={3}
                                bind:value={answer}
                                bind:ref={answerRef}
                                invalid={answerInvalid && answer.trim() === ""}
                                invalidText="Write an answer first"
                              />
                              <Box display="flex">
                                <Button type="submit">Send</Button>
                                <Button
                                  kind="ghost"
                                  on:click={() => send(request, true)}
                                >
                                  Send and solve
                                </Button>
                              </Box>
                            </Stack>
                          </Form>
                        {/if}
                      </Stack>
                    {/if}
                  </svelte:fragment>
                </ListDetail>
              </Stack>
            </div>
          </div>
        </Column>
      </Row>
    </Grid>
  {/if}
</Content>

<style>
  .page {
    display: flex;
    gap: 1rem;
  }

  .list {
    flex: 1;
    min-width: 0;
  }

  .filters {
    display: flex;
  }

  .line {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 0 1rem;
  }

  .line strong {
    flex: 1;
  }

  .facts {
    align-items: center;
    justify-content: flex-start;
  }

  .line span {
    color: var(--cds-text-secondary);
  }

  .status {
    margin-inline-start: auto;
  }
</style>
