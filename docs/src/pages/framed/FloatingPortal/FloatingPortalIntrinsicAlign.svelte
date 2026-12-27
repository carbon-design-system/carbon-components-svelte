<script>
  import {
    Button,
    FloatingPortal,
    Stack,
    Tile,
  } from "carbon-components-svelte";

  const anchors = { start: null, center: null, end: null };
  const open = { start: false, center: false, end: false };
</script>

<Stack gap={5}>
  <p>
    With <code>intrinsicWidth</code>, use <code>intrinsicAlign</code> to pin the floating
    box to the start, center, or end of the anchor along the cross axis (horizontal
    for top/bottom).
  </p>

  <Stack orientation="horizontal" gap={9} wrap="wrap" align="start">
    {#each ["Start", "Center", "End"] as label (label)}
      {@const align = label.toLowerCase()}
      <div>
        <div bind:this={anchors[align]}>
          <Button on:click={() => (open[align] = !open[align])}>{label}</Button>
        </div>
        <FloatingPortal
          anchor={anchors[align]}
          open={open[align]}
          intrinsicWidth={true}
          intrinsicAlign={align}
        >
          <Tile>Align {align}</Tile>
        </FloatingPortal>
      </div>
    {/each}
  </Stack>
</Stack>
