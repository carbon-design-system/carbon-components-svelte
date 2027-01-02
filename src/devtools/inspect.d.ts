export type InspectedValue = {
  /** The computed value: a length in pixels, or a color as `#rrggbb` or `rgba()`. */
  value: string;
  /** The token that the css uses, without `--cds-`, or `null`. */
  token: string | null;
  /**
   * - `"token"`: the css uses `token`.
   * - `"value"`: the css has the value of a token, which `nearest` names.
   * - `"none"`: no token has this value.
   */
  source: "token" | "value" | "none";
  /**
   * The closest token and its value here, if the css doesn't use one. `null`
   * for a length up to 1px and for a color mixed from a token.
   */
  nearest: { token: string; value: string } | null;
  /** The selector of the css rule that sets it, `[style]` for a `style` attribute, or `null`. */
  rule: string | null;
};

export type InspectedSides = {
  top: InspectedValue;
  right: InspectedValue;
  bottom: InspectedValue;
  left: InspectedValue;
};

export type InspectedBorder = {
  top: InspectedValue | null;
  right: InspectedValue | null;
  bottom: InspectedValue | null;
  left: InspectedValue | null;
};

/** `value` is the size and the line height, such as `14px/20px`. */
export type InspectedType = InspectedValue & {
  size: number;
  /** `null` for a normal line height. */
  lineHeight: number | null;
  weight: number;
};

export type InspectedElement = {
  /** A selector that finds only this element. */
  selector: string;
  /** Who styles the element: the app, or a component of the library. */
  owner: "app" | "carbon";
  /** In the window, as `getBoundingClientRect()` gives it. */
  rect: { x: number; y: number; width: number; height: number };
  margin: InspectedSides;
  padding: InspectedSides;
  /** For a flex or grid container. */
  gap: { row: InspectedValue; column: InspectedValue } | null;
  /** For an element with text of its own, as `color` and `contrast`. */
  type: InspectedType | null;
  color: InspectedValue | null;
  /** The color behind the element, or `null` if there is none or if a picture or a gradient is part of it. */
  background:
    | (InspectedValue & {
        /** The selector of the element that has the background. */
        from: string;
      })
    | null;
  /** The colors of the sides that have a line. */
  border: InspectedBorder | null;
  /**
   * By WCAG AA. `null` if the color behind the text isn't known, if the text is
   * transparent or faded with `opacity`, and for a disabled control, which WCAG
   * exempts.
   */
  contrast: { ratio: number; needed: number; passes: boolean } | null;
};

/**
 * What an element looks like, in Carbon's tokens: spacing, type, colors and
 * contrast, as data.
 */
export function inspect(element: Element): InspectedElement;
