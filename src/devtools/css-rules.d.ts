/** Whose css it is, or `null` for a `style` attribute. */
export type Owner = "app" | "carbon" | null;

export type Rule = {
  selector: string;
  subject: string;
  style: CSSStyleDeclaration;
  layer: number;
  order: number;
  owner: Owner;
  weight?: number;
};

export type RuleSet = {
  rules: Map<string, Rule[]>;
  matched: Map<Element, Map<string, Rule[]>>;
  unread: number;
};

export type Declaration = {
  selector: string;
  property: string;
  text: string;
  owner: Owner;
};

/** Split at the commas that are outside brackets. */
export function splitList(text: string): string[];

/** The specificity of one selector as a number, with room for 1000 of each kind. */
export function specificity(selector: string): number;

/** Every style rule that applies to the page now. */
export function currentRules(): RuleSet;

/** What the page's css declares for any of `properties` on an element, the strongest first. */
export function declarations(
  set: RuleSet,
  element: Element,
  pseudo: string | null,
  properties: string[],
): Declaration[];

/** Replace each `var()` with what `resolve` gives for its name, or with its fallback. */
export function substitute(
  text: string,
  resolve: (name: string) => string | null | undefined,
): string;

/** What `text`, declared for `property`, gives for one longhand. */
export function longhandOf(
  longhand: string,
  property: string,
  text: string,
): string;

export function oneLine(selector: string): string;
