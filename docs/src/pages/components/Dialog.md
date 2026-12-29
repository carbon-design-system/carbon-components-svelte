---
description: Dialog provides a lightweight, native browser primitive for building custom modal and non-modal overlays.
keywords: ["popup"]
---

## When to use

See [Choosing an overlay](/components/Modal#choosing-an-overlay) for how Dialog compares to Modal and ComposedModal.

## Basic

Open the dialog by binding to `open`. `Dialog` opens non-modally by default, using the browser's `show()`: it renders without a backdrop, and the rest of the page stays interactive. `Dialog` has no built-in heading, so provide an `aria-label` or `aria-labelledby` attribute; both forward to the underlying dialog element.

<FileSource src="/framed/Dialog/Dialog" />

## Modal

Set `modal` to `true` to open the dialog with the browser's `showModal()`, which adds a backdrop and confines focus and interaction to the dialog.

`Dialog` renders only what you put in its default slot, with no built-in header, footer, or action buttons. Use it to build a custom overlay, or as the top-layer host for portalled content such as DatePicker or FloatingPortal. For a ready-made dialog with a heading, body, and action buttons, use [Modal](/components/Modal) instead.

When the dialog opens, focus moves into it (native modal focus trap). When it closes, focus returns to the element that opened it. Set `returnFocusTo` to an element, or a function returning one, to focus that element instead. To fall back only when the opener has unmounted while the dialog was open, return the opener while it is still connected. See Modal's [return focus to another element](/components/Modal#return-focus-to-another-element) example.

<FileSource src="/framed/Dialog/ModalDialog" />

## Return value

Call `close(value)` on the dialog instance, obtained through `bind:this`, to close it and set `returnValue` in one step, matching the native `dialog.close(value)` API. `returnValue` is a readonly bindable prop; read it with `bind:returnValue`.

<FileSource src="/framed/Dialog/DialogReturnValue" />

## Closed by

Set `closedby` to `"any"`, `"closerequest"`, or `"none"` to forward the native `closedby` attribute, which controls which user interactions can close the dialog. Browsers without support for the attribute ignore it. Set it to `"none"` to also disable this component's own backdrop light-dismiss, since that logic runs in Svelte rather than natively.

<FileSource src="/framed/Dialog/DialogClosedBy" />

## Motion

`Dialog` opens and closes with the motion of [Modal](/components/Modal): the backdrop fades and the dialog slides down 24px over 240 ms. A native `<dialog>` leaves the page as soon as `close()` runs, so `Dialog` keeps it open for that long on close, whether `open` is set to `false`, <DocKbd label="Escape" /> is pressed, the backdrop is clicked, or a `<form method="dialog">` is submitted. Setting `open` back to `true` during that time keeps the dialog open. The `close` event fires once the dialog has closed. With `prefers-reduced-motion: reduce`, the dialog neither moves nor waits.

## Events

`Dialog` dispatches `open` once the dialog becomes visible (after `show()`/`showModal()` runs and focus moves in). Pair it with `close` — see [Closing](#closing) below — to track the dialog's full lifecycle.

```svelte
<Dialog
  bind:open
  on:open={() => console.log("open")}
  on:close={(e) => console.log("close", e.detail)}
>
```

## Closing

The `close` event includes a `trigger` property indicating what dismissed the dialog: `"escape-key"` (<DocKbd label="Escape" />), `"backdrop"`, `"close-button"` (for example a `<form method="dialog">` submit), or `"programmatic"` (when `open` is set to `false`).

<FileSource src="/framed/Dialog/DialogCloseTriggers" />

### Prevent on outside click

Disable closing the modal dialog when clicking the backdrop with `preventCloseOnClickOutside`.

<FileSource src="/framed/Dialog/DialogPreventOutsideClick" />
