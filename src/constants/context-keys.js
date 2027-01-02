// @ts-check

// Context keys read by components outside the family that sets them.
// Family-local keys (e.g. "carbon:Tabs") stay inline next to their use.

/** Set by `FluidForm`; read by form fields to opt into fluid styles. */
export const FORM_CONTEXT_KEY = "carbon:Form";

/**
 * Set by `Form`, `InputGroup` and `Toolbar`; read by form fields and their
 * skeletons to inherit `size` when their own `size` is unset. A popover or a
 * dialog sets it back to the size of the `Form`.
 */
export const FORM_SIZE_CONTEXT_KEY = "carbon:FormSize";

/**
 * Set by `Form` and `InputGroup`, not by `Toolbar`, whose styles size its
 * buttons; read by buttons and button groups to match the fields beside them.
 */
export const FORM_BUTTON_SIZE_CONTEXT_KEY = "carbon:FormButtonSize";

/**
 * Set by `FormItem` and `FormGroup`; read by `FormLabel`,
 * `FormHelperText`, and `FormRequirement` to derive ids from the item's
 * control or the group's fieldset.
 */
export const FORM_ITEM_CONTEXT_KEY = "carbon:FormItem";

/**
 * Set by `HeaderGlobalAction`; written by the `BadgeIndicator` in its `badge`
 * slot, so `HeaderUtilities` can show it when the action is in the "More"
 * menu. Holds a writable store of the count and the kind.
 */
export const HEADER_BADGE_CONTEXT_KEY = "carbon:HeaderBadge";

/** Set by `Modal` and `ComposedModal`; read by overlays inside them. */
export const MODAL_CONTEXT_KEY = "carbon:Modal";

/**
 * Set by `Content`, which is the page's `<main>`; read by components that
 * are the main landmark of a page without one.
 */
export const CONTENT_CONTEXT_KEY = "carbon:Content";

/**
 * Set by `Layer`, and by `Modal`, `ComposedModal`, and `ModalBody`, which
 * start their own layers; read by `Layer`. Holds a readable store of the
 * level a child `Layer` sits at.
 */
export const LAYER_CONTEXT_KEY = "carbon:Layer";

/**
 * Set by `LayoutDirection` to a readable store of its `dir`; read through
 * `getLayoutDirection` by components that need the writing direction,
 * and by portals so content they move out of the subtree keeps it.
 */
export const LAYOUT_DIRECTION_CONTEXT_KEY = "carbon:LayoutDirection";

/**
 * Set by `ProfileMenu` and `HeaderSwitcher`; read by `ProfileMenuItem`
 * so items register with either parent.
 */
export const PROFILE_MENU_CONTEXT_KEY = "carbon:ProfileMenu";

/**
 * Set by fields that render a `decorator` slot; read by `AILabel` to size
 * itself for the field and report its state back.
 */
export const AI_LABEL_HOST_CONTEXT_KEY = "carbon:AILabelHost";

/**
 * Set by `ThemeZone` to a readable store of its theme; read by portals so
 * content they move out of the zone keeps its theme.
 */
export const THEME_ZONE_CONTEXT_KEY = "carbon:ThemeZone";

/**
 * Set by `ComboButton` to a readable store of its button group; read by a
 * root `Menu`, which places itself against the group. Focus still returns
 * to the menu's `anchor`, the trigger.
 */
export const MENU_PLACEMENT_CONTEXT_KEY = "carbon:MenuPlacement";

/**
 * Set by `MenuButton` and `ComboButton` to a writable store of the arrow
 * key that opened their `Menu`, or `null`; read by a root `Menu` to focus
 * its first or last item.
 */
export const MENU_OPEN_CONTEXT_KEY = "carbon:MenuOpenKey";

/**
 * Set by `setTranslateContext`; read by every component with a
 * `translateWithId` prop, when the prop is not passed.
 */
export const TRANSLATE_CONTEXT_KEY = "carbon:translate";

/**
 * Set by `setIconContext`; read by every component that draws a built-in
 * icon.
 */
export const ICON_CONTEXT_KEY = "carbon:icons";

/**
 * Set by `setLocaleContext` to a readable store; read by every component
 * with a `locale`, `timeZone` or `firstDayOfWeek` prop, when the prop is not
 * passed.
 */
export const LOCALE_CONTEXT_KEY = "carbon:locale";

/**
 * Set by `Figure` to a store with the id of its title; read by a table
 * without a title of its own, for its name.
 */
export const FIGURE_CONTEXT_KEY = "carbon:Figure";

/**
 * Set by `ShortcutProvider` to its scope; read by nested providers, which
 * join the same registry, and by `ShortcutHelp`, which lists it.
 */
export const SHORTCUT_CONTEXT_KEY = "carbon:Shortcut";

/**
 * Set by `FileTree` to whether it has a `menu` slot; read by `TreeView`,
 * which can't tell from a slot that is passed on.
 */
export const TREE_MENU_CONTEXT_KEY = "carbon:TreeMenu";

/**
 * Set by `DateTimePicker`; read by `DatePickerInput` and `TimePicker`, which
 * hand it their errors and leave the message to it.
 */
export const DATE_TIME_CONTEXT_KEY = "carbon:DateTimePicker";
