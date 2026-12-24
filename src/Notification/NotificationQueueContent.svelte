<script>
  /** Internal. The page inside a `NotificationQueue`. */

  import { setContext } from "svelte";

  // A toast on the page is not one of the queue, which would pause its timer.
  setContext("carbon:NotificationQueue", undefined);
</script>

<slot />
