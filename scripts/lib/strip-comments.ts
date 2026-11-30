/**
 * Removes comments from published `.js` and `.svelte` source: `/** ... *\/`
 * doc comments, `//` line comments and, in a component's markup,
 * `<!-- ... -->` comments. Doc comments only feed sveld, which has already
 * written the `.d.ts` files (the source of editor hovers) by the time this
 * runs, and bundlers drop every kind, so they are dead weight in the
 * tarball.
 *
 * Comments are located by parsing the file with svelte-ast, so `//` and
 * `/**` inside strings, templates and regexes are never touched. In a
 * component that covers its scripts and the expressions and tags in its
 * markup, such as a `{/** @type {X} *\/ (value)}` cast, and the markup's
 * HTML comments are the `Comment` nodes of its fragment. Plain `/* *\/`
 * comments, CSS comments and the directives in {@link keep} stay.
 * scripts/strip-comments.ts verifies every rewrite before writing it.
 */
import {
  type AST,
  markupVisitorKeys,
  parse,
  parseModule,
  walk,
} from "svelte-ast";

/** What `code` is: a plain module, or a component. */
export type SourceKind = "js" | "svelte";

/**
 * A comment to remove: its offsets, whether it is in the markup, and, for
 * a markup comment that has to stay as a node, the empty comment that
 * replaces it.
 */
interface Removal {
  start: number;
  end: number;
  html: boolean;
  replacement?: string;
}

/**
 * A comment that tells a tool something, by its first word: compiler
 * warning suppressions (`svelte-ignore`), TypeScript (`@ts-check`,
 * `@ts-expect-error`, `/// <reference>`), linters and formatters, and
 * source map URLs.
 */
const DIRECTIVE =
  /^(?:svelte-ignore\b|@ts-[a-z]|\/\s*<reference\b|eslint\b|bun-lint\b|svelte-lint\b|biome-ignore\b|prettier-ignore\b|[#@] ?source(?:Mapping)?URL=)/;

/**
 * Annotations that bundlers read anywhere in a comment (`#__PURE__`,
 * `@__NO_SIDE_EFFECTS__`, `webpackIgnore: true`, `@vite-ignore`), and
 * the markers of a legal comment.
 */
const ANNOTATION =
  /__(?:PURE|NO_SIDE_EFFECTS)__|webpack[A-Z]\w*\s*:|@vite-ignore\b|@license\b|@preserve\b/;

/** The rest of a doc comment's opening `/**`. */
const LEADING_STARS = /^\*+/;

/** Whether a comment with this text (between its delimiters) stays. */
export function keep(text: string): boolean {
  // `/*!` and `//!` mark legal comments.
  if (text.startsWith("!")) return true;
  if (ANNOTATION.test(text)) return true;
  return DIRECTIVE.test(text.replace(LEADING_STARS, "").trim());
}

/** The comments to remove from `code`, in source order. */
export function removableComments(
  code: string,
  kind: SourceKind = "js",
): Removal[] {
  const ast =
    kind === "svelte" ? parse(code, { css: false }) : parseModule(code);
  const removals: Removal[] = [];

  for (const comment of ast.comments) {
    if (keep(comment.value)) continue;
    // Plain block comments stay; only `/**` doc comments go.
    const doc =
      code.startsWith("/**", comment.start) &&
      !code.startsWith("/**/", comment.start);
    if (comment.type === "Line" || doc) {
      removals.push({ start: comment.start, end: comment.end, html: false });
    }
  }

  if (kind === "svelte") {
    removals.push(...markupRemovals(ast as AST.Root));
  }

  return removals.sort((a, b) => a.start - b.start);
}

/** Whitespace as svelte counts it, which leaves out U+00A0. */
const SVELTE_WHITESPACE = /^[ \t\r\n]*$/;

type MarkupNode = AST.Fragment["nodes"][number];

function isTextOrComment(node: MarkupNode): node is AST.Text | AST.Comment {
  return node.type === "Text" || node.type === "Comment";
}

/** The elements whose text svelte keeps as written. */
const PRESERVES_WHITESPACE = new Set(["pre", "textarea"]);

/**
 * The HTML comments to remove from a component's markup. svelte drops
 * comments as it compiles, but not the boundaries between the text nodes
 * around them, and it trims each text node by its neighbors: in
 * `<a/>⏎<!-- x -->⏎<!-- svelte-ignore y -->⏎<b/>` the three whitespace
 * nodes become two spaces, and one once `x` is gone. So a comment whose
 * removal joins two text nodes goes only when that can't change the
 * output: the two are the run's only text nodes, both whitespace, outside
 * `<pre>` and not both next to an expression. Any other such comment
 * becomes an empty `<!---->`, which keeps the boundary, as does one that
 * would leave a block holding only whitespace.
 */
function markupRemovals(ast: AST.Root): Removal[] {
  const removals: Removal[] = [];
  const ancestors: AST.SvelteNode[] = [];
  const preserveAll = ast.options?.preserveWhitespace === true;

  const visitFragment = (fragment: AST.Fragment, owner: AST.SvelteNode) => {
    const preserve =
      preserveAll ||
      ancestors.some(
        (node) =>
          node.type === "RegularElement" && PRESERVES_WHITESPACE.has(node.name),
      );
    const { nodes } = fragment;
    let i = 0;
    while (i < nodes.length) {
      if (!isTextOrComment(nodes[i])) {
        i++;
        continue;
      }
      // A run of text and comment nodes, which svelte sees as the text
      // nodes alone.
      let j = i;
      while (j < nodes.length && isTextOrComment(nodes[j])) j++;
      const run = nodes.slice(i, j).filter(isTextOrComment);
      const before: MarkupNode | undefined = nodes[i - 1];
      const after: MarkupNode | undefined = nodes[j];
      const texts = run.filter((node) => node.type === "Text");
      const comments = run.filter(
        (node): node is AST.Comment =>
          node.type === "Comment" && !keep(node.data),
      );
      const joinsText = (comment: AST.Comment) => {
        const at = run.indexOf(comment);
        return (
          run.slice(0, at).some((node) => node.type === "Text") &&
          run.slice(at + 1).some((node) => node.type === "Text")
        );
      };
      const blank =
        run.every((node) => node.type === "Text" || !keep(node.data)) &&
        texts.every((node) => SVELTE_WHITESPACE.test(node.data));
      const safeJoin =
        blank &&
        texts.length === 2 &&
        !preserve &&
        !(before?.type === "ExpressionTag" && after?.type === "ExpressionTag");
      // svelte warns that a block holding only whitespace is empty.
      const emptiesBlock =
        blank &&
        texts.length > 0 &&
        run.length === nodes.length &&
        owner.type.endsWith("Block");

      for (const comment of comments) {
        const removal: Removal = {
          start: comment.start,
          end: comment.end,
          html: true,
        };
        if (emptiesBlock || (joinsText(comment) && !safeJoin)) {
          removal.replacement = "<!---->";
        }
        removals.push(removal);
      }
      i = j;
    }
  };

  walk(
    ast as AST.SvelteNode,
    {
      enter(node, parent) {
        if (node.type === "Fragment" && parent) {
          visitFragment(node as AST.Fragment, parent);
        }
        ancestors.push(node);
      },
      leave() {
        ancestors.pop();
      },
    },
    markupVisitorKeys,
  );

  return removals;
}

/** Spaces and tabs only, so not a line break. */
const INLINE_SPACE = /^[ \t]*$/;

export function stripComments(code: string, kind: SourceKind = "js"): string {
  const removals = removableComments(code, kind);
  let out = "";
  let cursor = 0;

  for (let i = 0; i < removals.length; i++) {
    const { start, replacement } = removals[i];
    let { end, html } = removals[i];
    if (replacement !== undefined) {
      out += code.slice(cursor, start) + replacement;
      cursor = end;
      continue;
    }
    // Comments that follow each other on a line, such as `/** a */ // b`,
    // go as one, so a line holding only those still counts as theirs.
    while (
      i + 1 < removals.length &&
      removals[i + 1].replacement === undefined &&
      INLINE_SPACE.test(code.slice(end, removals[i + 1].start))
    ) {
      i++;
      end = removals[i].end;
      html ||= removals[i].html;
    }

    const lineStart = code.lastIndexOf("\n", start - 1) + 1;
    const newline = code.indexOf("\n", end);
    const lineEnd = newline === -1 ? code.length : newline + 1;
    const leading = SVELTE_WHITESPACE.test(code.slice(lineStart, start));
    const trailing = SVELTE_WHITESPACE.test(code.slice(end, lineEnd));

    if (leading && trailing) {
      out += code.slice(cursor, lineStart);
      cursor = lineEnd;
      continue;
    }

    let cut = start;
    // `code(); // note` keeps `code();` without the spaces before the note.
    // In markup, only when a line break stays to stand for them.
    if (trailing && (!html || newline !== -1)) {
      while (
        cut > cursor &&
        (code[cut - 1] === " " || code[cut - 1] === "\t")
      ) {
        cut--;
      }
    }
    out += code.slice(cursor, cut);
    // A multi-line comment counts as a line terminator for ASI, so keep one
    // unless the line ends with it anyway. Markup gets none: a line break
    // there would be new whitespace between nodes.
    if (!html && !trailing && code.slice(start, end).includes("\n")) {
      out += "\n";
    }
    cursor = end;
  }

  return out + code.slice(cursor);
}

export function stripSvelteComments(code: string): string {
  return stripComments(code, "svelte");
}
