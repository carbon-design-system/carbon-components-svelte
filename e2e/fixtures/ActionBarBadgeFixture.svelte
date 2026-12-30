<script lang="ts">
  import {
    ActionBar,
    ActionBarButton,
    ActionBarGroup,
    BadgeIndicator,
  } from "carbon-components-svelte";
  import Branch from "carbon-icons-svelte/lib/Branch.svelte";
  import Filter from "carbon-icons-svelte/lib/Filter.svelte";
  import Folder from "carbon-icons-svelte/lib/Folder.svelte";
  import Notification from "carbon-icons-svelte/lib/Notification.svelte";
  import Warning from "carbon-icons-svelte/lib/WarningAlt.svelte";

  const sizes = ["xs", "sm", "md", "lg"] as const;
</script>

<div class="page">
  <ActionBar labelText="Tools" orientation="vertical" size="lg">
    <ActionBarButton labelText="Files" icon={Folder} />
    <ActionBarButton labelText="Changes, 120 files" icon={Branch} pressed>
      <BadgeIndicator slot="badge" kind="info" count="99+" />
    </ActionBarButton>
    <ActionBarButton labelText="Problems, 4" icon={Filter}>
      <BadgeIndicator slot="badge" count={4} />
    </ActionBarButton>
    <ActionBarButton labelText="Notifications, new" icon={Notification}>
      <BadgeIndicator slot="badge" kind="info" />
    </ActionBarButton>
  </ActionBar>
  <div class="bars">
    {#each sizes as size (size)}
      <div data-testid={size}>
        <ActionBar labelText="Size {size}" {size}>
          <ActionBarGroup labelText="Show">
            <ActionBarButton labelText="Filter, 2 set" icon={Filter}>
              <BadgeIndicator slot="badge" kind="info" count={2} />
            </ActionBarButton>
            <ActionBarButton labelText="Notifications, new" icon={Notification}>
              <BadgeIndicator slot="badge" />
            </ActionBarButton>
          </ActionBarGroup>
          <ActionBarButton labelText="Warnings, 14" icon={Warning}>
            <BadgeIndicator slot="badge" count={14} />
          </ActionBarButton>
          <ActionBarButton labelText="Branches" icon={Branch} />
        </ActionBar>
      </div>
    {/each}
  </div>
</div>

<style>
  .page {
    display: flex;
    gap: 32px;
  }

  .bars {
    display: grid;
    align-content: start;
    gap: 16px;
    inline-size: 200px;
  }
</style>
