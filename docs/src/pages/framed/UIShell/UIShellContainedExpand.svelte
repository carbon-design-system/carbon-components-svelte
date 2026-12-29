<script>
  import {
    Content,
    Header,
    HeaderGlobalAction,
    HeaderUtilities,
    UIShellContainer,
  } from "carbon-components-svelte";
  import Maximize from "carbon-icons-svelte/lib/Maximize.svelte";
  import Minimize from "carbon-icons-svelte/lib/Minimize.svelte";

  let expanded = false;
</script>

<h2>Page</h2>
<UIShellContainer
  bind:expanded
  height="16rem"
  role="region"
  aria-label="Example app"
>
  <Header companyName="Acme" platformName="Cloud">
    <HeaderUtilities>
      <HeaderGlobalAction
        iconDescription={expanded ? "Return to page" : "Expand"}
        tooltipAlignment="end"
        icon={expanded ? Minimize : Maximize}
        on:click={() => (expanded = !expanded)}
      />
    </HeaderUtilities>
  </Header>
  <Content>
    <h3>{expanded ? "Expanded" : "In the page"}</h3>
  </Content>
</UIShellContainer>
