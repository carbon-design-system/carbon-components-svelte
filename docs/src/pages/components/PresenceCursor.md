---
components: ["PresenceCursor"]
description: Presence cursors show where other people and agents are on a shared canvas, each with a name and the color of their avatar.
keywords: ["collaboration", "multiplayer", "cursor", "pointer", "live", "canvas", "whiteboard", "agents"]
---

<script>
  import { PresenceCursor, Stack } from "carbon-components-svelte";
</script>

## On a canvas

Put the cursors last in the canvas, and give each one its point in `x` and `y`, in pixels from the left and the top of the canvas. The cursor glides to a new point, and jumps there when the reader prefers reduced motion.

The canvas needs `position: relative`, and `overflow: hidden` to cut a cursor that is outside. Near an edge, the label turns to the other side.

<FileSource src="/framed/PresenceCursor/PresenceCursor" />

Cursors are hidden from screen readers, since a position in pixels says nothing there. Show a list of who is here and what they do next to the canvas.

## People and agents

A person has a round label. With a `creature`, it is an agent, with a square label and the face of its [AgentAvatar](/components/AgentAvatar). Use `activity` for a few words on what they are doing. A long label cuts the activity first.

<Stack gap={3}>
  <div style="position: relative; block-size: 3rem"><PresenceCursor name="Mei Tanaka" x={4} y={4} /></div>
  <div style="position: relative; block-size: 3rem"><PresenceCursor name="Code Engineer" owner="Mei Tanaka" creature={0} x={4} y={4} /></div>
  <div style="position: relative; block-size: 3rem"><PresenceCursor name="Code Engineer" owner="Mei Tanaka" creature={0} activity="opened #2319" x={4} y={4} /></div>
</Stack>

By default, the color is picked from `owner`, or else from `name`, as the avatars do with `backgroundColor="auto"`. So an agent has the color of the person who answers for it. If you set a color or a `shade` on an avatar, set the same one on the cursor.

## On a canvas that zooms

Put the cursors beside the layer that zooms, not in it, or their labels grow with it. Work out the point yourself:

```svelte
<div style="position: relative; overflow: hidden">
  <div style:transform="translate({left}px, {top}px) scale({zoom})">…</div>
  {#each others as { id, name, x, y } (id)}
    <PresenceCursor {name} x={left + x * zoom} y={top + y * zoom} />
  {/each}
</div>
```

On a canvas that scrolls, put the cursors in the content that scrolls, and give that `position: relative`. It has the full size. The element around it is only as large as the part you see, so labels beyond that would turn to the other side.

```svelte
<div style="overflow: auto">
  <div style="position: relative; inline-size: 120rem; block-size: 80rem">
    …
    {#each others as { id, ...cursor } (id)}
      <PresenceCursor {...cursor} />
    {/each}
  </div>
</div>
```

## Which component to use

| To show | Use |
| :-- | :-- |
| Where somebody is on a canvas | PresenceCursor |
| Who is in a cell of a table or a plan | [PresenceMark](/components/PresenceMark) |
| Who is on the page | [UserAvatarGroup](/components/UserAvatarGroup) |
