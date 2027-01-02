<script lang="ts">
  import {
    type LocaleContext,
    setLocaleContext,
  } from "carbon-components-svelte/utils/locale-context.js";
  import type { ComponentType } from "svelte";
  import type { Readable } from "svelte/store";

  export let settings: LocaleContext | Readable<LocaleContext> | undefined =
    undefined;
  export let component: ComponentType;
  export let props: Record<string, unknown> = {};

  if (settings) setLocaleContext(settings);
</script>

<svelte:component this={component} {...props} />
