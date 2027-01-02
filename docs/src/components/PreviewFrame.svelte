<script lang="ts">
  export let src: string;
  export let title: string;
  /**
   * Shows a whole app at the width of a desktop, scaled to fit, or of a
   * phone. Its breakpoints follow the frame. Unset, the frame is as wide as
   * the docs page.
   */
  export let device: "desktop" | "phone" | undefined = undefined;

  /** The narrowest with a side nav, a list and its details side by side. */
  const DESKTOP = 1184;
  const PHONE = 390;

  let room = 0;

  $: width =
    device === "phone" ? Math.min(PHONE, room) : Math.max(DESKTOP, room);
  $: scale = device === "desktop" && room > 0 ? room / width : 1;
</script>

{#if device}
  <div class="device" bind:clientWidth={room}>
    {#if room > 0}
      <iframe
        loading="lazy"
        {title}
        {src}
        style:width="{width}px"
        style:height="{100 / scale}%"
        style:transform={scale < 1 ? `scale(${scale})` : undefined}
      ></iframe>
    {/if}
  </div>
{:else}
  <div class="frame">
    <iframe loading="lazy" {title} {src}></iframe>
  </div>
{/if}

<style>
  .frame {
    position: relative;
    min-height: 20rem;
  }

  @media (min-width: 1920px) {
    .frame {
      min-height: 32rem;
    }
  }

  .frame iframe {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
  }

  .device {
    height: 40rem;
    overflow: hidden;
    background-color: var(--cds-layer-accent);
  }

  .device iframe {
    display: block;
    margin-inline: auto;
    background-color: var(--cds-background);
    transform-origin: 0 0;
  }
</style>
