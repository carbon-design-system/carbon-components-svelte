<script lang="ts">
  import { UserAvatar } from "carbon-components-svelte";

  const sizes = ["xs", "sm", "md", "lg", "xl"] as const;
  const statuses = ["online", "away", "busy", "offline"] as const;
</script>

<div data-testid="statuses">
  {#each sizes as size (size)}
    <div class="row">
      {#each statuses as status (status)}
        <UserAvatar
          data-testid="{size}-{status}"
          {size}
          name="Priya Shah"
          {status}
        />
      {/each}
    </div>
  {/each}
</div>

<div data-testid="names" class="row">
  <UserAvatar interactive name="Priya Shah" status="busy" />
  <UserAvatar href="#profile" name="Ann One" status="away" />
  <UserAvatar name="Ada Lovelace" tooltipText="Ada Lovelace" status="online" />
</div>

<style>
  .row {
    display: flex;
    gap: 1rem;
    align-items: center;
    margin-block-end: 1rem;
  }
</style>
