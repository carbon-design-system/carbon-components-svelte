<script lang="ts">
  // Renders its children as they are: the stand-in for an optional
  // ThemeZone, so it takes the same `theme` and ignores it.
  export let theme: unknown = undefined;
  $: void theme;
</script>

<slot />
