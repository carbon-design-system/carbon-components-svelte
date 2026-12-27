import type { CarbonTheme, CarbonToken } from "./Theme.svelte.js";

/**
 * A theme token: the name of a Carbon token, or a `--ccs-*` custom property
 * with its whole name.
 */
export type ThemeToken = CarbonToken | `--ccs-${string}`;

export type ThemeTokens = Partial<Record<ThemeToken, string>>;

/** A radius: a number of pixels, or a `border-radius` such as `"0 14px"`. */
type Radius = number | string;

export interface ThemeCorners {
  /**
   * Buttons, fields and code snippets. With several radii, a button has the
   * largest at every corner.
   */
  control?: Radius;
  /** Tiles, cards, tables, notifications and modals. */
  container?: Radius;
  /** Buttons, when theirs differ from `control`. It can have several radii. */
  button?: Radius;
  /** Menus, calendars, tooltips and popovers. */
  overlay?: Radius;
  /** Content switchers, inline code, keys and search tokens. */
  small?: Radius;
  /** Checkboxes. */
  mark?: Radius;
  /** Tags. */
  tag?: Radius;
  /** A `corner-shape` such as `"bevel"`. Chrome and Edge only. */
  shape?: string;
}

export interface ThemeSize {
  /** Height in pixels of `xs`, `sm`, `md`, `lg` and `xl`. */
  sizes?: [xs: number, sm: number, md: number, lg: number, xl: number];
  /** Space in pixels beside the text of a field, button, tab or tile. */
  pad?: number;
  /** Height in pixels of `Header`. */
  header?: number;
  /** Size in pixels of a radio button. A checkbox is 2px smaller. */
  mark?: number;
}

export interface ThemeTable {
  /** Around the table: a color for a line of 1px, or a `border`. */
  edge?: string;
  /** Color of the line between rows. */
  line?: string;
  /** Space in pixels beside the text of a cell. */
  pad?: number;
}

export interface ThemeChart {
  /** Corners of a bar. */
  radius?: Radius;
  /**
   * A color for a line of 1px, or a `border`. `currentcolor` is the color of
   * the bar.
   */
  edge?: string;
  /** A `box-shadow`. */
  shadow?: string;
  /** A `background-image` over the color of the bar. */
  sheen?: string;
}

export type ThemeTagColor =
  | "red"
  | "magenta"
  | "purple"
  | "blue"
  | "cyan"
  | "teal"
  | "green"
  | "gray"
  | "cool-gray"
  | "warm-gray";

export interface ThemeTags extends Partial<
  Record<ThemeTagColor, { fill?: string; text?: string }>
> {
  /** A `box-shadow`, such as `"inset 0 0 0 1px currentcolor"`. */
  edge?: string;
}

export interface ThemeSwitcher {
  /** Color of the selected switch. */
  selected?: string;
  /** Color of its text. */
  text?: string;
  /** Color of the line around the switches and between them. */
  line?: string;
}

export interface ThemeFont {
  /** Font of the page, dates and times: one name, or a `font-family` list. */
  sans?: string;
  /** Font of headings and large numbers. */
  heading?: string;
  /** Font of code. */
  mono?: string;
  /** Weight of the label of a button. */
  weight?: number;
}

export interface ThemeSurface {
  /** A `background`, such as a color or a gradient. */
  fill?: string;
  /** A color for a line of 1px, or a `border`. */
  edge?: string;
  /** A `box-shadow`. */
  shadow?: string;
}

export interface ThemeTextSurface extends ThemeSurface {
  /** Color of the text and icons on the fill. */
  text?: string;
}

/** The options of `createTheme` that change the shape and not the colors. */
export interface ThemeWords {
  /**
   * Corners: `"soft"` is 4px, `"round"` 8px and 12px, `"pill"` 20px, and
   * `"cut"` takes them off at an angle where the browser can. Over 4px,
   * `filled` fields become `outlined`, since a line below can't follow the
   * corner, and tiles and the buttons of a footer or toolbar get room.
   * @default "square"
   */
  corners?: "square" | "soft" | "round" | "pill" | "cut" | ThemeCorners;
  /**
   * Height of controls and the space beside their text: `"compact"` is 24px
   * to 56px, `"usual"` 24px to 64px, `"roomy"` 32px to 72px.
   * @default "usual"
   */
  size?: "usual" | "compact" | "roomy" | ThemeSize;
  /**
   * A fill with a line below, a line around, or only the line below.
   * @default "filled"
   */
  fields?: "filled" | "outlined" | "underlined";
  /**
   * The label at the start and the icon in the far corner, both centered, or
   * centered with the icon in front.
   * @default "spread"
   */
  buttons?: "spread" | "centered" | "icon-first";
  /**
   * What sets a tile, card or table apart: its fill, nothing but the fill
   * and menus without a shadow, lines, or lines and a shadow.
   * @default "filled"
   */
  depth?: "filled" | "flat" | "lines" | "raised";
  /**
   * The rows of a table with lines between them, or `"open"`: no lines, and
   * no edge around the table.
   * @default "lines"
   */
  table?: "lines" | "open" | ThemeTable;
  /**
   * The bars of a chart: flat, or with corners, an edge, a shadow and a
   * sheen.
   * @default "flat"
   */
  chart?: "flat" | ThemeChart;
  /**
   * A line under the open tab, or a fill behind it.
   * @default "line"
   */
  tabs?: "line" | "fill";
  /**
   * The selected switch of a `ContentSwitcher` in the inverse color, or in
   * the color of `mark`.
   * @default "inverse"
   */
  switcher?: "inverse" | "brand" | ThemeSwitcher;
  /**
   * A checked checkbox, radio button and toggle in Carbon's colors, or in
   * the color of `mark`.
   * @default "neutral"
   */
  choices?: "neutral" | "brand";
  /**
   * Tags with a fill, or with a line in the color of their text as well. An
   * object sets the line and the colors.
   * @default "filled"
   */
  tags?: "filled" | "outlined" | ThemeTags;
  /**
   * `Header` in the color of the page, of the brand, or dark.
   * @default "page"
   */
  header?: "page" | "brand" | "dark";
  /**
   * Carbon's durations, longer and softer ones, or no motion.
   * @default "quick"
   */
  motion?: "quick" | "soft" | "none";
  /** Fonts. Load them yourself. `sans` sets letter spacing to 0. */
  font?: ThemeFont;
  /**
   * Space in pixels between the tiles of a group or grid. Over 0, each has
   * an edge of its own. Corners over 4px set it to 8px.
   */
  gap?: number;
  /**
   * What surfaces are made of: a fill, or a fill, an edge and a shadow. A
   * selected panel and the second button also take the color of their text.
   */
  surfaces?: Partial<
    Record<"page" | "bar" | "panel" | "button-primary", string | ThemeSurface> &
      Record<"selected" | "button-secondary", string | ThemeTextSurface>
  >;
}

export interface CreateThemeOptions extends ThemeWords {
  /**
   * Base theme the tokens are for. Dark themes pair lighter link and
   * interactive colors with the brand.
   * @default "white"
   */
  theme?: CarbonTheme;
  /** Brand color as `#rgb` or `#rrggbb`. It becomes `button-primary`. */
  brand: string;
  /**
   * Color of what stands on the page, as `#rgb` or `#rrggbb`: links,
   * interactive borders and icons, tertiary buttons, and focus. Set it when
   * the brand is too light to read on the page.
   * By default, these are derived from `brand`.
   */
  mark?: string;
  /**
   * Color that tints the grays, as `#rgb` or `#rrggbb`. Every gray of the
   * base theme takes its hue and keeps its own luminance, so the contrast
   * stays. White and black don't change.
   */
  neutral?: string;
  /**
   * Tokens to set as given. They win over derived tokens and over every
   * other option; set one to `undefined` to keep the base theme's value.
   */
  tokens?: ThemeTokens;
}

export interface ContrastWarning {
  /** Text or indicator token, for example `"text-on-color"`. */
  foreground: ThemeToken;
  /** Token behind it, for example `"button-primary"`. */
  background: ThemeToken;
  /** Contrast ratio, rounded down to two decimals. */
  ratio: number;
  /** WCAG AA minimum: 4.5 for text, 3 for focus. */
  minimum: number;
  /** Sentence naming both tokens, their values, and the ratios. */
  message: string;
  size?: undefined;
  height?: undefined;
}

export interface SizeWarning {
  /** Size token, for example `"size-xsmall"`. */
  size: CarbonToken;
  /** Its height in pixels. */
  height: number;
  /** WCAG AA minimum of a target: 24px. */
  minimum: number;
  /** Sentence naming the token, its value, and the minimum. */
  message: string;
  foreground?: undefined;
  background?: undefined;
  ratio?: undefined;
}

export type ThemeWarning = ContrastWarning | SizeWarning;

export interface CreateThemeResult {
  /** The base theme. Pass it to `Theme` with `tokens`. */
  theme: CarbonTheme;
  /** Derived tokens and overrides, for `Theme`'s `tokens` or `themeScript`. */
  tokens: ThemeTokens;
  /** Pairs and sizes below WCAG AA. Empty when every check passes. */
  warnings: ThemeWarning[];
  /**
   * The tokens as a CSS rule of custom properties, with the
   * `--cds-viz-{name}` chart colors that follow them. The default
   * selector, `:root[theme="{theme}"]`, applies only while the base theme is
   * active. Load the rule after `all.css`.
   */
  css(selector?: string): string;
}

/**
 * Build theme tokens from a brand color. The brand becomes `button-primary`,
 * and the tokens Carbon pairs with it (hover and active states, interactive
 * borders, focus, links, `background-brand`) are derived the way Carbon
 * derives them from blue 60 for the base `theme`. A Carbon palette color
 * uses Carbon's own steps; any other color keeps its hue and matches the
 * luminance of Carbon's steps, so contrast carries over.
 *
 * On a brand too light for white text, `button-primary-text` is dark.
 *
 * `warnings` lists pairs below WCAG AA: the primary button's text on its
 * fill, and `link-primary`, `text-secondary`, `text-helper`,
 * `text-placeholder`, `text-error` (4.5:1), `border-strong`, `interactive`
 * and `focus` (3:1) on `background`, `layer` and `field`. Text on a gradient
 * of `surfaces` is checked against each of its colors, and a control has to
 * be 24px. Throws a `TypeError` for an unknown theme or word, or a brand that
 * is not a hex color.
 *
 * One word each for `corners`, `size`, `fields`, `buttons`, `depth`, `table`,
 * `chart`, `tabs`, `header` and `motion` sets the `--ccs-*` properties that
 * go together.
 *
 * @example
 * const { tokens, warnings } = createTheme({ theme: "g100", brand: "#d02670" });
 * // <Theme theme="g100" {tokens} />
 */
export function createTheme(options: CreateThemeOptions): CreateThemeResult;
