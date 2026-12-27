<script lang="ts">
  import UserAvatar from "carbon-components-svelte/UserAvatar/UserAvatar.svelte";
  import UserAvatarGroup from "carbon-components-svelte/UserAvatarGroup/UserAvatarGroup.svelte";
  import type { ComponentProps } from "svelte";

  export let names: string[] = [];
  export let max = 0;
  export let gap: ComponentProps<UserAvatarGroup>["gap"] = undefined;
  export let stackOrder: "first" | "last" = "last";
  export let style: string | undefined = undefined;
</script>

<UserAvatarGroup {max} {gap} {stackOrder} {style}>
  {#each names as name}
    <UserAvatar {name} initials={name} />
  {/each}
</UserAvatarGroup>
