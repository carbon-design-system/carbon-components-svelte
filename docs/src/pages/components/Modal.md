---
description: Modals provide a focused dialog for user interactions, confirmations, or data entry, with various sizes and states.
keywords: ["popup", "overlay"]
---

## Choosing an overlay

| | Use when | Layout control | Native `<dialog>` | Focus and scroll lock |
| --- | --- | --- | --- | --- |
| Modal | A standard confirmation or transactional dialog fits your content | Fixed header, body, and footer configured through props | No | Automatic, managed by the component |
| ComposedModal | The header, body, or footer needs custom composition or slotted content | Full, through `ModalHeader`, `ModalBody`, and `ModalFooter` | No | Automatic, same behavior as Modal |
| [Dialog](/components/Dialog) | You need a non-modal overlay, a return value, or a host for other portalled content | Full; only a slot, no built-in chrome | Yes, `show()`/`showModal()` | Native when `modal`, none otherwise |

Reach for Modal when props alone cover the layout, and ComposedModal when the header, body, or footer needs custom markup. Drop to Dialog for non-modal overlays or when you'd rather build the chrome yourself.

## Basic

Display a modal dialog with a header, content area, and footer. Use primary and secondary actions for confirmations or input. Neither button closes the modal automatically. Wire up `on:submit` and `on:click:button--secondary` to set `open` to `false` yourself; see [Events](#events).

<FileSource src="/framed/Modal/Modal" />

## Focus

Control how focus moves when the modal opens, and override the default target when needed.

### Focus behavior

When the modal opens, focus is set using the following priority:

1. The element matching `selectorPrimaryFocus` (default: `[data-modal-primary-focus]`)
2. The first input, textarea, or select (for transactional modals with form fields)
3. The primary action button (for confirmation modals), or the cancel button (for destructive modals with `danger={true}`)
4. The close button (for passive modals or modals without a primary button)

After closing the modal, focus is returned to the element that triggered the modal, or to `returnFocusTo` when it is set. See [return focus to another element](#return-focus-to-another-element).

The close button shows `iconDescription` in a tooltip on hover and focus. When the modal opens with focus on the close button, the tooltip stays closed until the next hover or focus. While the tooltip shows, <DocKbd label="Escape" /> hides it first. The next <DocKbd label="Escape" /> closes the modal.

### Custom focus

Use `selectorPrimaryFocus` to override the default and target a specific element when the automatic first-input focus is not desired. Set `selectorPrimaryFocus` to `null` to skip initial focus when you move focus yourself, for example in `on:transitionend`.

<FileSource src="/framed/Modal/ModalCustomFocus" />

### Return focus to another element

When the modal closes, focus returns to the element that opened it. Set `returnFocusTo` to an element, or a function returning one, to focus that element instead. A function runs once each time the modal closes. When it returns nothing in the page, focus goes back to the opener.

To keep the opener and cover only the case where it is gone, such as a row deleted from a list, return the opener while it is still connected:

```svelte
<Modal returnFocusTo={() => (opener.isConnected ? opener : heading)} />
```

In this example, Cancel returns focus to the row's delete button. Delete removes the row, so focus goes to the list's heading.

<FileSource src="/framed/Modal/ModalReturnFocusTo" />

### Custom overlays

`Modal` and `ComposedModal` already keep focus inside the dialog. For an overlay that does not build on them, call the `trapFocus` helper from a `keydown` handler. It is a helper, not an action: pass the `container` element and the keyboard `event`, and focus loops through the tabbable elements inside.

The helper always calls `event.preventDefault()`, so call it only when `event.key` is `"Tab"`. Calling it for other keys blocks their default behavior. Press <DocKbd label="Tab" /> or <DocKbd label="Shift+Tab" /> in the dialog to see focus loop.

<FileSource src="/framed/Modal/TrapFocusBasic" />

## Alert mode

Set `alert` to `true` to mark the modal as time-sensitive or requiring immediate attention. This changes the ARIA `role` from `"dialog"` to `"alertdialog"` (or `"alert"` when combined with `passiveModal`), which prompts assistive technology to announce the modal as soon as it opens. When not `passiveModal`, the body content is also linked with `aria-describedby` so screen readers include it in the announcement.

<FileSource src="/framed/Modal/ModalAlert" />

## Variants

Change the modal's tone and purpose.

### Danger

Display critical actions or destructive operations with the danger variant. This style emphasizes the severity of the action.

By default, the cancel button receives focus instead of the critical button to prevent accidental destructive actions.

<FileSource src="/framed/Modal/DangerModal" />

### Passive

Create a non-interactive modal for displaying information. This variant lacks action buttons and focuses on content presentation. Since there is no primary button, the close button will receive focus when the modal opens. A passive modal closes on an outside click; see [Outside click](#outside-click).

<FileSource src="/framed/Modal/PassiveModal" />

## Content

Customize the modal's heading, label, and body content.

### Build the content on first open

Set `lazy` to build the body and footer the first time the modal opens, then keep them. A closed modal is invisible but still laid out, so this matters on pages with several modals or heavy content: a closed modal holding a 20-field form drops from 131 nodes to 8. ComposedModal takes the same prop.

| Do | Why |
| --- | --- |
| Set `lazy` on modals most visitors never open. | Their content costs nothing until it's needed. |
| Leave it off when you bind to or read the content before the first open. | That content doesn't exist yet. |
| Leave it off when the content must be in server-rendered markup. | It isn't rendered until the modal opens. |

### Custom heading and label

Override the plain-text `modalHeading` and `modalLabel` with the `heading` and `labelChildren` slots when you need richer markup, such as a status tag next to the title.

<FileSource src="/framed/Modal/ModalCustomHeading" />

### With form submission

Connect the modal's primary button to a form with `formId`. This enables native form submission even though the button is outside the form element. Clicking the primary button or pressing <DocKbd label="Enter" /> will trigger the form's submit event.

<FileSource src="/framed/Modal/ModalWithForm" />

### Has scrolling content

Enable vertical scrolling for modals with lengthy content. This ensures all content remains accessible while maintaining a reasonable modal height.

<FileSource src="/framed/Modal/ModalScrollingContent" />

### Scrolling form

When `hasScrollingContent` is set, a gradient overlays the bottom of the body while more content remains below. Tabbing to a field near that edge scrolls it into view so it isn't hidden under the gradient. Use <DocKbd label="Tab" /> to move through the fields; the fade recedes once you reach the last field.

<FileSource src="/framed/Modal/ModalScrollingForm" />

### Full width

Set `fullWidth` to remove the modal body padding so content spans edge to edge. Use it for content that supplies its own layout, such as a table or fluid form.

<FileSource src="/framed/Modal/FullWidthModal" />

## AI label

Put an `AILabel` in the `decorator` slot to mark the modal's content as AI-generated. The label sits beside the close button, and the modal shows the AI surface.

<FileSource src="/framed/Modal/ModalAILabel" />

## Buttons

Configure the footer actions.

### Multiple secondary buttons

Add up to two secondary actions with `secondaryButtons`, which replaces the single secondary button text option. Each entry needs display text; set `kind` and `disabled` per button when actions should differ in weight or availability.

<FileSource src="/framed/Modal/3ButtonModal" />

### Custom footer with ActionSet

Modal builds its footer from `primaryButtonText` and `secondaryButtons` and has no footer slot. For a custom footer composed from `Button`s, use [ActionSet](/components/ActionSet) in [ComposedModal](/components/ComposedModal#custom-footer-with-actionset)'s `ModalFooter`.

### Button with icon

Enhance modal buttons with icons for better visual context and clarity.

<FileSource src="/framed/Modal/ModalButtonWithIcon" />

### Primary button loading

Set `primaryButtonLoading` while an async submit is in progress. The primary button shows an [InlineLoading](/components/InlineLoading) spinner, becomes non-interactive, and suppresses `submit` until loading finishes. The modal stays open.

<FileSource src="/framed/Modal/ModalPrimaryButtonLoading" />

### Loading status

Set `loadingStatus` to show the progress of the primary action in its button: `"active"` while the work runs, then `"finished"` or `"error"`. Any status other than `"inactive"` disables the footer buttons and suppresses `submit`. After `"finished"`, the modal dispatches `loading:success` when the [InlineLoading](/components/InlineLoading) success delay ends. Close the modal there.

`primaryButtonLoading` is the same as `"active"`, except that the secondary buttons stay enabled.

<FileSource src="/framed/Modal/ModalLoadingStatus" />

### Secondary button loading

Secondary buttons support their own, independent loading state, useful when a secondary action (such as "Save as draft") is itself async. For `secondaryButtons`, set `loading` (and optionally `loadingDescription`) on the entry; for `secondaryButtonText`, use `secondaryButtonLoading` and `secondaryButtonLoadingDescription`. A loading secondary button shows its own `InlineLoading` spinner and becomes non-interactive, independent of `primaryButtonLoading`.

<FileSource src="/framed/Modal/ModalSecondaryButtonLoading" />

## Stacking modals

Show more than one modal at a time.

### Multiple modals

Stack multiple modals for complex workflows. Each modal maintains its own state and focus management.

<FileSource src="/framed/Modal/ModalMultiple" />

### Nested

Nest a modal inside another modal's content to stack a confirmation dialog on top of it. Each modal tracks its own `open` state, and <DocKbd label="Escape" /> only closes the topmost (innermost) modal, leaving the modals underneath open. Each modal layers its own backdrop, so the page darkens further with each additional modal stacked on top.

Wrap the nested modal in [Portal](/components/Portal) so it renders outside the outer modal's DOM. The outer modal's container has its own transform and `overflow: hidden`, so an unportaled nested modal would be sized and clipped to that container instead of covering the full screen.

<FileSource src="/framed/Modal/ModalNested" />

## Portal and dropdowns

Render the modal, or components inside it, outside normal DOM boundaries.

### With portal

Wrap the modal in a portal to escape parent containers with `overflow: hidden` or z-index stacking contexts. This ensures the modal appears above all content and isn't clipped by parent boundaries.

<FileSource src="/framed/Portal/ModalPortal" />

### Modal with dropdowns

Components with menus, such as a combo box, dropdown, multi-select, date picker, or overflow menu, automatically render their menus in a floating portal when used inside a modal. The menus are positioned relative to their trigger and are not clipped by the modal's overflow or z-index stacking.

Set `portalMenu={false}` on these components to opt out. In this example, the modal itself is wrapped in a portal.

<FileSource src="/framed/Modal/ModalWithDropdowns" />

## Sizes

Set `size` to control modal width. The default is `md`.

### Extra-small

Use the extra-small size for compact notifications by setting `size` to `"xs"`. This is ideal for simple confirmations.

<FileSource src="/framed/Modal/ModalExtraSmall" />

### Small

Use the small size for simple confirmations by setting `size` to `"sm"`.

<FileSource src="/framed/Modal/ModalSmall" />

### Large

Use the large size for complex content by setting `size` to `"lg"`.

<FileSource src="/framed/Modal/ModalLarge" />

## Closing

Control how the modal can be dismissed.

### Prevent default

The modal dispatches a cancelable `close` event. Call `e.preventDefault()` to keep the modal open. The event includes a `trigger` property indicating what triggered the close attempt: `"escape-key"` (<DocKbd label="Escape" />), `"outside-click"`, `"close-button"`, or `"programmatic"` (the `open` prop was set to `false` from outside the component, for example through `bind:open`, rather than through one of the modal's own dismiss controls).

<FileSource src="/framed/Modal/ModalPreventClose" />

### Outside click

A modal with actions stays open when the user clicks outside it, so the user has to choose an action. A passive modal closes. This matches Carbon v11.

Set `preventCloseOnClickOutside` to `true` to keep a passive modal open, for example while it shows a value the user must copy. Set it to `false` to close a modal with actions on an outside click. Carbon advises against this, since the user can lose their input.

<FileSource src="/framed/Modal/ModalPreventOutsideClick" />

### Hide close button

Set `hideCloseButton` to `true` to remove the header close button. Use this for forced-choice dialogs such as auth walls or terms acceptance. Always provide an alternative dismiss path, typically footer actions. A modal with actions already stays open on an outside click. <DocKbd label="Escape" /> still closes the modal unless you cancel the `close` event.

<FileSource src="/framed/Modal/ModalHideCloseButton" />

## Events

Modal dispatches events for its lifecycle and button interactions. Only the close button, <DocKbd label="Escape" />, and an outside click on a passive modal close the modal automatically. See [Closing](#closing) above. Every other action leaves `open` untouched; handle the event and set `open` to `false` yourself when the action should dismiss the dialog.

### Open

Listen for `on:open` to know when `open` becomes `true`. It fires before the modal is visible and before focus moves into it. To run code after focus has moved, listen for `on:transitionend` and check `event.detail.open`.

```svelte
<Modal bind:open on:open={() => console.log("opened")}>
```

### Submit and button clicks

The primary button dispatches both `submit` and `click:button--primary` when clicked. Secondary buttons dispatch `click:button--secondary` with the button's `text`.

```svelte
<Modal
  bind:open
  primaryButtonText="Confirm"
  secondaryButtonText="Cancel"
  on:click:button--secondary={() => (open = false)}
  on:submit={() => (open = false)}
>
```

When `shouldSubmitOnEnter` is `true` (the default), pressing <DocKbd label="Enter" /> also dispatches `submit` and `click:button--primary`, unless focus is on a button, link, textarea, select, or contenteditable element. Set `shouldSubmitOnEnter` to `false` to disable this.

### Transition end

Listen for `on:transitionend` to know when the modal's open or close animation finishes. `event.detail.open` reflects the modal's state at the end of the transition.

```svelte
<Modal
  bind:open
  on:transitionend={(e) => console.log("open:", e.detail.open)}
>
```
