<script lang="ts">
  import {
    Header,
    HeaderUtilities,
    ProfileMenu,
    ProfileMenuHeader,
    UserAvatar,
  } from "carbon-components-svelte";
  import UserAvatarFilledAlt from "carbon-icons-svelte/lib/UserAvatarFilledAlt.svelte";

  const photo =
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='64'%3E%3Crect width='64' height='64' fill='%23005d5d'/%3E%3C/svg%3E";
</script>

<Header companyName="Northwind" platformName="Billing">
  <HeaderUtilities>
    <ProfileMenu iconDescription="Ana Costa" data-testid="sm">
      <UserAvatar slot="avatar" name="Ana Costa" size="sm" status="online" />
    </ProfileMenu>
    <ProfileMenu iconDescription="Ben Ito" data-testid="md">
      <UserAvatar slot="avatar" name="Ben Ito" size="md" status="busy" />
    </ProfileMenu>
    <ProfileMenu iconDescription="Priya Shah" data-testid="lg">
      <UserAvatar slot="avatar" name="Priya Shah" size="lg" status="away" />
    </ProfileMenu>
    <ProfileMenu iconDescription="Sam Carter" data-testid="photo">
      <img slot="avatar" src={photo} alt="" />
    </ProfileMenu>
    <ProfileMenu iconDescription="Account" data-testid="icon">
      <UserAvatarFilledAlt slot="avatar" size={20} />
    </ProfileMenu>
  </HeaderUtilities>
</Header>

<div style="margin-top: 4rem">
  <ProfileMenuHeader data-testid="card" name="Ana Costa" username="acosta">
    <UserAvatar slot="avatar" name="Ana Costa" size="lg" status="online" />
  </ProfileMenuHeader>
  <ProfileMenuHeader
    data-testid="card-photo"
    name="Sam Carter"
    username="scarter"
  >
    <img slot="avatar" src={photo} alt="" />
  </ProfileMenuHeader>
</div>
