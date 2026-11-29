<script lang="ts">
  import Content from "carbon-components-svelte/UIShell/Content.svelte";
  import Header from "carbon-components-svelte/UIShell/Header.svelte";
  import HeaderGlobalAction from "carbon-components-svelte/UIShell/HeaderGlobalAction.svelte";
  import HeaderUtilities from "carbon-components-svelte/UIShell/HeaderUtilities.svelte";
  import SideNav from "carbon-components-svelte/UIShell/SideNav.svelte";
  import SideNavItems from "carbon-components-svelte/UIShell/SideNavItems.svelte";
  import SideNavLink from "carbon-components-svelte/UIShell/SideNavLink.svelte";
  import SkipToContent from "carbon-components-svelte/UIShell/SkipToContent.svelte";

  export let immersive = false;
  export let immersiveCloseOn: ReadonlyArray<"escape"> | undefined = undefined;
  export let rail = false;
  export let cancel = false;
  export let onChange: (detail: {
    immersive: boolean;
    trigger: "escape-key" | "handle";
  }) => void = () => {};
</script>

<Header
  platformName="Cloud"
  bind:immersive
  {...immersiveCloseOn ? { immersiveCloseOn } : {}}
  on:immersive:change={(event) => {
    onChange(event.detail);
    if (cancel) event.preventDefault();
  }}
>
  <svelte:fragment slot="skipToContent">
    <SkipToContent />
  </svelte:fragment>
  <HeaderUtilities>
    <HeaderGlobalAction
      iconDescription="Focus mode"
      aria-pressed={immersive}
      on:click={() => (immersive = !immersive)}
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
<span data-testid="bound">{immersive}</span>
