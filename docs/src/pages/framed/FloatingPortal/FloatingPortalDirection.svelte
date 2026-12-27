<script>
  import {
    Box,
    Button,
    FloatingPortal,
    Stack,
    Tile,
  } from "carbon-components-svelte";
  import { onMount } from "svelte";

  let anchorTop = null;
  let anchorBottom = null;
  let containerBottom = null;
  let containerTop = null;
  let openTop = false;
  let openBottom = false;

  let xBottom = 0;
  let yBottom = 0;
  let xTop = 0;
  let yTop = 0;
  let startXBottom = 0;
  let startYBottom = 0;
  let startXTop = 0;
  let startYTop = 0;
  let offsetX = 0;
  let offsetY = 0;

  let emptyImage;

  // `Image` is a browser global, so create it after mount, not during SSR.
  onMount(() => {
    emptyImage = new Image();
    emptyImage.src =
      "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
  });

  function handleDragStartBottom(e) {
    const rect = anchorBottom.getBoundingClientRect();
    offsetX = e.clientX - rect.left;
    offsetY = e.clientY - rect.top;
    startXBottom = xBottom;
    startYBottom = yBottom;
    e.dataTransfer.setDragImage(emptyImage, 0, 0);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", "");
  }

  function handleDragStartTop(e) {
    const rect = anchorTop.getBoundingClientRect();
    offsetX = e.clientX - rect.left;
    offsetY = e.clientY - rect.top;
    startXTop = xTop;
    startYTop = yTop;
    e.dataTransfer.setDragImage(emptyImage, 0, 0);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", "");
  }

  function handleDragBottom(e) {
    if ((e.clientX !== 0 || e.clientY !== 0) && containerBottom) {
      const parentRect = containerBottom.getBoundingClientRect();
      if (
        e.clientX >= parentRect.left &&
        e.clientX <= parentRect.right &&
        e.clientY >= parentRect.top &&
        e.clientY <= parentRect.bottom
      ) {
        xBottom = e.clientX - offsetX - parentRect.left;
        yBottom = e.clientY - offsetY - parentRect.top;
      }
    }
  }

  function handleDragTop(e) {
    if ((e.clientX !== 0 || e.clientY !== 0) && containerTop) {
      const parentRect = containerTop.getBoundingClientRect();
      if (
        e.clientX >= parentRect.left &&
        e.clientX <= parentRect.right &&
        e.clientY >= parentRect.top &&
        e.clientY <= parentRect.bottom
      ) {
        xTop = e.clientX - offsetX - parentRect.left;
        yTop = e.clientY - offsetY - parentRect.top;
      }
    }
  }

  function handleDragEndBottom() {
    const moved =
      Math.abs(xBottom - startXBottom) > 5 ||
      Math.abs(yBottom - startYBottom) > 5;
    if (!moved) openBottom = !openBottom;
  }

  function handleDragEndTop() {
    const moved =
      Math.abs(xTop - startXTop) > 5 || Math.abs(yTop - startYTop) > 5;
    if (!moved) openTop = !openTop;
  }
</script>

<Stack gap={5}>
  <Box
    bind:ref={containerBottom}
    position="relative"
    minHeight="200px"
    minWidth="300px"
  >
    <Box position="absolute" left="{xBottom}px" top="{yBottom}px">
      <div
        bind:this={anchorBottom}
        role="button"
        tabindex="0"
        draggable="true"
        style="cursor: move; user-select: none;"
        on:dragstart={handleDragStartBottom}
        on:drag={handleDragBottom}
        on:dragend={handleDragEndBottom}
        on:keydown|self={(e) => {
          if (e.key === "Enter") openBottom = !openBottom;
        }}
        title="Drag to move, click to toggle"
      >
        <Tile>
          <Button on:click={() => (openBottom = !openBottom)}>
            Direction: bottom (default)
          </Button>
        </Tile>
      </div>
    </Box>
    <FloatingPortal anchor={anchorBottom} open={openBottom} direction="bottom">
      <Tile>Instance i-0a1b2c3d: 3 of 4 health checks passing</Tile>
    </FloatingPortal>
  </Box>

  <Box
    bind:ref={containerTop}
    position="relative"
    minHeight="200px"
    minWidth="300px"
  >
    <Box position="absolute" left="{xTop}px" top="{yTop}px">
      <div
        bind:this={anchorTop}
        role="button"
        tabindex="0"
        draggable="true"
        style="cursor: move; user-select: none;"
        on:dragstart={handleDragStartTop}
        on:drag={handleDragTop}
        on:dragend={handleDragEndTop}
        on:keydown|self={(e) => {
          if (e.key === "Enter") openTop = !openTop;
        }}
        title="Drag to move, click to toggle"
      >
        <Tile>
          <Button on:click={() => (openTop = !openTop)}>Direction: top</Button>
        </Tile>
      </div>
    </Box>
    <FloatingPortal anchor={anchorTop} open={openTop} direction="top">
      <Tile>Instance i-0a1b2c3d: 3 of 4 health checks passing</Tile>
    </FloatingPortal>
  </Box>
</Stack>
