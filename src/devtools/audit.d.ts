export type AuditCheck =
  "contrast" | "target" | "overflow" | "spacing" | "type" | "color";

export type AuditFinding = {
  check: AuditCheck;
  /**
   * - `"error"`: text, a target or a page that somebody can't use.
   * - `"warning"`: cut text, or a value that isn't from Carbon's tokens.
   * - `"info"`: a warning in the library's own parts, with `carbon`.
   */
  severity: "error" | "warning" | "info";
  /** Not enumerable, so that the finding works with `JSON.stringify`. */
  readonly element: Element;
  /** A selector that finds only this element. */
  selector: string;
  message: string;
  /** What the page has, such as `"13px"` or `"3.03:1"`. */
  value: string;
  /** What it should have, such as `"12px"` or `"4.5:1"`. */
  expected: string;
  /** The token that fits, without `--cds-`, or `null`. */
  token: string | null;
  /** The line of css to use instead, or `null` if there isn't exactly one. */
  fix: string | null;
  /** The selector of the css rule to change, `[style]` for a `style` attribute, or `null`. */
  rule: string | null;
  /** For `target`, the selector of the other target that is too close. */
  related: string | null;
  /** How many elements have this finding from the same css rule. `element` is the first. */
  count: number;
};

export type AuditSkipped = {
  /** The checks that say nothing about it. */
  checks: AuditCheck[];
  /**
   * - `"picture"`: text on a picture or a gradient.
   * - `"opacity"`: text that is faded.
   * - `"stylesheet"`: stylesheets of another origin, which a script can't read.
   * - `"forced-colors"`: the colors are the system's now.
   * - `"shadow"`: elements with a shadow root, for what is in it.
   * - `"frame"`: pages in a frame.
   */
  reason:
    "picture" | "opacity" | "stylesheet" | "forced-colors" | "shadow" | "frame";
  count: number;
};

export type AuditOptions = {
  /**
   * The checks to run.
   * @default all of them
   */
  checks?: readonly AuditCheck[];
  /**
   * The part of the page to check.
   * @default document.body
   */
  scope?: Element;
  /** Leave out the elements that match this selector, and what is in them. */
  ignore?: string;
  /**
   * Check the library's own parts too.
   * @default false
   */
  carbon?: boolean;
  /**
   * The smallest size of a target, in pixels.
   * @default 24
   */
  targetSize?: number;
};

/**
 * Checks the page as it is now, and returns what it finds as data: errors
 * first, each group in the order of the page.
 */
export function audit(options?: AuditOptions): {
  findings: AuditFinding[];
  notChecked: AuditSkipped[];
};
