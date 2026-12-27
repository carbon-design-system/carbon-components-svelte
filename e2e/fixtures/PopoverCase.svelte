<script lang="ts">
  import { Button, Popover } from "carbon-components-svelte";
  import type { ComponentProps } from "svelte";

  export let label: string;
  export let align: ComponentProps<Popover>["align"];
  export let portalPopover: boolean | undefined = undefined;
  export let text: string;

  let open = false;
</script>

<Button size="sm" on:click={() => (open = !open)}>{label}</Button>
<Popover {open} caret {align} {portalPopover}
  ><div style="padding: 1rem; width: 16rem">{text}</div></Popover
>
