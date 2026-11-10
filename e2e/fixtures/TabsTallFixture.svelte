<script>
  import { Tab, Tabs, TabsVertical } from "carbon-components-svelte";
</script>

<!-- Sized container tabs where one tab has a secondary label. -->
{#each ["sm", "xl"] as size}
  <div data-testid="tabs-{size}" style="margin: 1rem;">
    <Tabs type="container" {size}>
      <Tab label="Overview" />
      <Tab label="Alerts" secondaryLabel="12" />
      <Tab label="Settings" />
    </Tabs>
  </div>
{/each}
<div data-testid="vertical" style="margin: 1rem; height: 16rem;">
  <TabsVertical>
    <Tab label="Overview" />
    <Tab label="Alerts" secondaryLabel="12" />
  </TabsVertical>
</div>
