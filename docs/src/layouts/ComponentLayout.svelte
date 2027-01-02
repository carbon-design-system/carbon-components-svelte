<script lang="ts">
  import {
    Box,
    Breadcrumb,
    BreadcrumbItem,
    Column,
    Content,
    Dropdown,
    LazyMount,
    Link,
    Row,
    Stack,
    Tab,
    TabContent,
    Tabs,
    Text,
  } from "carbon-components-svelte";
  import type { CarbonTheme } from "carbon-components-svelte/src/Theme/Theme.svelte";
  import { themes as themeLabels } from "carbon-components-svelte/src/Theme/Theme.svelte";
  import OpenPanelFilledRight from "carbon-icons-svelte/lib/OpenPanelFilledRight.svelte";
  import OpenPanelRight from "carbon-icons-svelte/lib/OpenPanelRight.svelte";
  import { flushSync, onMount } from "svelte";
  import type COMPONENT_API from "../COMPONENT_API.json";
  import { CATEGORY_BY_COMPONENT } from "../component-categories";
  import {
    categoryFilterHref,
    sourceRepoUrlForFilePath,
  } from "../component-index";
  import { markdownBytesFor } from "../component-md-sizes";
  import ComponentApi from "../components/ComponentApi.svelte";
  import ComponentDocBarActions from "../components/ComponentDocBarActions.svelte";
  import ComponentDocLayout from "../components/ComponentDocLayout.svelte";
  import ComponentTocNav from "../components/ComponentTocNav.svelte";
  import DocPageLinks from "../components/DocPageLinks.svelte";
  import { queueIdleMount } from "../idle-mount";
  import { eagerContent, location, params, route } from "../router";
  import { componentTocOpen, DOC_THEMES, theme } from "../store";

  type DocComponent = (typeof COMPONENT_API.components)[number];

  const themeItems = DOC_THEMES.map((t) => ({ id: t, text: themeLabels[t] }));

  function isCarbonTheme(value: string | null): value is CarbonTheme {
    return value !== null && DOC_THEMES.includes(value as CarbonTheme);
  }

  export let component = $route?.name ?? "";
  export let description = "";
  export let headings: { id: string; text: string; depth: number }[] = [];
  /** The headings of the `use` slot. */
  export let useHeadings: { id: string; text: string; depth: number }[] = [];

  export let api: (DocComponent | null)[] = [];

  $: api_components = api.filter((c): c is DocComponent => c != null);
  $: multiple = api_components.length > 1;
  $: category = CATEGORY_BY_COMPONENT[component] ?? "";
  $: categoryHref = category
    ? categoryFilterHref([category])
    : "/component-index";

  /**
   * The API section is a long page's largest part, 3,371 of DataTable's
   * 12,238 elements, and held up the first render. Mount it lazily.
   */
  let apiSection: HTMLElement;
  let apiMounted = false;
  let apiIdle = false;
  let selectedApi = 0;
  let unqueueApi = () => {};
  $: if (apiMounted) unqueueApi();
  $: selectedApiComponent = api_components[selectedApi] ?? api_components[0];
  /** Room for the API section until it mounts, from its tables' rows. */
  $: apiEstimatedHeight =
    600 +
    (selectedApiComponent?.props.length ?? 0) * 180 +
    (selectedApiComponent?.slots.length ?? 0) * 120;

  onMount(() => {
    if (apiSection && !apiMounted) {
      unqueueApi = queueIdleMount(apiSection, () => {
        apiIdle = true;
        flushSync();
      });
    }
    const searchParams = new URLSearchParams(window.location.search);
    const current_theme = searchParams.get("theme");

    if (isCarbonTheme(current_theme)) {
      theme.set(current_theme);
    }

    return () => {
      unqueueApi();
    };
  });

  $: sourceCode = sourceRepoUrlForFilePath(
    api_components[0]?.filePath ?? "",
    multiple,
  );
  $: markdownUrl = `/components/${component}.md`;
  $: markdownBytes = markdownBytesFor(component);

  const views = [
    { id: "use", text: "Use", query: "" },
    { id: "examples", text: "Examples", query: "?view=examples" },
    { id: "api", text: "API", query: "?view=api" },
  ];

  /** An address with a heading opens the view that has it. */
  function viewOf(hash: string, view: string | undefined) {
    const id = decodeURIComponent(hash.slice(1));
    if (id.startsWith("component-api")) return "api";
    if (useHeadings.some((heading) => heading.id === id)) return "use";
    if (headings.some((heading) => heading.id === id)) return "examples";
    return view === "examples" || view === "api" ? view : "use";
  }

  /** `"all"` on a page that has no `use` slot. */
  $: view = $$slots.use ? viewOf($location.hash, $params.view) : "all";
  $: toc = {
    headings: view === "use" ? useHeadings : view === "api" ? [] : headings,
    labelText: view === "use" ? "Use" : "Examples",
    api: view === "all" || view === "api",
  };

  $: tocToggleIcon = $componentTocOpen ? OpenPanelFilledRight : OpenPanelRight;
  $: tocToggleDescription = $componentTocOpen ? "Hide sidebar" : "Show sidebar";
</script>

<svelte:head>
  <title>{component}</title>
  <link
    rel="canonical"
    href="https://svelte.carbondesignsystem.com/components/{component}"
  />
</svelte:head>

<Content data-component={component}>
  <ComponentDocLayout
    data-components
    data-toc-collapsed={!$componentTocOpen}
    aside={$componentTocOpen}
  >
    <Box
      display="flex"
      direction="column"
      gap={3}
      tag="section"
      class="hero band hero--component {view === 'all' ? '' : 'hero--views'}"
    >
      {#if category}
        <Breadcrumb noTrailingSlash size="sm">
          <BreadcrumbItem href="/component-index">Categories</BreadcrumbItem>
          <BreadcrumbItem href={categoryHref}>{category}</BreadcrumbItem>
          <BreadcrumbItem isCurrentPage>{component}</BreadcrumbItem>
        </Breadcrumb>
      {/if}
      {#if view === "all"}
        <Stack gap={7}>
          <Text tag="h1" type="fluid-heading-06" color="primary">
            {component}
          </Text>
          {#if description}
            <div class="hero__description">
              <Text type="heading-04" color="secondary" maxWidth="52ch">
                {description}
              </Text>
            </div>
          {/if}
        </Stack>
      {:else}
        <Stack gap={4}>
          <Text tag="h1" type="fluid-heading-05" color="primary">
            {component}
          </Text>
          {#if description}
            <Text type="body-02" color="secondary" maxWidth="72ch">
              {description}
            </Text>
          {/if}
        </Stack>
      {/if}
    </Box>

    {#if view !== "all"}
      <div class="views">
        <Tabs navigation aria-label={component} selectedId={view}>
          {#each views as { id, text, query } (id)}
            <Tab {id} label={text} href="/components/{component}{query}" />
          {/each}
        </Tabs>
      </div>
    {/if}

    <div class="bar bar--component">
      <Dropdown
        id="theme-dropdown"
        portalMenu
        class="theme-dropdown"
        type="inline"
        size="sm"
        labelText="Theme"
        items={themeItems}
        selectedId={$theme}
        on:select={({ detail }) => {
          theme.set(detail.selectedId);
        }}
      />
      <ComponentDocBarActions
        {component}
        {sourceCode}
        {markdownUrl}
        {markdownBytes}
        {tocToggleIcon}
        {tocToggleDescription}
        on:tocToggle={() => {
          componentTocOpen.update((open) => !open);
        }}
      />
    </div>
    <div class="toc mobile">
      <ComponentTocNav {...toc} />
    </div>
    {#if view === "use"}
      <slot name="use" />
    {:else if view !== "api"}
      <slot />
    {/if}
    {#if view !== "api"}
      <DocPageLinks name={component} component />
    {/if}
    {#if api_components.length > 0 && view === "all"}
      <div class="component-api-header">
        <Stack gap={4}>
          <Text tag="h2" id="component-api" type="heading-05" color="primary">
            Component API
            <a
              class="heading-anchor"
              href="#component-api"
              aria-label="Copy link to this heading">#</a
            >
          </Text>
          <Text type="body-02" color="secondary">
            API documentation is
            <Link
              inline
              size="lg"
              href="https://github.com/carbon-design-system/sveld"
              target="_blank"
            >
              auto-generated by sveld.
            </Link>
          </Text>
        </Stack>
      </div>
    {/if}

    <svelte:fragment slot="rows">
      {#if api_components.length > 0 && (view === "all" || view === "api")}
        <Row>
          <Column class="prose" noGutter={multiple}>
            <div
              bind:this={apiSection}
              id={view === "api" ? "component-api" : undefined}
              class="component-api"
            >
              <LazyMount
                rootMargin="1200px"
                estimatedHeight={apiEstimatedHeight}
                eager={$eagerContent || apiIdle}
                bind:mounted={apiMounted}
              >
                {#if multiple}
                  <Tabs class="override-tabs" bind:selected={selectedApi}>
                    {#each api_components as component (component.moduleName)}
                      <Tab label={component.moduleName} />
                    {/each}
                    <div slot="content" class="tab-content-spacing">
                      {#each api_components as component, i (component.moduleName)}
                        <TabContent>
                          {#if i === selectedApi}<ComponentApi
                              {component}
                            />{/if}
                        </TabContent>
                      {/each}
                    </div>
                  </Tabs>
                {:else}
                  <ComponentApi component={api_components[0]} />
                {/if}
              </LazyMount>
            </div>
          </Column>
        </Row>
      {/if}
    </svelte:fragment>

    <svelte:fragment slot="aside">
      <div class="toc">
        <ComponentTocNav {...toc} />
      </div>
    </svelte:fragment>
  </ComponentDocLayout>
</Content>

<style>
  /* A top margin collapses with the last example's, so the break is the
     same size on every page. */
  .component-api-header {
    margin-top: var(--cds-spacing-12);
    margin-bottom: var(--cds-spacing-06);
  }

  .component-api-header :global(h2) {
    scroll-margin-top: calc(3rem + var(--cds-spacing-07));
  }

  .tab-content-spacing {
    padding-top: var(--cds-spacing-06);
  }

  .hero__description {
    margin-top: var(--cds-spacing-06);
    margin-bottom: var(--cds-spacing-04);
  }

  .hero__description :global(p) {
    margin: 0;
  }

  .bar {
    display: flex;
    justify-content: space-between;
    width: 100%;
  }

  :global([data-floating-portal]:has(#menu-theme-dropdown)) {
    z-index: 10001 !important;
  }

  :global(#menu-theme-dropdown) {
    min-width: 8rem;
    max-height: none !important;
  }

  .bar--component {
    margin-top: calc(-1 * var(--cds-spacing-06));
    margin-bottom: var(--cds-spacing-06);
  }

  .views {
    margin-bottom: var(--cds-spacing-09);
  }

  .toc.mobile {
    display: none;
  }

  @media (max-width: 65.98rem) {
    .toc.mobile {
      display: block;
      margin-bottom: var(--cds-spacing-09);
    }
  }
</style>
