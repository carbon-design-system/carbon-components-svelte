/** The square size of a button, and of the "More" trigger, in pixels. */
export const ACTION_BAR_SIZE_PX: Readonly<
  Record<"xs" | "sm" | "md" | "lg", number>
>;

/** Room for the padding, three letters and an ellipsis, in pixels. */
export const ACTION_BAR_LEAST_TEXT_PX: 72;

/** Room for the icon of a field, or the chevron of a list, in pixels. */
export const ACTION_BAR_LEAST_FIELD_PX: 64;

/** `Button` size for a bar size. */
export const BUTTON_SIZE_BY_ACTION_BAR_SIZE: Readonly<{
  xs: "xs";
  sm: "small";
  md: "field";
  lg: "default";
}>;
