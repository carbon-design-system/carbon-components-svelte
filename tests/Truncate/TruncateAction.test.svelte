<script lang="ts">
  import { truncate } from "carbon-components-svelte/Truncate/truncate";

  export let clamp: "end" | "front" = "end";
  export let text =
    "This is a long text that should be truncated when it exceeds the available space";
</script>

<p use:truncate={{ clamp }}>{text}</p>
