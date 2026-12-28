<script lang="ts">
  import AgentAvatar from "carbon-components-svelte/AgentAvatar/AgentAvatar.svelte";
  import UserAvatar from "carbon-components-svelte/UserAvatar/UserAvatar.svelte";
  import UserAvatarGroup from "carbon-components-svelte/UserAvatarGroup/UserAvatarGroup.svelte";
</script>

<UserAvatarGroup max={2}>
  <UserAvatar name="Noor Haddad" />
  <AgentAvatar name="Tax" />
  <AgentAvatar name="Bank" status="active" />
  <AgentAvatar name="Hours" />
</UserAvatarGroup>
