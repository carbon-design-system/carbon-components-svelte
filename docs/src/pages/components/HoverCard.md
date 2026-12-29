---
components: ["HoverCard"]
description: Hover cards show an interactive card of supplementary detail, such as a profile, an issue, or a link preview, when the pointer rests on a trigger or keyboard focus reaches it.
keywords: ["popup"]
---

<script>
  import { Box, Button, HoverCard, Link, Stack, Tag, UserAvatar } from "carbon-components-svelte";
</script>

## Basic

Put a focusable element, such as a link or a button, in the `trigger` slot and the card's content in the default slot. The card opens when the pointer rests on the trigger for half a second, or when keyboard focus rests on it for a moment, so tabbing through a list of triggers opens none. It closes shortly after the pointer or focus leaves. The pointer can cross the gap to the card, and its buttons and links work.

While the card is open, <DocKbd label="Tab" /> moves from the trigger into the card, and from the card's last control on to what follows the trigger. <DocKbd label="Shift" />+<DocKbd label="Tab" /> moves from the card's first control back to the trigger.

Name the card with `aria-label`. Without one, the card takes the trigger's text as its name, which can be a bare "#4211".

<Stack orientation="horizontal" gap={3}>
  <span>Assigned to</span>
  <HoverCard aria-label="Profile of Marcus Webb">
    <Link slot="trigger" href="#marcus">@marcus</Link>
    <Stack orientation="horizontal" gap={5}>
      <UserAvatar name="Marcus Webb" imageDescription="" size="lg" />
      <Stack gap={2}>
        <strong>Marcus Webb</strong>
        <span>Site reliability, Dublin</span>
      </Stack>
    </Stack>
    <Button size="sm" kind="tertiary">View profile</Button>
  </HoverCard>
</Stack>

The card is supplementary. There is no hover on a touch screen, so the card never opens there, and the trigger does what it would do without a card: a link follows its `href`, and a button runs its handler. A screen reader's virtual cursor reads the trigger without focusing it, so the card doesn't open for it either. Put what a person needs on the trigger's own destination, and treat the card as a shortcut for those with a pointer or a keyboard.

When the trigger does nothing else, such as the number of a source, set `openOnTap`. A tap or a press then opens the card, and a second one or one elsewhere closes it. The trigger gets `aria-expanded`.

<HoverCard openOnTap aria-label="How uptime is measured">
  <Button slot="trigger" kind="ghost" size="small">99.95% uptime</Button>
  Measured every minute from three regions, over the last 30 days.
</HoverCard>

The WAI-ARIA Authoring Practices have no pattern for a hover card. This one is a non-modal dialog: the [Dialog (Modal)](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) pattern without its modality. The card is `role="dialog"` with no focus trap, and while it is open the trigger points to it with `aria-details`. The trigger keeps its own role and gets no `aria-expanded` or `aria-haspopup`, because activating it follows the link instead of toggling the card.

## Content

### User card

A card for a person: an avatar, a few facts, and actions. Move the pointer onto the card to use its buttons.

<FileSource src="/framed/HoverCard/HoverCardUser" />

### Issue preview

A card for a reference to another item, such as an issue or a pull request.

<Stack orientation="horizontal" gap={3}>
  <span>Blocked by</span>
  <HoverCard size="sm" aria-label="Issue 4211">
    <Link slot="trigger" href="#issue-4211">#4211</Link>
    <Tag type="green">Open</Tag>
    <strong>Rollout stalls when a node drains during a deploy</strong>
    <span>Opened by Priya Raman, 2 days ago</span>
  </HoverCard>
</Stack>

### Link preview

A card for a link to a page on the same site, fetched when the card opens. See [Async content](#async-content).

<FileSource src="/framed/HoverCard/HoverCardLink" />

## Async content

Set `load` to fetch the card's data when it opens. The default slot receives it as `data` and renders once it arrives. Until then the card shows a skeleton, or the `loading` slot, and is `aria-busy`. The function receives an `AbortSignal` that aborts when the card closes before the data arrives, so a pointer that moves on does not leave a request running.

The result is kept for `cacheMs` (a minute by default). Set `cacheKey` to share it between cards with the same key, such as every mention of one person in a list. Change the key to fetch again.

When `load` rejects, the card shows `errorText` and a retry button labeled `retryText`. Use the `error` slot, which receives `error` and `retry`, for your own. In this example, the first request fails.

<FileSource src="/framed/HoverCard/HoverCardAsync" />

## Timing

Set `openDelay` and `closeDelay`, in milliseconds. They default to `500` and `300`. A pointer that sweeps across a list of triggers opens none of them. A pointer that leaves the trigger but keeps moving toward the card does not close it, however long the trip takes. A pointer that stops, or turns away, does.

Only one card is open at a time. Opening one closes the other at once.

<Stack orientation="horizontal" gap={7}>
  <HoverCard openDelay={0} closeDelay={1000} aria-label="Build status">
    <Link slot="trigger" href="#build">Build 2318</Link>
    Opens at once, and closes a second after the pointer leaves.
  </HoverCard>
  <HoverCard openDelay={1000} aria-label="Release notes">
    <Link slot="trigger" href="#release">Release 4.2</Link>
    Opens when the pointer has rested on the trigger for a second.
  </HoverCard>
</Stack>

### Disabled

Set `disabled` to `true` to keep the card from opening. An open card closes.

<HoverCard disabled>
  <Link slot="trigger" href="#disabled">Archived project</Link>
  This does not open.
</HoverCard>

## Sizes

Set `size` to control the card's width: `"sm"` (16rem), `"md"` (20rem) or `"lg"` (23rem). The default is `"md"`.

<Stack orientation="horizontal" gap={7}>
  <HoverCard size="sm" aria-label="Small">
    <Link slot="trigger" href="#sm">sm</Link>
    A short note.
  </HoverCard>
  <HoverCard size="md" aria-label="Medium">
    <Link slot="trigger" href="#md">md</Link>
    A person, an issue, or a link preview fits here with room for one or two actions.
  </HoverCard>
  <HoverCard size="lg" aria-label="Large">
    <Link slot="trigger" href="#lg">lg</Link>
    A wider card suits a preview with a title and a paragraph of text below it.
  </HoverCard>
</Stack>

## Placement

Set `direction` to the side of the trigger the card opens on (`"top"`, `"right"`, `"bottom"`, `"left"`), and `align` to line it up with the trigger's start, center or end. The defaults are `"bottom"` and `"start"`. A card that would run past the window or its container opens toward the other side. In a window with room on neither side, it moves along the trigger until it fits. Above and below the trigger, `start` and `end` name inline sides, so they swap under `dir="rtl"`.

### Directions

<Stack orientation="horizontal" gap={10}>
  <HoverCard direction="top" size="sm" aria-label="Top">
    <Link slot="trigger" href="#top">top</Link>
    Opens above the trigger.
  </HoverCard>
  <HoverCard direction="right" size="sm" aria-label="Right">
    <Link slot="trigger" href="#right">right</Link>
    Opens after the trigger.
  </HoverCard>
  <HoverCard direction="bottom" size="sm" aria-label="Bottom">
    <Link slot="trigger" href="#bottom">bottom</Link>
    Opens below the trigger.
  </HoverCard>
  <HoverCard direction="left" size="sm" aria-label="Left">
    <Link slot="trigger" href="#left">left</Link>
    Opens before the trigger.
  </HoverCard>
</Stack>

### Alignment

<Stack orientation="horizontal" gap={10}>
  <HoverCard align="start" size="sm" aria-label="Start">
    <Link slot="trigger" href="#start">start</Link>
    Lines up with the trigger's start edge.
  </HoverCard>
  <HoverCard align="center" size="sm" aria-label="Center">
    <Link slot="trigger" href="#center">center</Link>
    Centers on the trigger.
  </HoverCard>
  <HoverCard align="end" size="sm" aria-label="End">
    <Link slot="trigger" href="#end">end</Link>
    Lines up with the trigger's end edge.
  </HoverCard>
</Stack>

## Layering

### Portal

A card that a container would cut off, such as a box with `overflow: hidden` or a table's scroll area, opens in a portal. Set `portalCard` to `true` to always portal it, or to `false` to keep it in place. Portalled content leaves its container in the DOM, so CSS that targets it as a descendant of the container does not match it: set `popoverClass` to style the card wherever it renders. Keyboard focus still moves from the trigger into the card and back.

<Box padding={5} border="subtle" maxWidth="12rem" overflow="hidden">
  <HoverCard aria-label="Retention policy">
    <Link slot="trigger" href="#retention">Retention</Link>
    Logs are kept for 30 days, then archived to cold storage for a year.
  </HoverCard>
</Box>

## Closing

The card closes `closeDelay` after the pointer and focus have both left the trigger and the card. <DocKbd label="Escape" /> closes it at once, also when the pointer opened it and focus is elsewhere, and focus in the card returns to the trigger. A click on the trigger closes it too, since the click acts on the trigger. After <DocKbd label="Escape" /> or a click, the card stays closed until the pointer and focus have left the trigger and come back.

## Transition

The card does not animate by default. Set `transition` to `true` for Carbon's fade, to fade params such as `{ duration: "fast02" }` to customize it, or to `{ fn }` to use another transition. It plays on open and close, and not under `prefers-reduced-motion`. The nearest `Motion` sets it for every card below it through the `tooltip` role.

<HoverCard transition aria-label="Animated card">
  <Link slot="trigger" href="#animated">Fades in and out</Link>
  The card fades with the Carbon fade preset.
</HoverCard>

## Reactive

Bind `open` to read or set the state. The pointer and focus set it too. Opening it from code needs no delay. The card closes on <DocKbd label="Escape" />, and after the pointer or focus has visited it and left.

<FileSource src="/framed/HoverCard/HoverCardReactive" />

## Events

| Event | Fires when |
| --- | --- |
| `open`, `close` | `open` changes, whatever the cause. |
| `introstart`, `introend`, `outrostart`, `outroend` | The card's `transition` starts and ends. Run work that needs the card gone on `outroend`. |

## Usage

| Use | When |
| --- | --- |
| HoverCard | A reference on the page, such as a person, an issue or a link, has a preview worth a glance, and its destination holds the same information. |
| [Tooltip](/components/Tooltip) | The content is a short text label with nothing to interact with. |
| [Toggletip](/components/Toggletip) | A person asks for the content with a click, or it must work on touch. |
| [Popover](/components/Popover) | You build your own floating content and control when it opens. |

| Do | Why |
| --- | --- |
| Use a link or a button as the trigger | The trigger takes keyboard focus, and it keeps its own role. A link stays a link and follows its `href` |
| Make the same information reachable without the card | The card never opens on a touch screen, and a screen reader's virtual cursor does not focus the trigger. Put what a person needs on the destination |
| Set `aria-label` to say what the card is | The default name is the trigger's text, which can be a bare "#4211" |
| Keep the card short, with a few actions | It is a preview, not a place to work. Link to the full page for more |
| Use [Toggletip](/components/Toggletip) for content a person asks for | A click is an explicit request. A card that opens on hover is an offer |
