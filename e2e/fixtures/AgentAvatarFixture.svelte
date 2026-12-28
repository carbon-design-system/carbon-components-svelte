<script lang="ts">
  import {
    AgentAvatar,
    UserAvatar,
    UserAvatarGroup,
  } from "carbon-components-svelte";

  const sizes = ["xs", "sm", "md", "lg", "xl"] as const;
  const statuses = ["active", "idle", "asking", "error", "paused"] as const;
</script>

{#each sizes as size (size)}
  <div data-testid={size} class="row">
    <UserAvatar name="Noor Haddad" backgroundColor="purple" {size} />
    {#each statuses as status (status)}
      <AgentAvatar
        name="Tax"
        creature={4}
        owner="Noor Haddad"
        backgroundColor="purple"
        {status}
        {size}
      />
    {/each}
    <AgentAvatar name="Bank" creature={1} backgroundColor="cyan" {size} />
    <AgentAvatar
      name="Hours"
      creature={0}
      backgroundColor="blue"
      shade="strong"
      {size}
    />
  </div>
{/each}

<div data-testid="auto" class="row">
  <UserAvatar name="Ada Lindqvist" backgroundColor="auto" />
  <AgentAvatar name="Check" owner="Ada Lindqvist" backgroundColor="auto" />
</div>

<div data-testid="group" class="row">
  <UserAvatarGroup size="lg" max={4}>
    <UserAvatar name="Noor Haddad" backgroundColor="purple" />
    <AgentAvatar
      name="Tax"
      creature={4}
      backgroundColor="purple"
      status="asking"
    />
    <AgentAvatar name="Bank" creature={1} backgroundColor="cyan" />
    <UserAvatar name="Ada Lindqvist" backgroundColor="blue" />
    <AgentAvatar name="Hours" creature={0} backgroundColor="blue" />
  </UserAvatarGroup>
</div>

<style>
  .row {
    display: flex;
    gap: 1rem;
    align-items: center;
    padding: 1rem;
  }
</style>
