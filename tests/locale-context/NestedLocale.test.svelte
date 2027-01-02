<script lang="ts">
  import {
    type LocaleContext as Settings,
    setLocaleContext,
  } from "carbon-components-svelte/utils/locale-context.js";
  import type { ComponentType } from "svelte";
  import LocaleContext from "./LocaleContext.test.svelte";

  export let settings: Settings;
  export let component: ComponentType;
  export let props: Record<string, unknown>;

  setLocaleContext({ locale: "de", timeZone: "Asia/Tokyo" });
</script>

<LocaleContext {settings} {component} {props} />
