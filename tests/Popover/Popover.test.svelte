<script lang="ts">
  import type { ComponentProps } from "svelte";
  import Popover from "../../src/Popover/Popover.svelte";

  export let open = false;
  export let align: ComponentProps<Popover>["align"] = "top";
  export let caret: ComponentProps<Popover>["caret"] = undefined;
  export let highContrast: ComponentProps<Popover>["highContrast"] = undefined;
  export let dropShadow: ComponentProps<Popover>["dropShadow"] = undefined;
  export let border: ComponentProps<Popover>["border"] = undefined;
  export let relative = false;
  export let closeOnOutsideClick = false;
  export let closeOnEscape = false;
  export let onClickOutside: (
    e: CustomEvent<{ target: EventTarget | null }>,
  ) => void = () => {};
  export let onClose: (e: CustomEvent<{ trigger: string }>) => void = () => {};
</script>

<div data-testid="parent">
  Parent
  <Popover
    bind:open
    {closeOnOutsideClick}
    {closeOnEscape}
    {align}
    {caret}
    {highContrast}
    {dropShadow}
    {border}
    {relative}
    on:click:outside={onClickOutside}
    on:close={onClose}
  >
    <div data-testid="content">Content</div>
  </Popover>
</div>
