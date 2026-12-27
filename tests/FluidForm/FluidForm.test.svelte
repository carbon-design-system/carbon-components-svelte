<svelte:options accessors />

<script lang="ts">
  import Button from "carbon-components-svelte/Button/Button.svelte";
  import FluidForm from "carbon-components-svelte/FluidForm/FluidForm.svelte";
  import type { ComponentProps } from "svelte";

  export let ref: null | HTMLFormElement = null;
  export let actions: ComponentProps<FluidForm>["actions"] = [];
  export let onsubmit: (e: Event) => void = () => {};
  export let onreset: (e: Event) => void = () => {};
  export let onevent: (type: string) => void = () => {};

  let className: undefined | string = undefined;

  export { className as class };
</script>

<FluidForm
  bind:ref
  class={className}
  data-testid="form"
  {actions}
  on:click={(e) => onevent(e.type)}
  on:keydown={(e) => onevent(e.type)}
  on:mouseover={(e) => onevent(e.type)}
  on:mouseenter={(e) => onevent(e.type)}
  on:mouseleave={(e) => onevent(e.type)}
  on:submit={onsubmit}
  on:reset={onreset}
>
  <Button type="submit">Submit</Button>
  <Button type="reset" kind="secondary">Reset</Button>
</FluidForm>
