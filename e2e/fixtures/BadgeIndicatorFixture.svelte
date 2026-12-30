<script lang="ts">
  import { BadgeIndicator, Button } from "carbon-components-svelte";
  import Notification from "carbon-icons-svelte/lib/Notification.svelte";
</script>

<Button
  kind="ghost"
  icon={Notification}
  iconDescription="Notifications"
  hideTooltip
>
  <BadgeIndicator slot="badge" data-testid="dot" />
</Button>
<Button kind="ghost" icon={Notification} iconDescription="Messages" hideTooltip>
  <BadgeIndicator slot="badge" data-testid="count" count={1200} />
</Button>
