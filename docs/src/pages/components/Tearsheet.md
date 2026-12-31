---
components: ["Tearsheet"]
description: Tearsheets hold a focused task that outgrows a modal but should not become a page, such as a multi-field form or a review step.
---

<script>
  import { Callout } from "carbon-components-svelte";
</script>

<Callout
  titleText="Preview"
  subtitleText="Tearsheet follows Carbon React's Tearsheet from Carbon for IBM Products, which Carbon React does not export yet. Its API may change in a minor release."
/>

## Basic

Bind `open` to show the tearsheet. It slides up from the bottom and stops short of the top of the window. Use `labelText` for a step or category above the title, and `descriptionText` for a sentence below it.

The tearsheet is a modal dialog named by `titleText`. Focus moves into it when it opens: to the element that matches `selectorPrimaryFocus` (default `"[data-modal-primary-focus]"`), else the first field, else the close button. <DocKbd label="Tab" /> and <DocKbd label="Shift" />+<DocKbd label="Tab" /> stay inside it, <DocKbd label="Escape" /> closes it, and focus returns to the trigger when it closes. A body taller than the window scrolls, and takes a tab stop so the keyboard can scroll it.

Put footer buttons in the `actions` slot; the tearsheet lays them out in an [ActionSet](/components/ActionSet). A tearsheet with `actions` is transactional: it hides the close button and stays open on an outside click, so a stray click can't discard a form. A tearsheet without `actions` is passive, shows the close button, and closes on an outside click. Omit the `actions` slot entirely for a passive tearsheet: an empty slot still counts as `actions`.

<FileSource src="/framed/Tearsheet/Tearsheet" />

## Sizes

Set `size` to `"narrow"` for a single column. The default is `"wide"`, which spans the window with a margin on each side. A narrow tearsheet is as wide as a small [Modal](/components/Modal) and does not render `headerActions`. Both fill the window below the `md` breakpoint.

<FileSource src="/framed/Tearsheet/TearsheetSizes" />

## Flush body

Set `flush` to remove the body's padding and give its content the height between the header and the footer. Use it for content that scrolls by itself, such as a [DataTable](/components/DataTable#fill-the-pane) or a [ListDetail](/components/ListDetail) with `fill`: its header stays in view, and only the rows scroll. Other content that is taller than the body still scrolls with it.

<FileSource src="/framed/Tearsheet/TearsheetFlush" />

## Header

Use the `descriptionChildren` slot for a description with markup, such as a link. It replaces `descriptionText` and still describes the dialog. `labelText` renders only with a `titleText`.

### Header actions

Put buttons in the `headerActions` slot to place them beside the title. Wide tearsheets only: a narrow tearsheet does not render the slot, and nothing warns, so move those buttons to `actions` or use `size="wide"`.

<FileSource src="/framed/Tearsheet/TearsheetHeaderActions" />

### AI label

Put an [AILabel](/components/AILabel) in the `decorator` slot to mark AI-generated content. The tearsheet takes the AI surface.

<FileSource src="/framed/Tearsheet/TearsheetAILabel" />

## Layering

### Surfaces

The tearsheet is a layer, like a modal. Its header and footer sit on the layer surface. A wide body is the page surface, so fields in it use the field color of the page and a [Layer](/components/Layer) inside steps up once. A narrow body sits one level up on the layer surface, as a modal's body does.

<FileSource src="/framed/Tearsheet/TearsheetLayer" />

### Overlays inside

Menus, dropdowns and the date picker calendar open in a portal, so a tearsheet body never clips them. A [Modal](/components/Modal) rendered inside the tearsheet opens above it, for example to confirm a discard. The tearsheet leaves no `transform` on its container once it has slid in, so the modal still covers the window.

<FileSource src="/framed/Tearsheet/TearsheetModal" />

### In a Modal

A [Modal](/components/Modal), [ComposedModal](/components/ComposedModal) or [ConfirmModal](/components/ConfirmModal) sits one level above a tearsheet, so one opened from a tearsheet is on top wherever it is in the document. The reverse needs care. To open a tearsheet from inside a modal, or from another overlay with a `transform`, wrap it in a [Portal](/components/Portal), because a fixed element inside a transformed ancestor is placed and clipped by that ancestor instead of the window. A tearsheet rendered inside a modal, portalled or not, sits one level above that modal.

## Closing

The close button, <DocKbd label="Escape" /> and, on a passive tearsheet, a click outside close the tearsheet. When it closes, focus returns to the trigger. Set `returnFocusTo` to an element, or a function returning one, to focus that element instead. To fall back only when the trigger has unmounted, return the trigger while it is still connected. See Modal's [return focus to another element](/components/Modal#return-focus-to-another-element) example.

### Passive

Without `actions`, a tearsheet shows a close button and closes on an outside click. Set `preventCloseOnClickOutside` to `true` to keep it open.

<FileSource src="/framed/Tearsheet/TearsheetPassive" />

### Cancelable

The `close` event fires with `trigger` set to `"close-button"`, `"escape-key"`, `"outside-click"` or `"programmatic"`. Call `preventDefault()` on the first three to keep the tearsheet open, for example to confirm before discarding changes.

<FileSource src="/framed/Tearsheet/TearsheetCancelable" />

### Close button

Set `hideCloseButton` to `true` to hide the close button, or to `false` to show it on a tearsheet with `actions`. Left unset, the close button shows only without `actions`. A tearsheet with no close button and no `actions` closes only on <DocKbd label="Escape" /> and an outside click, so give it a way out of its own. Set `closeIconDescription` to change the button's accessible name.

```svelte
<Tearsheet bind:open titleText="Edit alert rule" hideCloseButton={false}>
  <!-- fields -->
  <svelte:fragment slot="actions">
    <Button kind="secondary" on:click={() => (open = false)}>Cancel</Button>
    <Button on:click={save}>Save</Button>
  </svelte:fragment>
</Tearsheet>
```

## Events

| Event | Fires when | `event.detail` |
| --- | --- | --- |
| `open` | The tearsheet opens. | None |
| `close` | The tearsheet closes. Cancelable, except when `trigger` is `"programmatic"`. | `trigger`: `"close-button"`, `"escape-key"`, `"outside-click"` or `"programmatic"` |
| `transitionend` | The slide in or out ends. Under reduced motion, with no slide, it fires as the tearsheet opens or closes. | `open`, whether it slid in |

## Usage

| Use | When |
| --- | --- |
| Tearsheet | A focused task needs more room than a modal, such as a multi-field form, a wizard step or a review, and the user returns to the page when it's done. |
| [Modal](/components/Modal) | The task is short: a confirmation, or a form of a few fields. |
| [SidePanel](/components/SidePanel) | The user needs the page beside the task, such as details for a selected row. |
| A page | The task is long, has its own navigation, or the user should be able to link to it. |

| Do | Why |
| --- | --- |
| Use `actions` for transactional work, and leave the slot out for read-only content | Its presence decides the close button and the outside-click rule, as in Carbon v11. |
| Open a Modal from a tearsheet, wherever it is in the document | A Modal sits one level above a tearsheet, so a confirm over unsaved changes is on top. |
| Wrap a tearsheet rendered inside a modal or other transformed container in a Portal | The tearsheet is fixed to the window, and a transformed ancestor becomes its containing block. |
| Give a tearsheet a `titleText`, or an `aria-label` | The dialog needs a name, and the title provides it. |
