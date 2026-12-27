<script lang="ts">
  import { OperationalTag, Toggletip } from "carbon-components-svelte";
  import PopoverCase from "./PopoverCase.svelte";

  // `?dir=rtl` sets the page direction before anything mounts, since the
  // components read it when they open.
  if (new URLSearchParams(location.search).get("dir") === "rtl") {
    document.documentElement.dir = "rtl";
  }

  const text = "Replicated to two zones, backed up nightly, kept for 30 days.";
</script>

<!-- At the window's right edge. -->
<div
  style="display: flex; justify-content: flex-end; gap: 1rem; padding: 1rem 0.5rem"
>
  <div data-testid="toggletip-end">
    <Toggletip align="start" iconDescription="Toggletip at the end"
      ><p>{text}</p></Toggletip
    >
  </div>
  <div data-testid="tag-end">
    <OperationalTag align="start"
      >Tag at the end
      <svelte:fragment slot="content"
        ><span style="display: block; width: 16rem">{text}</span
        ></svelte:fragment
      >
    </OperationalTag>
  </div>
  <div data-testid="edge" style="position: relative">
    <PopoverCase label="Edge" align="bottom-start" {text} />
  </div>
</div>

<div style="display: flex; justify-content: flex-end; padding: 0 0.5rem 1rem">
  <div data-testid="side" style="position: relative">
    <PopoverCase label="Side" align="right-start" {text} />
  </div>
</div>

<!-- At the window's left edge: `start` is the right in RTL. -->
<div data-testid="toggletip-start" style="padding: 0 0.25rem">
  <Toggletip align="start" iconDescription="Toggletip at the start"
    ><p>{text}</p></Toggletip
  >
</div>

<div data-testid="plain" style="position: relative; margin: 1rem">
  <PopoverCase label="Plain" align="bottom-left" {text} />
</div>

<div
  data-testid="scroll-box"
  style="overflow: auto; height: 5rem; margin: 6rem 1rem 1rem; border: 1px solid; padding: 0.5rem"
>
  <div data-testid="scroll" style="position: relative; display: inline-block">
    <PopoverCase label="Panel" align="bottom-left" {text} />
  </div>
</div>

<div
  data-testid="card-box"
  style="overflow: hidden; margin: 1rem; border: 1px solid; padding: 0.5rem"
>
  <div data-testid="card" style="position: relative; display: inline-block">
    <PopoverCase label="Card" align="bottom-left" {text} />
  </div>
  <span data-testid="toggletip-card">
    <Toggletip align="start" iconDescription="Toggletip in a card"
      ><p>{text}</p></Toggletip
    >
  </span>
</div>

<!-- Centered, with no room on either side at 320px. -->
<div style="display: flex; justify-content: center; padding: 1rem 0">
  <div data-testid="narrow" style="position: relative">
    <PopoverCase label="Narrow" align="right" {text} />
  </div>
</div>
<div style="display: flex; justify-content: center; padding: 1rem 0">
  <div data-testid="narrow-portal" style="position: relative">
    <PopoverCase label="Narrow portal" align="left" portalPopover {text} />
  </div>
</div>
<div style="display: flex; justify-content: center; padding: 1rem 0">
  <div data-testid="toggletip-narrow">
    <Toggletip direction="left" iconDescription="Toggletip with no side room"
      ><p>{text}</p></Toggletip
    >
  </div>
</div>

<!-- Off center, with no room from either end of the anchor at 320px. -->
<div style="padding: 1rem 0; padding-inline-start: 6rem">
  <div data-testid="slide" style="position: relative; display: inline-block">
    <PopoverCase label="Slide" align="bottom-start" {text} />
  </div>
</div>
<div style="padding: 1rem 0; padding-inline-start: 6rem">
  <div
    data-testid="slide-portal"
    style="position: relative; display: inline-block"
  >
    <PopoverCase
      label="Slide portal"
      align="bottom-start"
      portalPopover
      {text}
    />
  </div>
</div>
<div
  data-testid="slide-toggletip"
  style="padding: 1rem 0; padding-inline-start: 6rem"
>
  <Toggletip align="start" iconDescription="Toggletip that slides"
    ><p>{text}</p></Toggletip
  >
</div>

<div style="height: 120vh"></div>

<div
  data-testid="bottom"
  style="position: relative; display: inline-block; margin: 0 1rem 0.5rem"
>
  <PopoverCase label="Bottom" align="bottom-left" {text} />
</div>
