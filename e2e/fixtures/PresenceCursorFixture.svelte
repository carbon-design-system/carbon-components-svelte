<script lang="ts">
  import { PresenceCursor } from "carbon-components-svelte";

  const params = new URLSearchParams(window.location.search);
  if (params.has("rtl")) document.documentElement.dir = "rtl";

  let x = 40;
  let y = 40;
  let pressed = 0;
  let shown = false;
</script>

{#if params.has("hidden")}
  <button type="button" on:click={() => (shown = true)}>Show</button>
  <div
    style="position:relative;width:200px;height:100px"
    style:display={shown ? "block" : "none"}
  >
    <PresenceCursor data-testid="edge" name="Mei Tanaka" x={180} y={20} />
  </div>
{/if}

<!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
<div
  data-testid="canvas"
  style="position:relative;overflow:hidden;width:600px;max-width:100%;height:300px"
  on:click={(event) => {
    const box = event.currentTarget.getBoundingClientRect();
    x = event.clientX - box.left;
    y = event.clientY - box.top;
  }}
>
  <button
    type="button"
    style="position:absolute;top:120px;left:300px;width:80px;height:40px"
    on:click|stopPropagation={() => {
      pressed += 1;
    }}
  >
    {pressed}
  </button>
  <PresenceCursor data-testid="person" name="Mei Tanaka" {x} {y} />
  <PresenceCursor
    data-testid="agent"
    name="Code Engineer"
    owner="Mei Tanaka"
    creature={0}
    activity="opened #2319"
    x={310}
    y={110}
  />
  <PresenceCursor
    data-testid="long"
    name="Release Notes"
    creature={2}
    backgroundColor="magenta"
    activity="collects what changed since the last release"
    x={20}
    y={200}
  />
</div>
