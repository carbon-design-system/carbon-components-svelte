/** Trims a stylesheet to the `bx--` classes some code can render. */

type Rule = {
  /** The at-rule, or `""` for a style rule. */
  prelude: string;
  selectors: { text: string; classes: string[] }[];
  /** An at-rule that holds rules has `rules`; any other has `body`. */
  rules?: Rule[];
  body?: string;
};

const DELIMITER =
  /"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|\/\*[\s\S]*?\*\/|\\[\s\S]|url\([^"')]*\)|[;{}]/g;
const COMMENT = /\/\*[\s\S]*?\*\//g;
const GROUP = /^@(?:media|supports|layer|container)\b/;
const CLASS = /\.(bx--(?:[\w-]|\\.)+)/g;

function splitSelectors(list: string): string[] {
  const selectors: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < list.length; i++) {
    const char = list[i];
    if (char === "\\") i++;
    else if (char === "(" || char === "[") depth++;
    else if (char === ")" || char === "]") depth--;
    else if (char === "," && depth === 0) {
      selectors.push(list.slice(start, i));
      start = i + 1;
    }
  }
  selectors.push(list.slice(start));
  return selectors;
}

/**
 * The classes an element or its ancestors must have for `selector` to
 * match. One in `:not()`, `:is()` or `:has()` may be absent, so it's left
 * out.
 */
function requiredClasses(selector: string): string[] {
  let outside = "";
  let depth = 0;
  for (let i = 0; i < selector.length; i++) {
    const char = selector[i];
    if (char === "\\") {
      if (depth === 0) outside += selector.slice(i, i + 2);
      i++;
    } else if (char === "(") depth++;
    else if (char === ")") depth--;
    else if (depth === 0) outside += char;
  }
  return Array.from(outside.matchAll(CLASS), ([, name]) =>
    name.replaceAll("\\", ""),
  );
}

function parse(css: string): Rule[] {
  const root: Rule[] = [];
  const stack = [root];
  let start = 0;
  // Set while inside a rule's declarations, or an at-rule like @keyframes.
  let open: { head: string; start: number; depth: number } | undefined;
  for (const { 0: token, index } of css.matchAll(DELIMITER)) {
    if (open) {
      if (token === "{") open.depth++;
      else if (token === "}" && --open.depth === 0) {
        const { head } = open;
        const isAtRule = head.startsWith("@");
        stack[stack.length - 1].push({
          prelude: isAtRule ? head : "",
          selectors: isAtRule
            ? []
            : splitSelectors(head).map((text) => ({
                text,
                classes: requiredClasses(text),
              })),
          body: css.slice(open.start, index),
        });
        open = undefined;
        start = index + 1;
      }
      continue;
    }
    if (token === "{") {
      const head = css.slice(start, index).replace(COMMENT, "").trim();
      if (GROUP.test(head)) {
        const rules: Rule[] = [];
        stack[stack.length - 1].push({ prelude: head, selectors: [], rules });
        stack.push(rules);
      } else {
        open = { head, start: index + 1, depth: 1 };
      }
      start = index + 1;
    } else if (token === "}") {
      stack.pop();
      start = index + 1;
    } else if (token === ";") {
      const prelude = css.slice(start, index + 1).trim();
      stack[stack.length - 1].push({ prelude, selectors: [] });
      start = index + 1;
    }
  }
  if (stack.length !== 1 || open) throw new Error("Unbalanced braces in CSS");
  return root;
}

/**
 * What in an app's code can make the class `name`: itself, or the literal
 * start of a template. A token stops at a `:`, as in `bx--lg:col-span-4`.
 */
function tokensFor(name: string): string[] {
  const tokens = [name];
  for (let i = "bx--".length; i < name.length; i++) {
    if (name[i] === ":") tokens.push(name.slice(0, i));
    if (name[i] === "-") tokens.push(name.slice(0, i + 1));
  }
  return tokens;
}

function canMatch(classes: string[], live: ReadonlySet<string>): boolean {
  for (const name of classes) if (!live.has(name)) return false;
  return true;
}

function print(rules: Rule[], live: ReadonlySet<string>): string {
  let css = "";
  for (const { prelude, selectors, rules: inner, body } of rules) {
    if (inner) {
      const kept = print(inner, live);
      if (kept) css += `${prelude}{${kept}}`;
    } else if (body === undefined) {
      css += prelude;
    } else if (prelude) {
      css += `${prelude}{${body}}`;
    } else {
      let kept = "";
      for (const { text, classes } of selectors) {
        if (canMatch(classes, live)) kept += kept ? `,${text}` : text;
      }
      if (kept) css += `${kept}{${body}}`;
    }
  }
  return css;
}

/**
 * Parses `css` once, and returns a function that prints the rules an app
 * can match, given the `bx--` names in its code (`/bx--[\w-]+/g`).
 */
export function createSheetFilter(
  css: string,
): (tokens: Iterable<string>) => string {
  const rules = parse(css);
  const names = new Set<string>();
  const collect = (list: Rule[]) => {
    for (const { selectors, rules: inner } of list) {
      if (inner) collect(inner);
      for (const { classes } of selectors) {
        for (const name of classes) names.add(name);
      }
    }
  };
  collect(rules);
  const classesByToken = new Map<string, string[]>();
  for (const name of names) {
    for (const token of tokensFor(name)) {
      const classes = classesByToken.get(token);
      if (classes) classes.push(name);
      else classesByToken.set(token, [name]);
    }
  }
  return (tokens) => {
    const live = new Set<string>();
    for (const token of tokens) {
      for (const name of classesByToken.get(token) ?? []) live.add(name);
    }
    return print(rules, live);
  };
}
