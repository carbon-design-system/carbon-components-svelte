<script lang="ts">
  import {
    Breadcrumb,
    BreadcrumbItem,
    Column,
    Content,
    Dropdown,
    EmptyState,
    Header,
    HeaderAction,
    HeaderPanelLink,
    HeaderPanelLinks,
    HeaderUtilities,
    highlightSegments,
    Link,
    matchWords,
    PageHeader,
    Pagination,
    Row,
    Search,
    SkeletonText,
    SkipToContent,
    Stack,
    Tab,
    Tabs,
    Text,
  } from "carbon-components-svelte";
  import Switcher from "carbon-icons-svelte/lib/Switcher.svelte";
  import { tick } from "svelte";
  import { createAddress } from "../../../app-frame-address";
  import {
    findEverything,
    type Result,
    resultKinds,
  } from "../../../app-frame-samples";

  const sizes = [25, 50, 100];
  const sorts = [
    { id: "", text: "Best match" },
    { id: "changed", text: "Last changed" },
    { id: "name", text: "Name" },
  ];
  const tabs = [{ id: "", text: "All" }, ...resultKinds];
  const inWords = (count: number) => count.toLocaleString("en");

  // Everything that a link to these results has to bring back.
  const address = createAddress();
  $: query = $address.get("q") ?? "billing";
  $: kind = $address.get("kind") ?? "";
  $: sort = $address.get("sort") ?? "";
  $: page = Number($address.get("page") ?? 1);
  $: pageSize = Number($address.get("size") ?? sizes[0]);
  $: openId = $address.get("open") ?? "";

  let typed = "";
  $: typed = query;

  let results: Result[] | undefined;
  $: find(query);
  async function find(text: string) {
    results = undefined;
    const found = await findEverything(text);
    // An answer that comes late is for an older query.
    if (text === query) results = found;
  }

  $: found = results ?? [];
  $: ofKind = (id: string) =>
    id ? found.filter((result) => result.kind === id) : found;
  $: inKind = sortResults(ofKind(kind), sort);
  $: start = (page - 1) * pageSize;
  $: shown = inKind.slice(start, start + pageSize);
  $: opened = found.find(({ id }) => id === openId);
  // `$address`: the links keep what they don't change.
  $: kindHref = (id: string) =>
    $address && address.with({ kind: id, page: "" });
  $: resultHref = (id: string) => $address && address.with({ open: id });
  $: marked = (text: string) => {
    const item = { text };
    const { indices } = matchWords([item], query);
    return highlightSegments(text, indices?.(item) ?? []);
  };

  function sortResults(results: Result[], by: string) {
    if (by === "changed") return [...results].sort((a, b) => a.age - b.age);
    if (by === "name") {
      return [...results].sort((a, b) => a.text.localeCompare(b.text, "en"));
    }
    return results;
  }

  function changed(age: number) {
    if (age === 0) return "Changed today";
    return age === 1 ? "Changed yesterday" : `Changed ${age} days ago`;
  }

  function search() {
    if (typed.trim() === "") return;
    address.go(address.with({ q: typed.trim(), kind: "", page: "" }));
  }

  async function turnPage(detail: { page?: number; pageSize?: number }) {
    const { page = 1, pageSize: size = pageSize } = detail;
    // Only what differs from the start.
    address.go(
      address.with({
        page: page === 1 ? "" : String(page),
        size: size === sizes[0] ? "" : String(size),
      }),
    );
    await tick();
    document.getElementById("page-title")?.focus();
  }

  // A result takes the place of the list, so the focus moves to its title,
  // and from there back to its link.
  let shownId: string | undefined;
  $: moveFocus(openId);
  async function moveFocus(id: string) {
    const lastId = shownId;
    shownId = id;
    if (lastId === undefined || lastId === id) return;
    await tick();
    document.getElementById(id ? "page-title" : lastId)?.focus();
    if (id) window.scrollTo(0, 0);
  }
</script>

<Header
  companyName="Ostmere"
  platformName="Cloud"
  href="/framed/AppFrame/Console"
>
  <svelte:fragment slot="skipToContent"><SkipToContent /></svelte:fragment>
  <HeaderUtilities>
    <HeaderAction iconDescription="Apps" icon={Switcher} tooltipAlignment="end">
      <HeaderPanelLinks>
        <HeaderPanelLink
          href="/framed/AppFrame/Console"
          text="Cloud"
          isSelected
        />
        <HeaderPanelLink href="/framed/AppFrame/ServiceDesk" text="Desk" />
        <HeaderPanelLink href="/framed/AppFrame/RoomBooking" text="Rooms" />
      </HeaderPanelLinks>
    </HeaderAction>
  </HeaderUtilities>
</Header>

<Content style="padding: 0">
  {#if opened}
    <PageHeader grid="full-width">
      <Breadcrumb slot="breadcrumb" noTrailingSlash>
        <BreadcrumbItem href={resultHref("")}>Search results</BreadcrumbItem>
      </Breadcrumb>
      <span slot="titleChildren" id="page-title" tabindex="-1"
        >{opened.text}</span
      >
      <Row padding>
        <Column>
          <Text tag="p">Its page would be here, in {opened.path}.</Text>
        </Column>
      </Row>
    </PageHeader>
  {:else}
    <PageHeader grid="full-width">
      <span slot="titleChildren" id="page-title" tabindex="-1"
        >Search results</span
      >
      <Row padding>
        <Column lg={12}>
          <Stack gap={5}>
            <div role="search">
              <Search
                labelText="Search in Finance Europe"
                placeholder="Search"
                bind:value={typed}
                on:search={search}
              />
            </div>

            {#if results && results.length === 0}
              <div role="status">
                <EmptyState
                  align="start"
                  titleText={`Nothing found for "${query}"`}
                  subtitleText="Check the spelling, or type the start of a name or a number. You see only what your role in Finance Europe can see."
                />
              </div>
            {:else}
              <Tabs
                navigation
                aria-label="Kinds of results"
                secondaryLabelPosition="end"
                selected={tabs.findIndex(({ id }) => id === kind)}
              >
                {#each tabs as { id, text } (id)}
                  <Tab
                    label={text}
                    secondaryLabel={results && inWords(ofKind(id).length)}
                    href={kindHref(id)}
                  />
                {/each}
              </Tabs>

              <div class="bar">
                <Text tag="p" color="secondary" role="status">
                  {#if !results}
                    Searching
                  {:else if shown.length > 0}
                    {inWords(start + 1)} to {inWords(start + shown.length)} of {inWords(
                      inKind.length,
                    )}
                  {:else}
                    None of this kind
                  {/if}
                </Text>
                <Dropdown
                  type="inline"
                  labelText="Sort by"
                  hideLabel
                  items={sorts}
                  selectedId={sort}
                  on:select={({ detail }) =>
                    address.go(
                      address.with({ sort: detail.selectedId, page: "" }),
                    )}
                />
              </div>

              {#if results}
                <ol start={start + 1}>
                  {#each shown as { id, kind, text, description, path, age } (id)}
                    <li>
                      <svelte:component
                        this={resultKinds.find((each) => each.id === kind)
                          ?.icon}
                      />
                      <div>
                        <Text tag="h2" type="body-compact-02">
                          <Link {id} href={resultHref(id)} size="lg">
                            <span>
                              {#each marked(text) as part}{#if part.match}<strong
                                    >{part.text}</strong
                                  >{:else}{part.text}{/if}{/each}
                            </span>
                          </Link>
                        </Text>
                        <Text tag="p" type="body-01">
                          {#each marked(description) as part}{#if part.match}<strong
                                >{part.text}</strong
                              >{:else}{part.text}{/if}{/each}
                        </Text>
                        <Text tag="p" type="label-01" color="secondary">
                          {path} · {changed(age)}
                        </Text>
                      </div>
                    </li>
                  {/each}
                </ol>
                {#if inKind.length > sizes[0]}
                  <Pagination
                    totalItems={inKind.length}
                    {page}
                    {pageSize}
                    pageSizes={sizes}
                    on:change={({ detail }) => turnPage(detail)}
                  />
                {/if}
              {:else}
                <SkeletonText paragraph lines={12} />
              {/if}
            {/if}
          </Stack>
        </Column>
      </Row>
    </PageHeader>
  {/if}
</Content>

<style>
  .bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
  }

  li {
    display: flex;
    gap: 1rem;
    padding-block: 1rem;
    border-block-start: 1px solid var(--cds-border-subtle);
  }

  li > :global(svg) {
    flex-shrink: 0;
    margin-block-start: 0.25rem;
    fill: var(--cds-icon-secondary);
  }

  strong {
    font-weight: 600;
  }
</style>
