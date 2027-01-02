// @ts-check

/**
 * @typedef {{ selector: string; subject: string; needs: string[]; style: CSSStyleDeclaration; layer: number; order: number; owner: Owner; weight?: number }} Rule
 * @typedef {{ rules: Map<string, Rule[]>; possible: Map<string, Rule[]>; matched: Map<Element, Map<string, Rule[]>>; unread: number }} RuleSet
 * @typedef {"app" | "carbon" | null} Owner whose css it is, or `null` for a `style` attribute
 * @typedef {{ selector: string; property: string; text: string; owner: Owner }} Declaration
 */

const SPLIT_SPACE = /\s+/;
const COMBINATOR = /[\s>+~]/;
const KEY = /(\.[^.#:]+)|(#[^.#:]+)|^([^.#:*]+)/;
const ATTRIBUTE = /\[[^\]]*\]/g;
const CLASS = /\.(?:\\.|[\w-])+/g;
// Components, and the colors of `css/syntax.css`.
const LIBRARY = /^\.(?:bx--|tok-)/;
const PSEUDO_ELEMENT = /::[\w-]+$/;
const PSEUDO_CLASS_WITH_LIST = /^:(?:is|not|has|matches|-webkit-any)$/;
const SPECIFICITY_PART =
  /(?<id>#(?:\\.|[\w-]|[^\0-\x7f])+)|(?<attribute>\[[^\]]*\])|(?<klass>\.(?:\\.|[\w-]|[^\0-\x7f])+)|(?<element>::[\w-]+|:(?:before|after|first-line|first-letter)\b)|(?<pseudo>:[\w-]+)|(?<tag>(?:\\.|[\w-]|[^\0-\x7f])+)|(?<open>\()/gu;

/**
 * The index after the bracket that closes the one at `start`.
 * @param {string} text
 * @param {number} start
 */
function closing(text, start) {
  let depth = 0;
  for (let i = start; i < text.length; i++) {
    if (text[i] === "\\") i++;
    else if (text[i] === "(") depth++;
    else if (text[i] === ")" && --depth === 0) return i + 1;
  }
  return text.length;
}

/**
 * Split at the commas that are outside brackets.
 * @param {string} text
 */
export function splitList(text) {
  /** @type {string[]} */
  const parts = [];
  let depth = 0;
  let from = 0;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === "\\") i++;
    else if (char === "(" || char === "[") depth++;
    else if (char === ")" || char === "]") depth--;
    else if (char === "," && depth === 0) {
      parts.push(text.slice(from, i).trim());
      from = i + 1;
    }
  }
  parts.push(text.slice(from).trim());
  return parts;
}

/**
 * The specificity of one selector as a number, with room for 1000 of each
 * kind.
 * @param {string} selector
 * @returns {number}
 */
export function specificity(selector) {
  let total = 0;
  let previous = "";
  SPECIFICITY_PART.lastIndex = 0;
  const part = new RegExp(SPECIFICITY_PART);
  for (let match = part.exec(selector); match; match = part.exec(selector)) {
    const { id, attribute, klass, element, pseudo, tag, open } =
      /** @type {Record<string, string | undefined>} */ (match.groups);
    if (open) {
      const end = closing(selector, match.index);
      if (PSEUDO_CLASS_WITH_LIST.test(previous)) {
        const list = splitList(selector.slice(match.index + 1, end - 1));
        // The list counts as its strongest entry, and the name as nothing.
        total += Math.max(...list.map(specificity)) - 1000;
      } else if (previous === ":where") total -= 1000;
      part.lastIndex = end;
    } else if (id) total += 1_000_000;
    else if (attribute || klass || pseudo) total += 1000;
    else if (element || tag) total += 1;
    previous = pseudo ?? "";
  }
  return total;
}

/** @type {{ state: unknown[]; media: Map<string, boolean>; set: RuleSet } | null} */
let last = null;

/**
 * What tells that the rules of a stylesheet are others now.
 * @param {CSSStyleSheet} sheet
 */
function stateOf(sheet) {
  if (sheet.disabled) return [sheet, null, 0];
  try {
    return [sheet, sheet.cssRules[0], sheet.cssRules.length];
  } catch {
    return [sheet, null, 0];
  }
}

/**
 * The rules, read again only if a stylesheet came, went or has other rules,
 * or if a media query has another answer.
 * @returns {RuleSet}
 */
export function currentRules() {
  const sheets = [
    ...document.styleSheets,
    ...(document.adoptedStyleSheets ?? []),
  ];
  const state = sheets.flatMap(stateOf);
  if (
    !last ||
    state.length !== last.state.length ||
    state.some((part, i) => part !== last?.state[i]) ||
    [...last.media].some(([text, was]) => matchMedia(text).matches !== was)
  ) {
    const media = new Map();
    last = { state, media, set: readRules(sheets, media) };
  }
  // What an element matches changes with its classes.
  return { ...last.set, possible: new Map(), matched: new Map() };
}

/**
 * The classes that the page must have for a selector to match anything.
 * @param {string} selector
 */
function neededClasses(selector) {
  let outside = "";
  for (let i = 0; i < selector.length; i++) {
    if (selector[i] === "(") i = closing(selector, i) - 1;
    else outside += selector[i];
  }
  return (outside.replace(ATTRIBUTE, "").match(CLASS) ?? [])
    .filter((name) => !name.includes("\\"))
    .map((name) => name.slice(1));
}

/**
 * The rules with a key. One without a class or an id is asked for every
 * element, so those that can't match anything on this page are left out.
 * @param {RuleSet} set
 * @param {string} key
 * @returns {Rule[]}
 */
function rulesWith(set, key) {
  const rules = set.rules.get(key) ?? [];
  if (key.includes(".") || key.includes("#")) return rules;
  const known = set.possible.get(key);
  if (known) return known;
  const possible = rules.filter(({ needs }) =>
    needs.every((name) => document.getElementsByClassName(name)[0]),
  );
  set.possible.set(key, possible);
  return possible;
}

/**
 * @param {string} text
 * @param {Map<string, boolean>} media the answers so far
 */
function matchesMedia(text, media) {
  const known = media.get(text);
  if (known !== undefined) return known;
  const { matches } = matchMedia(text);
  media.set(text, matches);
  return matches;
}

/**
 * @param {CSSRule} rule
 * @param {Map<string, boolean>} queries
 */
function applies(rule, queries) {
  const { media, conditionText } =
    /** @type {CSSMediaRule & CSSSupportsRule} */ (rule);
  if (media) return !media.mediaText || matchesMedia(media.mediaText, queries);
  // A container query can't be asked from here. Its declarations are only
  // used when they give the computed value.
  if (rule.constructor.name === "CSSSupportsRule") {
    return CSS.supports(conditionText);
  }
  return (
    rule.constructor.name !== "CSSKeyframesRule" &&
    rule.constructor.name !== "CSSStartingStyleRule"
  );
}

/**
 * Whether most rules of a stylesheet are the library's.
 * @param {CSSRuleList} rules
 */
function isCarbonSheet(rules) {
  let count = 0;
  for (const rule of rules) {
    const { selectorText } = /** @type {CSSStyleRule} */ (rule);
    if (selectorText?.includes(".bx--")) count++;
  }
  return count > rules.length / 2;
}

/**
 * Every style rule that applies to the page now, by the class, id or tag it
 * needs. `unread` counts the stylesheets of another origin, which a script
 * can't read.
 * @param {CSSStyleSheet[]} sheets
 * @param {Map<string, boolean>} queries
 * @returns {RuleSet}
 */
function readRules(sheets, queries) {
  /** @type {Map<string, Rule[]>} */
  const rules = new Map();
  let order = 0;
  let unread = 0;
  /** Whose a rule without a class is. @type {Owner} */
  let sheetOwner = "app";
  /** @type {string[]} */
  const layers = [];

  /** @param {string} name */
  function layerIndex(name) {
    if (!layers.includes(name)) layers.push(name);
    return layers.indexOf(name);
  }

  /**
   * @param {string} list
   * @param {CSSStyleDeclaration} style
   * @param {number} layer
   */
  function add(list, style, layer) {
    for (const selector of splitList(list)) {
      const pseudo = PSEUDO_ELEMENT.exec(selector)?.[0] ?? "";
      let subject = selector.slice(0, selector.length - pseudo.length);
      if (!subject || COMBINATOR.test(subject.at(-1) ?? "")) subject += "*";
      const key = pseudo + keyOf(subject);
      const classes = selector.match(CLASS);
      /** @type {Owner} */
      let owner = sheetOwner;
      if (classes) {
        const own = classes.every((name) => LIBRARY.test(name));
        owner = own ? "carbon" : "app";
      }
      const rule = {
        selector,
        subject,
        needs: neededClasses(subject),
        style,
        layer,
        order: order++,
        owner,
      };
      const same = rules.get(key);
      if (same) same.push(rule);
      else rules.set(key, [rule]);
    }
  }

  /**
   * @param {CSSStyleSheet} sheet
   * @param {string} layer
   */
  function readSheet(sheet, layer) {
    if (sheet.disabled) return;
    const media = sheet.media?.mediaText;
    if (media && !matchesMedia(media, queries)) return;
    try {
      sheetOwner = isCarbonSheet(sheet.cssRules) ? "carbon" : "app";
      read(sheet.cssRules, layer, "");
    } catch {
      unread++;
    }
  }

  /**
   * @param {CSSRuleList} list
   * @param {string} layer
   * @param {string} parent
   */
  function read(list, layer, parent) {
    for (const rule of list) {
      const { selectorText, style, cssRules, styleSheet, name, nameList } =
        /** @type {any} */ (rule);
      if (nameList) {
        for (const each of nameList) layerIndex(joinLayer(layer, each));
        continue;
      }
      if (!applies(rule, queries)) continue;
      if (styleSheet) {
        const { layerName } = /** @type {any} */ (rule);
        readSheet(
          styleSheet,
          layerName == null ? layer : joinLayer(layer, layerName),
        );
        continue;
      }
      let selector = parent;
      if (selectorText) {
        selector = parent ? nest(selectorText, parent) : selectorText;
      }
      const inner =
        rule.constructor.name === "CSSLayerBlockRule"
          ? joinLayer(layer, name)
          : layer;
      if (style && selector) {
        // Css without a layer is stronger than any layer.
        add(selector, style, inner ? layerIndex(inner) : 1e6);
      }
      if (cssRules?.length) read(cssRules, inner, selector);
    }
  }

  for (const sheet of sheets) readSheet(sheet, "");
  return { rules, possible: new Map(), matched: new Map(), unread };
}

/**
 * @param {string} parent
 * @param {string} name
 */
function joinLayer(parent, name) {
  const own = name || "(anonymous)";
  return parent ? `${parent}.${own}` : own;
}

/**
 * @param {string} selector
 * @param {string} parent
 */
function nest(selector, parent) {
  return splitList(selector)
    .map((part) =>
      part.includes("&")
        ? part.replaceAll("&", `:is(${parent})`)
        : `:is(${parent}) ${part}`,
    )
    .join(", ");
}

/**
 * One of the classes, ids or tags that an element needs to match a selector,
 * read from the part after its last combinator.
 * @param {string} subject
 */
function keyOf(subject) {
  let depth = 0;
  let start = 0;
  let own = "";
  for (let i = 0; i < subject.length; i++) {
    const char = subject[i];
    if (char === "\\") {
      if (depth === 0) own += subject.slice(i, i + 2);
      i++;
    } else if (char === "(" || char === "[") depth++;
    else if (char === ")" || char === "]") depth--;
    else if (depth === 0) {
      if (COMBINATOR.test(char)) start = own.length + 1;
      own += char;
    }
  }
  const [, klass, id, tag] = KEY.exec(own.slice(start)) ?? [];
  // A name with an escape isn't the name that the element has.
  if (own.includes("\\")) return "";
  return klass ?? id ?? tag?.toLowerCase() ?? "";
}

/**
 * The rules that match an element, the strongest first.
 * @param {RuleSet} set
 * @param {Element} element
 * @param {string | null} pseudo
 */
function matchedRules(set, element, pseudo) {
  const name = pseudo ?? "";
  const known = set.matched.get(element) ?? new Map();
  set.matched.set(element, known);
  const hit = known.get(name);
  if (hit) return hit;
  const keys = [
    "",
    element.localName.toLowerCase(),
    `#${element.id}`,
    ...[...element.classList].map((each) => `.${each}`),
  ];
  const found = keys
    .flatMap((key) => rulesWith(set, name + key))
    .filter(({ subject }) => {
      try {
        return element.matches(subject);
      } catch {
        return false;
      }
    });
  for (const rule of found) rule.weight ??= specificity(rule.selector);
  found.sort(
    (a, b) =>
      (a.layer === b.layer ? 0 : b.layer - a.layer) ||
      Number(b.weight) - Number(a.weight) ||
      b.order - a.order,
  );
  const { style } = /** @type {HTMLElement} */ (element);
  if (style && !pseudo) {
    found.unshift({
      selector: "[style]",
      subject: "",
      needs: [],
      weight: 0,
      style,
      layer: 0,
      order: 0,
      owner: null,
    });
  }
  known.set(name, found);
  return found;
}

/**
 * What the page's css declares for any of `properties` on an element, the
 * strongest first. The selector of a `style` attribute is `[style]`.
 * @param {RuleSet} set
 * @param {Element} element
 * @param {string | null} pseudo `::before`, `::after` or `null`
 * @param {string[]} properties each longhand before its shorthands
 * @returns {Declaration[]}
 */
export function declarations(set, element, pseudo, properties) {
  /** @type {Declaration[]} */
  const normal = [];
  /** @type {Declaration[]} */
  const important = [];
  for (const { selector, style, owner } of matchedRules(set, element, pseudo)) {
    const property =
      properties.find((name) => style.getPropertyValue(name)) ??
      // A shorthand with a `var()`, partly replaced by a later longhand, is
      // listed without its text.
      properties.find((name) => Array.prototype.includes.call(style, name));
    if (!property) continue;
    const list =
      style.getPropertyPriority(property) === "important" ? important : normal;
    list.push({
      selector,
      property,
      text: style.getPropertyValue(property).trim(),
      owner,
    });
  }
  return [...important, ...normal];
}

/**
 * Replace each `var()` with what `resolve` gives for its name, or with its
 * fallback.
 * @param {string} text
 * @param {(name: string) => string | null | undefined} resolve
 * @returns {string}
 */
export function substitute(text, resolve) {
  const start = text.indexOf("var(");
  if (start === -1) return text;
  const end = closing(text, start + 3);
  const inner = text.slice(start + 4, end - 1);
  const comma = inner.indexOf(",");
  const name = (comma === -1 ? inner : inner.slice(0, comma)).trim();
  const fallback = comma === -1 ? "" : inner.slice(comma + 1).trim();
  const value = resolve(name) || substitute(fallback, resolve);
  return `${text.slice(0, start)}${value}${substitute(text.slice(end), resolve)}`;
}

/** @type {CSSStyleDeclaration | undefined} */
let scratch;

/**
 * What `text`, declared for `property`, gives for one longhand. The browser
 * takes the shorthand apart, on an element that is never in the page.
 * @param {string} longhand
 * @param {string} property
 * @param {string} text
 */
export function longhandOf(longhand, property, text) {
  if (longhand === property) return text;
  scratch ??= document.createElement("span").style;
  scratch.cssText = "";
  scratch.setProperty(property, text);
  return scratch.getPropertyValue(longhand);
}

/** @param {string} selector */
export function oneLine(selector) {
  return selector.split(SPLIT_SPACE).join(" ");
}
