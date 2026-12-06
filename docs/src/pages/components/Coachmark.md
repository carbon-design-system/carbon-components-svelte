---
components: ["Coachmark", "CoachmarkBeacon"]
description: Coachmarks introduce one feature in a dismissible callout anchored to a pulsing beacon or to any control, for first-run onboarding.
---

<script>
  import { Button, Coachmark, CoachmarkBeacon, Stack } from "carbon-components-svelte";
</script>

## Basic

Click the beacon to open the coachmark. It stays open while the user keeps working, until they close it, press <DocKbd label="Escape" />, or click outside it. The coachmark is a non-modal dialog named by `titleText`. Set `beaconDescription` to name the beacon for screen readers.

<Coachmark titleText="Export in bulk" align="bottom-start" beaconDescription="Show what is new about export">
  <p>Select rows, then use the toolbar to export them together.</p>
</Coachmark>

## Title

Use the `titleChildren` slot for a title with markup. It replaces `titleText` and still names the dialog.

<Coachmark align="bottom-start" beaconDescription="Show what is new about alerts">
  <svelte:fragment slot="titleChildren">Alerts, <em>now in Slack</em></svelte:fragment>
  Route an alert rule to a Slack channel from its settings.
</Coachmark>

### Heading level

The title is a heading that names the dialog. It is an `h2` by default. Inside a [Section](/components/Heading), it is one level below the section's heading, so the coachmark fits the page outline without a prop.

## Custom target

### Existing control

Use the `target` slot to open the coachmark from a control you already have. Spread `triggerProps` on it, which sets `aria-haspopup`, `aria-expanded` and `aria-controls`, and call `toggle` on click.

<Coachmark titleText="Filters" align="bottom-start">
  <svelte:fragment slot="target" let:triggerProps let:toggle>
    <Button kind="tertiary" size="small" {...triggerProps} on:click={toggle}>
      Filter
    </Button>
  </svelte:fragment>
  Filter by owner or status.
</Coachmark>

### Overlay beacon

Set `overlay` on a `CoachmarkBeacon` to place it on the end and top corner of its positioned parent, so it can mark an existing control without a button inside a button. The coachmark's wrapper is that parent.

<Coachmark titleText="New" align="right-start">
  <svelte:fragment slot="target" let:triggerProps let:toggle>
    <Button kind="tertiary" size="small">Share</Button>
    <CoachmarkBeacon overlay iconDescription="Show what is new about Share" {...triggerProps} on:click={toggle} />
  </svelte:fragment>
  Share a view with a link.
</Coachmark>

## Actions

Use the `actions` slot for buttons in the footer. The slot, like the default one, receives `close`, which closes the coachmark and returns focus to the target.

Focus moves into the coachmark only when the user opened it, through the target or from a control inside it. It goes to the element that matches `selectorPrimaryFocus` (default `"[data-modal-primary-focus]"`), then to the first form field, then to the close button. Set `selectorPrimaryFocus` to `null` to move no focus. A coachmark that opens by itself on page load leaves focus where it is, so it never takes it from a form. There is no focus trap, so <DocKbd label="Tab" /> leaves the coachmark and it stays open.

<Coachmark titleText="Saved views" align="bottom-start">
  Pick up where you left off.
  <svelte:fragment slot="actions" let:close>
    <Button size="small" kind="ghost" on:click={close}>Not now</Button>
    <Button size="small" data-modal-primary-focus>Open views</Button>
  </svelte:fragment>
</Coachmark>

## Placement

Set `align` to place the coachmark relative to its target. `start` and `end` name inline sides above and below the target, so they swap under `dir="rtl"`. The default is `"bottom"`. The coachmark stays in view: near a window edge, or the edge of a box that clips it, it flips to the side with room.

| Value | Placement |
| --- | --- |
| `"top"`, `"bottom"` | Centered on the target. |
| `"top-start"`, `"bottom-start"` | Aligned to the target's inline start. |
| `"top-end"`, `"bottom-end"` | Aligned to the target's inline end. |
| `"left"`, `"right"`, with `-start` or `-end` | Beside the target. |

<Stack orientation="horizontal" gap={10}>
  <Coachmark titleText="Top" align="top-start" beaconDescription="Show top coachmark">
    A coachmark above its target.
  </Coachmark>
  <Coachmark titleText="End" align="right" beaconDescription="Show end coachmark">
    A coachmark beside its target.
  </Coachmark>
</Stack>

## Layering

### Portal

A coachmark that a box with `overflow` would cut off opens in a portal. Set `portalTooltip` to `true` to always portal it, or to `false` to keep it in place. Portalled content leaves its container in the DOM, so set `popoverClass` to style the coachmark wherever it renders.

### In a Modal

Inside a [Modal](/components/Modal), the coachmark always opens in a portal and closes when the modal does. <DocKbd label="Escape" /> closes the coachmark first, and a second press closes the modal.

## Closing

The close button, <DocKbd label="Escape" />, a click outside, and a second click on the target close the coachmark. <DocKbd label="Escape" /> closes it only when focus is on its target or inside it, so pressing it in an unrelated field does not. The close button, <DocKbd label="Escape" /> and a click on the target return focus to the target. An outside click leaves focus where the user put it.

Set `closeOnOutsideClick` to `false` to keep the coachmark open on a click outside, for a tip the user should act on before moving on.

<Coachmark titleText="Two-step verification" align="bottom-start" closeOnOutsideClick={false} beaconDescription="Show the verification tip">
  Turn on two-step verification before you invite your team.
</Coachmark>

## Reactive

Bind `open` to open or close the coachmark from code. A coachmark opened from code doesn't take focus unless `focusOnOpen` is set, and closing it from code fires `close` with the trigger `"programmatic"`.

<FileSource src="/framed/Coachmark/CoachmarkReactive" />

## Events

`open` fires when the coachmark opens. Its `detail.trigger` is `"target"` when the user opened it through the target, and `"programmatic"` otherwise.

`close` reports what closed it. A close by the user fires before the coachmark closes, and `preventDefault()` keeps it open. A `"programmatic"` close fires after it closes and cannot be canceled.

| `detail.trigger` | Closed by |
| --- | --- |
| `"close-button"` | The close button. |
| `"escape-key"` | <DocKbd label="Escape" /> from the target or inside the coachmark. |
| `"outside-click"` | A click outside the target and the dialog. |
| `"target"` | A click on the target while it was open. |
| `"action"` | `close()` from a slot, such as a button in `actions`. |
| `"programmatic"` | `open` set to `false`, or an ancestor [Modal](/components/Modal) closing. |

## Patterns

### Persisting dismissal

Keep a coachmark from returning once the user has seen it by saving the flag with [LocalStorage](/components/LocalStorage). Open it from `onMount`, after the storage has loaded, so a returning user never sees it flash. Test `!seen`, because `clearItem()` resets the bound value to `undefined`.

<FileSource src="/framed/Coachmark/CoachmarkPersisted" />

### Tour

A tour that spans several controls is one coachmark per stop, opened by the consumer. Set `focusOnOpen` so focus follows the user from one stop to the next, since the next coachmark is opened by code, not by the user.

<FileSource src="/framed/Coachmark/CoachmarkTour" />

### Stop on a tab

This is an advanced recipe, and it needs no extra API. A tab is itself a control, so a beacon inside one would nest a button in a button. For a stop on a tab:

1. Fill the `target` slot with an inert marker, such as a small dot, so nothing inside the tab takes focus.
2. Set `portalTooltip`, so the dialog renders outside the tab and out of the tab's accessible name.
3. Open it from the tour with `bind:open`, and set `focusOnOpen`, since code opens it and not the user.

```svelte
<Tab>
  Overview
  <Coachmark titleText="Details moved" portalTooltip focusOnOpen bind:open={tabTip}>
    <span slot="target" class="dot" aria-hidden="true"></span>
    Find the details here now.
  </Coachmark>
</Tab>
```

## Usage

| Use | When |
| --- | --- |
| Coachmark | A feature is new to this user, and one short pointer at the control helps them find it. |
| [Toggletip](/components/Toggletip) | The help is reference the user may want any time, not a first-run introduction. |
| [Tooltip](/components/Tooltip) | The control needs a short text label on hover and focus. |
| [InlineNotification](/components/InlineNotification) | The message is about the page or a task, not one control. |

| Do | Why |
| --- | --- |
| Show one coachmark per feature, once. | It interrupts, so repeated dismissal teaches users to ignore it. |
| Keep the body to a sentence or two. | The callout is 288 px wide. |
| Use [Toggletip](/components/Toggletip) for help that is always available. | A coachmark is first-run onboarding, and a toggletip is reference. |
| Don't open several coachmarks at once. | Only one dialog should compete for the user's attention. |
