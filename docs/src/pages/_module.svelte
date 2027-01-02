<script lang="ts">
  import {
    Header,
    HeaderAction,
    HeaderActionLink,
    HeaderNav,
    HeaderNavItem,
    HeaderPanelDivider,
    HeaderPanelLink,
    HeaderPanelLinks,
    HeaderUtilities,
    ScrollGradient,
    SideNav,
    SideNavDivider,
    SideNavItems,
    SideNavLink,
    SkipToContent,
    Text,
    Theme,
  } from "carbon-components-svelte";
  import Launch from "carbon-icons-svelte/lib/Launch.svelte";
  import LogoGithub from "carbon-icons-svelte/lib/LogoGithub.svelte";
  import { onMount } from "svelte";
  import { DEV, VERSION } from "virtual:site";
  import {
    assertCategoriesCover,
    COMPONENT_CATEGORIES,
  } from "../component-categories";
  import DocsSearch from "../components/DocsSearch.svelte";
  import IbmFooter from "../components/IbmFooter.svelte";
  import { loadIbmScripts } from "../ibm-scripts";
  import { beforeNavigate, componentPages, isActive } from "../router";
  import { theme } from "../store";

  let active = false;
  let isOpen = false;
  let isSideNavOpen = true;
  let innerWidth = 2048;

  $: isMobile = innerWidth < 1056;

  if (DEV) assertCategoriesCover(componentPages.map((child) => child.name));

  const nodeByName = new Map(
    componentPages.map((child) => [child.name, child]),
  );
  $: groupedNav = (() => {
    const groups = COMPONENT_CATEGORIES.map((category) => ({
      label: category.label,
      children: category.components
        .map((name) => nodeByName.get(name))
        .filter((child) => child != null),
    })).filter((group) => group.children.length > 0);

    const categorized = new Set(
      COMPONENT_CATEGORIES.flatMap((category) => category.components),
    );
    const uncategorized = componentPages.filter(
      (child) => !categorized.has(child.name),
    );
    if (uncategorized.length) {
      groups.push({ label: "Other", children: uncategorized });
    }
    return groups;
  })();

  // IBM's footer and analytics, in production only.
  onMount(() => (DEV ? undefined : loadIbmScripts()));

  onMount(() =>
    beforeNavigate(() => {
      if (isMobile) isSideNavOpen = false;
    }),
  );

  const guides = [
    { name: "App frame", path: "/app-frame" },
    { name: "Fonts", path: "/fonts" },
    { name: "Icons", path: "/icons" },
    { name: "Internationalization", path: "/internationalization" },
    { name: "Right-to-left", path: "/right-to-left" },
    { name: "Server-side rendering", path: "/server-rendering" },
    { name: "Sticky bars", path: "/sticky" },
    { name: "Performance", path: "/performance" },
    { name: "Dev tools", path: "/dev-tools" },
  ];
</script>

<svelte:window bind:innerWidth />

<Theme persist bind:theme={$theme}>
  <Header
    aria-label="Navigation"
    href="/"
    expandedByDefault={true}
    bind:isSideNavOpen
  >
    <svelte:fragment slot="skipToContent"><SkipToContent /></svelte:fragment>

    <span slot="platform" class="platform-name" class:hidden={active}>
      Carbon<span class="platform-name-full">&nbsp;Components</span>&nbsp;Svelte
      &nbsp;<code class="code-01 platform-name-version">v{VERSION}</code>
    </span>
    <HeaderNav aria-label="Carbon Svelte sections">
      <HeaderNavItem href="/" text="Components" isSelected />
      <HeaderNavItem
        href="https://github.com/carbon-design-system/carbon-icons-svelte"
        target="_blank"
        text="Icons"
        icon={Launch}
      />
      <HeaderNavItem
        href="https://github.com/carbon-design-system/carbon-pictograms-svelte"
        target="_blank"
        text="Pictograms"
        icon={Launch}
      />
    </HeaderNav>
    <HeaderUtilities>
      <DocsSearch bind:active />
      <HeaderActionLink
        icon={LogoGithub}
        href="https://github.com/carbon-design-system/carbon-components-svelte"
        target="_blank"
        aria-label="Carbon Components Svelte on GitHub"
      />
      <HeaderAction transition={false} bind:isOpen>
        <HeaderPanelLinks>
          <HeaderPanelDivider>GitHub repositories</HeaderPanelDivider>
          <HeaderPanelLink
            href="https://github.com/carbon-design-system/carbon-icons-svelte"
          >
            Carbon Icons Svelte
          </HeaderPanelLink>
          <HeaderPanelLink
            href="https://github.com/carbon-design-system/carbon-pictograms-svelte"
          >
            Carbon Pictograms Svelte
          </HeaderPanelLink>
          <HeaderPanelLink
            href="https://github.com/carbon-design-system/carbon-charts/tree/main/packages/svelte"
          >
            Carbon Charts Svelte
          </HeaderPanelLink>
          <HeaderPanelLink
            href="https://github.com/carbon-design-system/carbon-preprocess-svelte"
          >
            Carbon Preprocess Svelte
          </HeaderPanelLink>
          <HeaderPanelDivider>Resources</HeaderPanelDivider>
          <HeaderPanelLink href="https://www.carbondesignsystem.com/">
            Carbon Design System
          </HeaderPanelLink>
          <HeaderPanelLink href="https://www.ibm.com/design/language/">
            IBM Design Language
          </HeaderPanelLink>
        </HeaderPanelLinks>
      </HeaderAction>
    </HeaderUtilities>
  </Header>

  <SideNav
    class="docs-sidenav"
    bind:isOpen={isSideNavOpen}
    activeItemScrollBlock="center"
    border
  >
    <ScrollGradient color="background" hideStartGradient style="height: 100%">
      <SideNavItems>
        <SideNavLink
          text="Introduction"
          href="/"
          isSelected={$isActive("/", { recursive: false })}
        />
        <SideNavLink
          text="Quick start"
          href="/quick-start"
          isSelected={$isActive("/quick-start")}
        />
        <SideNavLink
          text="Component index"
          href="/component-index"
          isSelected={$isActive("/component-index")}
        />
        <SideNavLink
          text="Tokens"
          href="/tokens"
          isSelected={$isActive("/tokens")}
        />
        <SideNavLink
          text="Theme builder"
          href="/theme-builder"
          isSelected={$isActive("/theme-builder")}
        />
        <SideNavLink
          text="Motion"
          href="/motion"
          isSelected={$isActive("/motion")}
        />
        <SideNavDivider />
        <Text
          tag="li"
          type="label-01"
          color="secondary"
          class="sidenav-subheading sidenav-subheading-first"
        >
          Guides
        </Text>
        {#each guides as guide (guide.path)}
          <SideNavLink
            text={guide.name}
            href={guide.path}
            isSelected={$isActive(guide.path)}
          />
        {/each}
        {#each groupedNav as group (group.label)}
          <Text
            tag="li"
            type="label-01"
            color="secondary"
            class="sidenav-subheading"
          >
            {group.label}
          </Text>
          {#each group.children as child (child.path)}
            <SideNavLink
              text={child.name}
              href={child.path}
              isSelected={$isActive(child.path)}
            />
          {/each}
        {/each}
        <li class="sidenav-bottom-spacer" aria-hidden="true"></li>
      </SideNavItems>
    </ScrollGradient>
  </SideNav>
  <slot />
</Theme>

<IbmFooter />

<style>
  /** Hide logo to make space for search bar on narrower screens. */
  @media (max-width: 65.98rem) {
    .platform-name.hidden {
      display: none;
    }
  }

  .platform-name {
    display: flex;
    align-items: baseline;
    white-space: nowrap;
  }

  .platform-name-version {
    color: var(--cds-text-secondary);
    font-family: var(--cds-code-01-font-family);
  }

  @media (max-width: 65.98rem) {
    .platform-name-version {
      display: none;
    }

    .platform-name-full {
      display: none;
    }
  }

  :global(.docs-sidenav > .bx--scroll-gradient) {
    flex: 1 1 0%;
    min-height: 0;
  }

  :global(.bx--side-nav__items .bx--side-nav__divider) {
    margin: var(--cds-spacing-05) var(--cds-spacing-05) 0;
  }

  :global(.sidenav-subheading) {
    padding: 1.25rem var(--cds-spacing-05) var(--cds-spacing-02);
  }

  :global(.sidenav-subheading-first) {
    padding-top: var(--cds-spacing-04);
  }

  :global(.sidenav-bottom-spacer) {
    height: 2rem;
  }
</style>
