---
components: ["PresenceMark"]
description: Presence marks show who is choosing in a cell of a table, a plan or a calendar, and who filled it, in the color of their avatar.
keywords: ["collaboration", "multiplayer", "cursor", "live"]
---

<script>
  import { PresenceMark, Stack } from "carbon-components-svelte";
</script>

## States

A ring means the person is choosing and nothing is decided yet. A filled bar means they did it. When two answers didn't see each other, each has both until somebody settles it. A dashed ring means the connection was lost and the place is free again.

<Stack orientation="horizontal" gap={5}>
  <div style="inline-size: 5rem"><PresenceMark name="Farid Rahimi" backgroundColor="teal" /></div>
  <div style="inline-size: 5rem"><PresenceMark name="Farid Rahimi" backgroundColor="teal" state="given" /></div>
  <div style="inline-size: 5rem"><PresenceMark name="Farid Rahimi" backgroundColor="teal" state="conflict" /></div>
  <div style="inline-size: 5rem"><PresenceMark name="Farid Rahimi" backgroundColor="teal" state="offline" /></div>
</Stack>

Give each person the same `backgroundColor` as their [UserAvatar](/components/UserAvatar). By default, the mark picks one from the name. An avatar does the same with `backgroundColor="auto"`. Two people can have the same one, so the initials say who it is.

The mark isn't a lock. Others can still use the cell. To show who is on the page, use a [UserAvatarGroup](/components/UserAvatarGroup).

## In a table

A mark fills the width of its cell. Put what the cell holds in the slot, and the avatar moves to the end.

<FileSource src="/framed/PresenceMark/PresenceMarkTable" />

Below 24 pixels there is no room for the avatar. The color stays, and the name shows on hover. Write it somewhere else too, such as in a list below.

## Screen readers

A mark reads as text, such as "Farid Rahimi is choosing". It isn't announced when it moves, because that would interrupt all the time. Set `stateText` to change or translate the text.

```svelte
<PresenceMark
  name="Farid Rahimi"
  stateText={(state, name) =>
    state === "choosing" ? `${name} wählt aus` : `Vergeben von ${name}`}
/>
```
