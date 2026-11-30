/**
 * Removes `/** ... *\/` doc comments from published `.js` and `.svelte`
 * source. They only feed sveld, which has already written the `.d.ts` files
 * (the source of editor hovers) by the time this runs, and bundlers drop
 * them anyway, so they are dead weight in the tarball.
 *
 * Comments are located by parsing the file with svelte-ast, so
 * `/**` inside strings, templates and regexes is never touched. In a
 * component that covers its scripts and the expressions and tags in its
 * markup, such as a `{/** @type {X} *\/ (value)}` cast. Plain `/* *\/`
 * comments (pure annotations, lint suppressions), line comments, markup
 * comments (`svelte-ignore`) and CSS comments are kept.
 * scripts/strip-doc-comments.ts verifies every rewrite compiles to the same
 * code before writing it.
 */
import { parse, parseModule } from "svelte-ast";

/** What `code` is: a plain module, or a component. */
type SourceKind = "js" | "svelte";

/** Every comment in `code`, in source order, with offsets into it. */
function comments(code: string, kind: SourceKind) {
  return kind === "svelte"
    ? parse(code, { css: false }).comments
    : parseModule(code).comments;
}

export function docCommentRanges(
  code: string,
  kind: SourceKind = "js",
): [number, number][] {
  return comments(code, kind)
    .filter(
      (comment) =>
        comment.type === "Block" &&
        code.startsWith("/**", comment.start) &&
        !code.startsWith("/**/", comment.start),
    )
    .map((comment) => [comment.start, comment.end]);
}

export function stripDocComments(
  code: string,
  kind: SourceKind = "js",
): string {
  let out = "";
  let cursor = 0;

  for (const [start, end] of docCommentRanges(code, kind)) {
    if (start < cursor) continue;
    const lineStart = code.lastIndexOf("\n", start - 1) + 1;
    const newline = code.indexOf("\n", end);
    const lineEnd = newline === -1 ? code.length : newline + 1;
    const ownsLine =
      code.slice(lineStart, start).trim() === "" &&
      code.slice(end, lineEnd).trim() === "";

    if (ownsLine) {
      out += code.slice(cursor, lineStart);
      cursor = lineEnd;
    } else {
      // A multi-line comment counts as a line terminator for ASI, so keep one.
      out += code.slice(cursor, start);
      out += code.slice(start, end).includes("\n") ? "\n" : "";
      cursor = end;
    }
  }

  return out + code.slice(cursor);
}

export function stripSvelteDocComments(code: string): string {
  return stripDocComments(code, "svelte");
}
