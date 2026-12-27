<script lang="ts">
  import Content from "carbon-components-svelte/UIShell/Content.svelte";
  import Header from "carbon-components-svelte/UIShell/Header.svelte";
  import HeaderGlobalAction from "carbon-components-svelte/UIShell/HeaderGlobalAction.svelte";
  import HeaderUtilities from "carbon-components-svelte/UIShell/HeaderUtilities.svelte";
  import SideNav from "carbon-components-svelte/UIShell/SideNav.svelte";
  import SideNavItems from "carbon-components-svelte/UIShell/SideNavItems.svelte";
  import SideNavLink from "carbon-components-svelte/UIShell/SideNavLink.svelte";
  import SkipToContent from "carbon-components-svelte/UIShell/SkipToContent.svelte";

  export let focusMode = false;
  export let rail = false;
  export let cancel = false;
  export let menuOpen = false;
  export let onChange: (detail: {
    focusMode: false;
    trigger: "escape-key" | "close-button";
  }) => void = () => {};
</script>

<Header
  platformName="Cloud"
  bind:focusMode
  on:focus-mode:change={(event) => {
    onChange(event.detail);
    if (cancel) event.preventDefault();
  }}
>
  <svelte:fragment slot="skipToContent">
    <SkipToContent />
  </svelte:fragment>
  <HeaderUtilities>
    <button type="button" aria-expanded={menuOpen}>Account</button>
    <HeaderGlobalAction
      iconDescription="Focus mode"
      aria-pressed={focusMode}
      on:click={() => (focusMode = !focusMode)}
    />
  </HeaderUtilities>
</Header>
<SideNav isOpen {rail} ariaLabel="Side navigation">
  <SideNavItems>
    <SideNavLink href="/" text="Overview" />
  </SideNavItems>
</SideNav>
<Content>
  <p data-testid="paragraph">Billing</p>
  <button type="button">Export</button>
  <input aria-label="Region" />
  <div contenteditable="true" data-testid="editor">Draft</div>
</Content>
<span data-testid="bound">{focusMode}</span>
