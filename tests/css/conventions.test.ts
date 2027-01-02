// @depends-on css/**
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { scssFiles } from "./scss-files";

const CSS_DIR = join(__dirname, "../../css");

// Hand-authored partials only. The vendored Carbon tree keeps upstream's
// style and is covered by the compiled-output tests instead.
const PARTIALS = readdirSync(CSS_DIR).filter(
  (name) => name.startsWith("_") && name.endsWith(".scss"),
);

// Partials that legitimately emit nothing through `exports()`: the manifest,
// Sass maps, functions, and declaration mixins other partials import, and the
// `$ccs-theme-switching`-gated theme scopes.
const NO_EXPORTS = new Set([
  "_ai-tokens.scss",
  "_carbon-settings.scss",
  "_carbon-styles.scss",
  "_change-tokens.scss",
  "_fill-tokens.scss",
  "_fluid-shared.scss",
  "_inverse-bubble.scss",
  "_spacing-scale.scss",
  "_status-tokens.scss",
  "_text-tokens.scss",
  "_theme-entry.scss",
  "_theme-token-properties.scss",
  "_ui-shell-classic.scss",
  "_user-avatar-tokens.scss",
  "_validation-row.scss",
]);

/** `file:line` of every non-comment line in a partial matching `pattern`. */
function offenders(pattern: RegExp, skip = new Set<string>()): string[] {
  return PARTIALS.filter((name) => !skip.has(name)).flatMap((name) =>
    readFileSync(join(CSS_DIR, name), "utf8")
      .split("\n")
      .flatMap((line, index) =>
        !line.trimStart().startsWith("//") && pattern.test(line)
          ? [`${name}:${index + 1}`]
          : [],
      ),
  );
}

// Literal timings, curves or `all` in a transition or animation: the
// shorthands and the `-duration`, `-delay` and `-timing-function` longhands.
// Durations come from `$duration--*` and curves from `motion()`; `linear`
// and a zero stay, since a `visibility` toggle or a skipped delay has
// neither a curve nor a token. Matches
// the whole declaration up to `;`, since the formatter wraps a multi-property
// list onto the lines after the property. Returns 1-based line numbers and
// the number inspected.
function literalTimings(lines: string[]) {
  // A zero (`visibility 0s`, `transition-delay: 0ms`) has no token.
  const LITERAL =
    /\b(?!0(?:ms|s)\b)\d+(?:\.\d+)?(?:ms|s)\b|cubic-bezier|\ball\b|\bease(-in|-out|-in-out)?\b/;
  const source = lines.map((line) => line.replace(/\/\/.*$/, "")).join("\n");
  const matches = [
    ...source.matchAll(
      /\b(?:transition|animation)(?:-duration|-delay|-timing-function)?:\s*([^;]+);/g,
    ),
  ];
  return {
    inspected: matches.length,
    found: matches
      .filter((match) => LITERAL.test(match[1]))
      .map((match) => source.slice(0, match.index).split("\n").length),
  };
}

// Looping indicators whose period is a cadence, not a transition: the AI
// skeleton shimmer (Carbon v11's 1250ms), the chat caret blink and the
// typing dots with their staggered delays, the prompt's working ring and
// spinner, a running task and the coachmark beacon. A theme's durations
// don't change them. Exact counts that only shrink.
const KNOWN_LITERAL_ANIMATIONS: Record<string, number> = {
  "_ai-skeleton.scss": 1,
  "_chat-task.scss": 1,
  "_chat.scss": 4,
  "_coachmark-beacon.scss": 1,
  "_markdown.scss": 1,
  "_prompt-input.scss": 2,
  "_prose.scss": 1,
};

// Selectors newer than the browser baseline (Chrome 105, Firefox 121,
// Safari 15.4). One unknown selector drops the whole rule it sits in.
// `:dir()`: Chrome 120, Safari 16.4. `:nth-child(… of …)`: Chrome 111,
// Firefox 113. `:modal`: Safari 15.6. `:user-invalid`: Chrome 119.
// `:popover-open`: Chrome 114, Safari 17. `:state()`: Chrome 125.
const NEWER_SELECTORS =
  /:dir\(|:nth(-last)?-(child|of-type)\([^)]*\bof\b|:modal\b|:user-(in)?valid\b|:popover-open\b|:state\(|:open\b|:has-slotted\b|::details-content\b|::picker\(/;

// Pseudo-classes a `:has()` argument may hold. Safari 15.4 shipped
// `:has()` without invalidation for state pseudo-classes (`:checked`,
// `:focus`, `:disabled`; WebKit bugs 234556 and 238451), so a rule keyed on
// one would not update when the state changes. `:is()` and `:where()` inside
// `:has()` invalidate wrongly in WebKit (bugs 241098 and 273125), and
// `:has()` inside `:has()` is invalid. Classes, combinators and these
// structural pseudo-classes are safe.
const SAFE_HAS_PSEUDOS = new Set([
  "not",
  "first-child",
  "last-child",
  "only-child",
  "nth-child",
  "nth-last-child",
  "first-of-type",
  "last-of-type",
  "only-of-type",
  "nth-of-type",
  "empty",
]);

/** Offset and balanced argument of each `pseudo(` in `source`. */
function pseudoArguments(source: string, pseudo: RegExp) {
  return [...source.matchAll(pseudo)].map((match) => {
    const start = (match.index ?? 0) + match[0].length;
    let depth = 1;
    let end = start;
    while (end < source.length && depth > 0) {
      if (source[end] === "(") depth++;
      if (source[end] === ")") depth--;
      end++;
    }
    return { index: match.index ?? 0, argument: source.slice(start, end - 1) };
  });
}

/** Whether `argument` is a list: a comma outside any parentheses. */
function isList(argument: string): boolean {
  let depth = 0;
  for (const char of argument) {
    if (char === "(") depth++;
    if (char === ")") depth--;
    if (char === "," && depth === 0) return true;
  }
  return false;
}

// `:has()` the baseline can't keep up to date, as 1-based line numbers:
// an argument holding a pseudo-element or a pseudo-class outside
// SAFE_HAS_PSEUDOS, or a `:has()` in a selector list inside `:is()`,
// `:where()` or `:not()`. Firefox 121 to 125 don't re-match
// `:is(.a, :has(.b))` when the other branch changes (Mozilla bug 1874042).
// A `:has()` alone in `:where()`, to keep a rule's specificity, is fine.
// Reads the whole file, so a selector the formatter wraps is still seen.
// Sass interpolation is blanked first, so `#{$prefix}` reads as a class.
function unsafeHas(lines: string[]): number[] {
  const source = lines
    .map((line) => line.split("//")[0].replace(/#\{[^}]*\}/g, "PFX"))
    .join("\n");
  const lineOf = (index: number) => source.slice(0, index).split("\n").length;
  const unsafeArgument = pseudoArguments(source, /:has\(/g).filter(
    ({ argument }) =>
      [...argument.matchAll(/(::?)([a-z-]+)/g)].some(
        ([, colons, name]) => colons === "::" || !SAFE_HAS_PSEUDOS.has(name),
      ),
  );
  const inList = pseudoArguments(source, /:(is|where|not)\(/g).filter(
    ({ argument }) => argument.includes(":has(") && isList(argument),
  );
  return [
    ...new Set(
      [...unsafeArgument, ...inList].map(({ index }) => lineOf(index)),
    ),
  ].sort((a, b) => a - b);
}

// `:hover` outside an `(any-hover: hover)` block, as 1-based line numbers.
// Two shapes are exempt because they restate a resting style instead of
// adding a hover effect, and guarding them would let an unguarded base hover
// rule through on touch: `:focus:hover` riding in a `:focus` list, and
// `X:hover` listed beside its own `X` (a readonly/disabled suppressor).
function unguardedHover(lines: string[]): number[] {
  const found: number[] = [];
  let depth = 0;
  let guardDepth = -1;
  // Lines of the selector list being read, until its `{`.
  let pending: { text: string; line: number }[] = [];
  lines.forEach((line, index) => {
    const code = line.split("//")[0].replace(/#\{[^}]*\}/g, "PFX");
    if (code.includes("any-hover: hover") && guardDepth < 0) guardDepth = depth;
    if (code.trim() && !/[;}]\s*$/.test(code))
      pending.push({ text: code, line: index + 1 });
    if (code.includes("{")) {
      const parts = pending
        .flatMap(({ text, line }) =>
          text
            .replace(/\{.*$/, "")
            .split(",")
            .map((part) => ({ part: part.trim().replace(/\s+/g, " "), line })),
        )
        .filter(({ part }) => part);
      const listed = new Set(parts.map(({ part }) => part));
      for (const { part, line } of parts) {
        const hover = part.replace(/:not\(:hover\)|:focus:hover/g, "");
        if (
          guardDepth < 0 &&
          hover.includes(":hover") &&
          !listed.has(part.replace(/:hover/g, ""))
        )
          found.push(line);
      }
    }
    if (/[{};]/.test(code)) pending = [];
    depth += (code.match(/\{/g) ?? []).length;
    depth -= (code.match(/\}/g) ?? []).length;
    if (guardDepth >= 0 && depth <= guardDepth) guardDepth = -1;
  });
  return [...new Set(found)];
}

describe("css partial conventions", () => {
  it("emits through a double-quoted exports() guard", () => {
    const missing = PARTIALS.filter(
      (name) =>
        !NO_EXPORTS.has(name) &&
        !/@include exports\("[a-z-]+"\)/.test(
          readFileSync(join(CSS_DIR, name), "utf8"),
        ),
    );
    expect(missing).toEqual([]);
  });

  it("documents every mixin with SassDoc access and group tags", () => {
    const undocumented = PARTIALS.flatMap((name) => {
      const lines = readFileSync(join(CSS_DIR, name), "utf8").split("\n");
      return lines.flatMap((line, index) =>
        line.startsWith("@mixin") &&
        !(
          lines[index - 1]?.startsWith("/// @group ") &&
          lines[index - 2] === "/// @access private" &&
          lines[index - 3]?.startsWith("///")
        )
          ? [`${name}:${index + 1}`]
          : [],
      );
    });
    expect(undocumented).toEqual([]);
  });

  it("does not reuse an exports() key, including vendored Carbon's", () => {
    const keys = new Map<string, string[]>();
    const collect = (dir: string) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const file = join(dir, entry.name);
        if (entry.isDirectory()) collect(file);
        else if (entry.name.endsWith(".scss")) {
          const source = readFileSync(file, "utf8");
          for (const [, key] of source.matchAll(
            /@include exports\(["']([^"']+)["']\)/g,
          )) {
            keys.set(key, [
              ...(keys.get(key) ?? []),
              file.slice(CSS_DIR.length + 1),
            ]);
          }
        }
      }
    };
    collect(CSS_DIR);
    // A second `exports("x")` compiles cleanly and emits nothing. Upstream
    // repeats a few keys within its own tree; only flag collisions that
    // involve a hand-authored partial.
    const collisions = [...keys].filter(
      ([, files]) =>
        files.length > 1 && files.some((file) => !file.startsWith("vendor/")),
    );
    expect(collisions).toEqual([]);
  });

  it("references classes through $prefix", () => {
    expect(offenders(/\.bx--/)).toEqual([]);
  });

  it("uses theme tokens, not hex colors", () => {
    expect(offenders(/#[0-9a-fA-F]{3,8}\b(?!\{)/)).toEqual([]);
  });

  it("converts px with to-rem(), not Carbon's bare rem()", () => {
    expect(offenders(/(^|[^a-z-])rem\(/)).toEqual([]);
  });

  it("has no raw rem literals or literal breakpoints", () => {
    // Custom property values are not evaluated by Sass, so `--x: 1rem` stays.
    const raw = offenders(
      /^(?!\s*--).*(?<![\w.(-])\d*\.?\d+rem\b/,
      new Set(["_spacing-scale.scss"]),
    );
    expect(raw).toEqual([]);
    expect(offenders(/@media[^{]*(min|max)-width/)).toEqual([]);
  });

  it("uses $carbon--spacing-* tokens, not the $spacing-* aliases", () => {
    // The aliases compile to `var(--cds-spacing-*)` in all.css while the
    // vendored base is mostly static, so mixing them only adds bytes.
    expect(offenders(/\$spacing-\d/)).toEqual([]);
  });

  it("times transitions and animations with motion tokens and an explicit property list", () => {
    let declarations = 0;
    const counts: Record<string, number> = {};
    const found = PARTIALS.flatMap((name) => {
      const result = literalTimings(
        readFileSync(join(CSS_DIR, name), "utf8").split("\n"),
      );
      declarations += result.inspected;
      if (result.found.length > 0) counts[name] = result.found.length;
      return result.found.length === (KNOWN_LITERAL_ANIMATIONS[name] ?? 0)
        ? []
        : result.found.map((line) => `${name}:${line}`);
    });
    expect(declarations).toBeGreaterThan(0);
    expect(found).toEqual([]);
    expect(counts).toEqual(KNOWN_LITERAL_ANIMATIONS);
  });

  it("flags literal animation timings and curves, and lets tokens through", () => {
    const { found } = literalTimings([
      "  animation: 1250ms ease-in-out shimmer infinite;",
      "  animation-delay: 0.15s;",
      "  animation: $duration--fast-02 motion(standard, productive) expand;",
      "  animation: none;",
      "  transition-duration: 300ms;",
      "  transition: opacity $duration--fast-01 motion(standard, productive),",
      "    visibility 0s linear;",
    ]);
    expect(found).toEqual([1, 2, 5]);
  });

  it("keeps the manifest's load-bearing import order", () => {
    const manifest = readFileSync(join(CSS_DIR, "_carbon-styles.scss"), "utf8");
    const position = (name: string) => {
      const index = manifest.indexOf(`@import "./${name}";`);
      expect(index, name).toBeGreaterThan(-1);
      return index;
    };
    // [earlier, later]: the later partial wins equal-specificity ties.
    const pairs = [
      ["copy-input", "fluid-text-input"],
      ["fluid-list-box", "fluid-combo-box"],
      ["fluid-list-box", "fluid-multiselect"],
      ["fluid-text-input", "fluid-pin-code-input"],
      ["fluid-text-input", "fluid-time-picker"],
      ["fluid-multiselect", "list-box-wrap-options"],
      ["fluid-multiselect", "dropdown"],
      ["profile-menu", "header-switcher"],
    ];
    for (const [earlier, later] of pairs) {
      expect(position(earlier), `${earlier} < ${later}`).toBeLessThan(
        position(later),
      );
    }
  });

  it("reads indicator status colors from the v11 status tokens", () => {
    // The tokens follow the theme, so no partial branches on one.
    for (const name of ["_icon-indicator.scss", "_shape-indicator.scss"]) {
      const source = readFileSync(join(CSS_DIR, name), "utf8");
      expect(source).toContain('get-token-value($status-colors, "status-');
      expect(source).not.toContain("[theme=");
      expect(source).not.toMatch(/\$status-\w+: if\(/);
    }
  });

  it("keeps _fluid-shared.scss to declaration mixins that emit nothing", () => {
    const source = readFileSync(join(CSS_DIR, "_fluid-shared.scss"), "utf8");
    expect(source).not.toMatch(/^\s*[.[&][^;]*\{/m);
    expect(source.match(/^@mixin fluid-/gm)?.length).toBeGreaterThan(3);
  });

  it("scopes every fluid rule under a fluid class", () => {
    const unscoped = PARTIALS.filter((name) =>
      name.startsWith("_fluid-"),
    ).flatMap((name) => {
      const found: string[] = [];
      let selector = "";
      for (const line of readFileSync(join(CSS_DIR, name), "utf8").split(
        "\n",
      )) {
        // Top-level selectors sit at the mixin's two-space indent and may
        // wrap onto deeper continuation lines until `{` or `,`.
        if (/^ {2}[.[*a-z]/.test(line)) selector = line.trim();
        else if (selector && /^ {4}\S/.test(line))
          selector += ` ${line.trim()}`;
        else continue;
        if (/[{,]$/.test(selector)) {
          if (!selector.includes("fluid")) found.push(`${name}: ${selector}`);
          selector = "";
        }
      }
      return found;
    });
    expect(unscoped).toEqual([]);
  });

  it("routes bare inset-block-start/right/pointer-events icon rules through fluid-status-icon()", () => {
    // A rule whose own declarations are exactly the mixin's three
    // properties should call fluid-status-icon() instead of repeating them.
    // A rule with more, fewer or other properties isn't flagged.
    const MIXIN_PROPS = ["inset-block-start", "right", "pointer-events"];
    const offenders: string[] = [];
    for (const name of PARTIALS.filter(
      (n) => n.startsWith("_fluid-") && n !== "_fluid-shared.scss",
    )) {
      // Strip `#{...}` interpolation so it can't be mistaken for a brace.
      const css = readFileSync(join(CSS_DIR, name), "utf8")
        .split("\n")
        .map((l) => l.split("//")[0])
        .join("\n")
        .replace(/#\{[^}]*\}/g, "PFX");
      let buf = "";
      let line = 1;
      let ruleLine = 1;
      for (const ch of css) {
        if (ch === "\n") line++;
        if (ch === "{") {
          buf = "";
          ruleLine = line;
        } else if (ch === "}") {
          const decls = buf
            .split(";")
            .map((d) => d.trim())
            .filter(Boolean);
          const usesMixin = decls.some((d) =>
            d.startsWith("@include fluid-status-icon("),
          );
          const props = decls
            .filter((d) => !d.startsWith("@include"))
            .map((d) => d.split(":")[0].trim());
          if (
            !usesMixin &&
            props.length === MIXIN_PROPS.length &&
            MIXIN_PROPS.every((p) => props.includes(p))
          )
            offenders.push(`${name}:${ruleLine}`);
          buf = "";
        } else buf += ch;
      }
    }
    expect(offenders).toEqual([]);
  });

  it("pins the fluid CopyInput button with a real end offset, not `auto`", () => {
    // Regression guard: a logical-inset cleanup swapped `inset-inline-end`
    // for `right: $carbon--spacing-03` but left an existing `right: auto`
    // in the same fluid rule. A later dead-declaration pass correctly
    // pruned the now-unreachable `right: $carbon--spacing-03`, leaving
    // only `right: auto` — no offset at all — and the button fell back to
    // its static (left) position. See PR #3863.
    const css = readFileSync(join(CSS_DIR, "_copy-input.scss"), "utf8");
    // `block-size: to-rem(32px)` only appears once, inside the fluid
    // `.bx--form--fluid .bx--copy-btn` override (the non-fluid rule above
    // it uses `width`/`height` only), so anchoring here can't accidentally
    // match the base rule's unrelated `$end: 0`.
    const fluidRule = css.match(
      /block-size: to-rem\(32px\);[\s\S]*?\n\s*\}/,
    )?.[0];
    expect(fluidRule).toBeDefined();
    expect(fluidRule).not.toMatch(/right:\s*auto\s*;/);
    expect(fluidRule).toMatch(
      /ccs-inset-inline\(\$end:\s*\$carbon--spacing-\d\d\);/,
    );
  });

  it("guards hover rules with (any-hover: hover)", () => {
    const unguarded = PARTIALS.flatMap((name) =>
      unguardedHover(readFileSync(join(CSS_DIR, name), "utf8").split("\n")).map(
        (line) => `${name}:${line}`,
      ),
    );
    expect(unguarded).toEqual([]);
  });

  it("reads theme tokens through Sass, not var() with a literal fallback", () => {
    // Static theme sheets declare no custom properties, so a hand-written
    // `var(--cds-shadow, rgba(...))` renders the light fallback in g100.
    expect(offenders(/var\(--cds-[\w-]+,\s*(rgba?\(|#[0-9a-f])/i)).toEqual([]);
  });

  it("positions the badge indicator with logical properties only", () => {
    // `right: 0` beside `margin-inline-end` pinned the badge to the right
    // while its margin flipped under `dir="rtl"`.
    const source = readFileSync(join(CSS_DIR, "_badge-indicator.scss"), "utf8");
    expect(source).not.toMatch(/\b(top|right|bottom|left|width|height):/);
  });

  it("does not pad specificity by repeating a class in one compound", () => {
    // The lookahead matters: without it, `.foo.foo--bar` (a base class next
    // to its own BEM modifier, a normal 2-class compound) false-positives,
    // since `.foo` is a literal prefix of `.foo--bar`.
    expect(offenders(/(\.#\{\$prefix\}--[\w-]+)\1(?![\w-])/)).toEqual([]);
  });
});

// The vendored tree keeps upstream's style, except below a
// `// carbon-components-svelte patch` banner: those blocks are hand-authored
// and appended at the end of a component file, so they follow the same rules.
const VENDOR_DIR = join(CSS_DIR, "vendor/carbon-components/scss");
const PATCH_BANNER = "// carbon-components-svelte patch";

/** Each patched file, blanked above its first banner so line numbers hold. */
const PATCHES = scssFiles(VENDOR_DIR).flatMap((file) => {
  const lines = readFileSync(file, "utf8").split("\n");
  const start = lines.findIndex((line) => line.startsWith(PATCH_BANNER));
  return start < 0
    ? []
    : [
        {
          name: file.slice(VENDOR_DIR.length + 1),
          lines: lines.map((line, index) => (index < start ? "" : line)),
        },
      ];
});

const matching =
  (pattern: RegExp) =>
  (lines: string[]): number[] =>
    lines.flatMap((line, index) =>
      !line.trimStart().startsWith("//") && pattern.test(line.split("//")[0])
        ? [index + 1]
        : [],
    );

const PATCH_RULES: Record<string, (lines: string[]) => number[]> = {
  "literal .bx-- class": matching(/\.bx--/),
  "hex color": matching(/#[0-9a-fA-F]{3,8}\b(?!\{)/),
  "bare rem()": matching(/(^|[^a-z-])rem\(/),
  "raw rem literal": matching(/^(?!\s*--).*(?<![\w.(-])\d*\.?\d+rem\b/),
  "literal breakpoint": matching(/@media[^{]*(min|max)-width/),
  "$spacing-* alias": matching(/\$spacing-\d/),
  "var() with literal fallback": matching(
    /var\(--cds-[\w-]+,\s*(rgba?\(|#[0-9a-f])/i,
  ),
  "repeated class": matching(/(\.#\{\$prefix\}--[\w-]+)\1(?![\w-])/),
  "literal timing": (lines) => literalTimings(lines).found,
  "unguarded :hover": unguardedHover,
};

// Violations that predate this check, as a count per `rule: file`. The
// comparison is exact, so fixing one means lowering its count here, and the
// map only ever shrinks. Do not raise a count or add an entry: fix the new
// rule instead. "repeated class" in tabs is deliberate (each site carries a
// comment naming the `:not()` chain whose specificity it preserves).
// The remaining literal timings use durations with no motion token (300ms,
// 175ms). The shell overlay's `var(--cds-overlay, …)` fallback is fixed:
// swapped for `$overlay-01`, the token this build actually declares.
const KNOWN_PATCH_VIOLATIONS: Record<string, number> = {
  "repeated class: components/tabs/_tabs.scss": 3,
  "literal timing: components/data-table/_data-table-action.scss": 1,
  "literal timing: components/ui-shell/_ui-shell.scss": 1,
  // What is left competes with a base hover rule the vendored tree leaves
  // unguarded (readonly/disabled resets, the shell header, copy-button),
  // or shares its declarations with `:active`/`:focus`/a
  // selected class. Guarding only the patch half would let the base hover
  // through on touch, so these move when the base rule does. Tabs is done:
  // both its base mixin and every patch mixin below it guard `:hover`
  // together (components/tabs/_tabs.scss).
  "unguarded :hover: components/content-switcher/_content-switcher.scss": 1,
  "unguarded :hover: components/copy-button/_copy-button.scss": 1,
  "unguarded :hover: components/data-table/_data-table-action.scss": 1,
  "unguarded :hover: components/data-table/_data-table.scss": 5,
  "unguarded :hover: components/multi-select/_multi-select.scss": 1,
  "unguarded :hover: components/select/_select.scss": 2,
  "unguarded :hover: components/slider/_slider.scss": 2,
  "unguarded :hover: components/structured-list/_structured-list.scss": 2,
  "unguarded :hover: components/time-picker/_time-picker.scss": 1,
  "unguarded :hover: components/ui-shell/_ui-shell.scss": 4,
};

describe("vendored patch block conventions", () => {
  it("finds the patch blocks", () => {
    expect(PATCHES.length).toBeGreaterThan(30);
  });

  it("adds no violations beyond the known baseline", () => {
    const counts: Record<string, number> = {};
    const changed: string[] = [];
    for (const [rule, find] of Object.entries(PATCH_RULES)) {
      for (const { name, lines } of PATCHES) {
        const found = find(lines);
        const key = `${rule}: ${name}`;
        if (found.length > 0) counts[key] = found.length;
        if (found.length !== (KNOWN_PATCH_VIOLATIONS[key] ?? 0))
          changed.push(`${key}:${found.join(",")}`);
      }
    }
    // Lists the line numbers of any file whose count moved.
    expect(changed).toEqual([]);
    expect(counts).toEqual(KNOWN_PATCH_VIOLATIONS);
  });
});

// In-place edits to upstream rules carry a trailing `// ccs: <reason>`. Keep
// only those lines (above any patch banner, which PATCHES already covers).
const CCS_EDITS = scssFiles(VENDOR_DIR).flatMap((file) => {
  const lines = readFileSync(file, "utf8").split("\n");
  const banner = lines.findIndex((line) => line.startsWith(PATCH_BANNER));
  const kept = lines.map((line, index) =>
    (banner < 0 || index < banner) && /\/\/ ccs:/.test(line) ? line : "",
  );
  return kept.some(Boolean)
    ? [{ name: file.slice(VENDOR_DIR.length + 1), lines: kept }]
    : [];
});

// Single-line rules only: an edited line has no rule structure around it.
// Value style (`$spacing-*`, raw rem) is left to match the upstream lines
// around the edit; these are the rules that hold either way.
const CCS_EDIT_RULES: Record<string, (lines: string[]) => number[]> = {
  "literal .bx-- class": PATCH_RULES["literal .bx-- class"],
  "hex color": PATCH_RULES["hex color"],
  "repeated class": PATCH_RULES["repeated class"],
  "selector newer than the baseline": matching(NEWER_SELECTORS),
  ":has() the baseline can't invalidate": unsafeHas,
};

describe("in-place `// ccs:` edits", () => {
  it("finds the edited lines", () => {
    expect(CCS_EDITS.length).toBeGreaterThan(20);
  });

  it("follow the selector and color conventions", () => {
    const found = Object.entries(CCS_EDIT_RULES).flatMap(([rule, find]) =>
      CCS_EDITS.flatMap(({ name, lines }) =>
        find(lines).map((line) => `${rule}: ${name}:${line}`),
      ),
    );
    expect(found).toEqual([]);
  });
});

// Rules that hold for everything hand-authored: partials and patch blocks.
const HAND_AUTHORED = [
  ...PARTIALS.map((name) => ({
    name,
    lines: readFileSync(join(CSS_DIR, name), "utf8").split("\n"),
  })),
  ...PATCHES,
];

// Custom properties under Carbon's `--cds-*` namespace that predate the
// `--ccs-*` rule and are public API now.
const LEGACY_CDS_PROPERTIES = new Set([
  "--cds-popover-offset",
  "--cds-popover-caret-offset",
  "--cds-scroll-gradient-color",
]);

// Carbon tokens re-pointed inside a scope, not new names: a classic
// header's tooltips open over the page, so they take the page's inverse
// colors (`_ui-shell-classic.scss`). A selected row's links and errors take
// the step that passes on its fill (`_table-selected-text.scss`). A field in
// a chosen proposal takes the box's tint (`_proposed-change.scss`).
const REPOINTED_CDS_TOKENS = new Set([
  "--cds-field",
  "--cds-link-primary",
  "--cds-link-secondary",
  "--cds-text-error",
  "--cds-text-inverse",
  "--cds-background-inverse",
  "--cds-focus",
]);

// v11's link hooks, re-pointed for the links inside a scope, as v11 does
// (`_toggletip.scss`, `_ai-label.scss`). `v11-tokens.test.ts` pins the
// scopes.
const REPOINTED_V11_HOOKS = new Set([
  "--cds-link-text-color",
  "--cds-link-hover-text-color",
  "--cds-link-visited-text-color",
  "--cds-link-focus-text-color",
]);

const SHARED_RULES: Record<string, (lines: string[]) => number[]> = {
  // `z("…")` covers anything that floats over the page; one digit is local
  // stacking inside the component's own box.
  "literal z-index": matching(/z-index:\s*-?\d{2,}/),
  "element-qualified class": matching(
    /(^|[\s>+~,])[a-z][a-z0-9]*\.#\{\$prefix\}/,
  ),
  "new --cds-* property": (lines) =>
    lines.flatMap((line, index) =>
      [...line.split("//")[0].matchAll(/(?:^|[{;\s])(--cds-[\w-]+)\s*:/g)].some(
        ([, property]) =>
          !LEGACY_CDS_PROPERTIES.has(property) &&
          !REPOINTED_CDS_TOKENS.has(property) &&
          !REPOINTED_V11_HOOKS.has(property),
      )
        ? [index + 1]
        : [],
    ),
  // Win on specificity or custom-property inheritance instead; consumers
  // cannot override an `!important` without one of their own.
  "!important": matching(/!important/),
  "selector newer than the baseline": matching(NEWER_SELECTORS),
  ":has() the baseline can't invalidate": unsafeHas,
};

// Same contract as KNOWN_PATCH_VIOLATIONS: exact counts that only shrink.
// The z-index values have no `z()` layer (9000 sits on "modal" by
// coincidence, 10000 is above the map). The DatePicker calendar's two came
// from flatpickr: a popup at 99999 opens over the shell's 10000 panels, and
// a static one at 999 stays under page chrome. The element qualifiers out-rank
// `legend`/`tr` rules in the vendored base.
const KNOWN_SHARED_VIOLATIONS: Record<string, number> = {
  "literal z-index: _date-picker-calendar.scss": 2,
  "literal z-index: _profile-menu.scss": 1,
  "literal z-index: components/ui-shell/_ui-shell.scss": 2,
  "element-qualified class: _fluid-pin-code-input.scss": 2,
  "element-qualified class: components/data-table/_data-table.scss": 4,
};

describe("hand-authored conventions (partials and patch blocks)", () => {
  it("adds no violations beyond the known baseline", () => {
    const counts: Record<string, number> = {};
    const changed: string[] = [];
    for (const [rule, find] of Object.entries(SHARED_RULES)) {
      for (const { name, lines } of HAND_AUTHORED) {
        const found = find(lines);
        const key = `${rule}: ${name}`;
        if (found.length > 0) counts[key] = found.length;
        if (found.length !== (KNOWN_SHARED_VIOLATIONS[key] ?? 0))
          changed.push(`${key}:${found.join(",")}`);
      }
    }
    expect(HAND_AUTHORED.length).toBeGreaterThan(PARTIALS.length);
    expect(changed).toEqual([]);
    expect(counts).toEqual(KNOWN_SHARED_VIOLATIONS);
  });

  it("re-points each allowed v11 hook somewhere", () => {
    const declared = HAND_AUTHORED.flatMap(({ lines }) =>
      lines.flatMap((line) =>
        [
          ...line.split("//")[0].matchAll(/(?:^|[{;\s])(--cds-[\w-]+)\s*:/g),
        ].map(([, property]) => property),
      ),
    );
    expect(
      [...REPOINTED_V11_HOOKS].filter((hook) => !declared.includes(hook)),
    ).toEqual([]);
  });

  it("keeps :has() in the chart partials to what the baseline invalidates", () => {
    const found = scssFiles(join(CSS_DIR, "viz")).flatMap((file) =>
      unsafeHas(readFileSync(file, "utf8").split("\n")).map(
        (line) => `${file.slice(CSS_DIR.length + 1)}:${line}`,
      ),
    );
    expect(found).toEqual([]);
  });

  it("guards the hover rules of the chart partials", () => {
    const unguarded = scssFiles(join(CSS_DIR, "viz"))
      .filter(
        (file) =>
          unguardedHover(readFileSync(file, "utf8").split("\n")).length > 0,
      )
      .map((file) => file.slice(CSS_DIR.length + 1))
      .sort();
    // They write a guarded hover in system colors, which does nothing alone.
    expect(unguarded).toEqual([
      "viz/_gantt-chart.scss",
      "viz/_status-grid.scss",
      "viz/_upset-plot.scss",
    ]);
  });

  it("asks for a touch screen only where the look stays the same", () => {
    const found = scssFiles(CSS_DIR)
      .filter((file) =>
        /@media[^{]*pointer: coarse/.test(readFileSync(file, "utf8")),
      )
      .map((file) => file.slice(CSS_DIR.length + 1))
      .sort();
    // Press areas, and the two exceptions of "Touch" in
    // contributing/component-guidelines.md: CodeEditor and CodeHint.
    expect(found).toEqual([
      "_code-editor.scss",
      "_code-hint.scss",
      "_data-grid.scss",
      "_splitter.scss",
      "_table-resize.scss",
      "_touch-areas.scss",
      "viz/_chart.scss",
      "viz/_press-strip.scss",
    ]);
  });

  it("flags a :has() the baseline can't invalidate", () => {
    expect(
      unsafeHas([
        ".a:has(> .b) {}",
        ".#{$prefix}--a:has(+ .#{$prefix}--b:not(.c)) {}",
        ".a:where(:has(.b:last-child)) {}",
        ".a:has(> .b):not(:has(> .c)) {}",
        ".a:has(:checked) {}",
        ".a:has(.b:focus-visible) {}",
        ".a:has(:is(.b, .c)) {}",
        ".a:has(.b ::before) {}",
        ".a:is(.b, :has(.c)) {}",
        ".a:not(",
        "    .b,",
        "    :has(.c)",
        "  ) {}",
        ".a:has(.b) // .c:has(:focus)",
      ]),
    ).toEqual([5, 6, 7, 8, 9, 10]);
  });

  it("still flags an !important declaration", () => {
    expect(
      SHARED_RULES["!important"](["  a {", "    opacity: 1 !important;"]),
    ).toEqual([2]);
  });
});
