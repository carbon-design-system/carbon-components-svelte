<script lang="ts">
  import Tooltip from "carbon-components-svelte/Tooltip/Tooltip.svelte";
  import TooltipFooter from "carbon-components-svelte/Tooltip/TooltipFooter.svelte";

  export let hideIcon = false;
</script>

<Tooltip {hideIcon} triggerText="Resource list">
  <p>Resources are provisioned based on your account's organization.</p>
  <TooltipFooter>
    <a href="/">Learn more</a>
    <button type="button">Manage</button>
  </TooltipFooter>
</Tooltip>
