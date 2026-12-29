import fs from "node:fs";
import path from "node:path";
import { markupVisitorKeys, parse, walk } from "svelte-ast";
import { formatShortcut } from "../../src/utils/keyboard-shortcut.js";
import { createFormatter } from "./format.ts";
import { readFrontmatter, splitFrontmatter } from "./frontmatter.ts";
import { parsesAsSvelte } from "./markdown.ts";
import { iconPackages, libraryExports } from "./package-exports.ts";
import { stripDocsOnly } from "./strip-docs-only.ts";

const formatSvelte = createFormatter("svelte");
const formatMarkdownText = createFormatter("md", ["--prose-wrap=never"]);
const formatMarkdownPlain = createFormatter("md", [
  "--prose-wrap=never",
  "--embedded-language-formatting=off",
]);

export type ComponentApiProp = {
  name: string;
  description?: string;
  type?: string;
  value?: unknown;
  isRequired?: boolean;
  reactive?: boolean;
};

export type ComponentApiTypedef = {
  ts?: string;
};

export type ComponentApiSlot = {
  default?: boolean;
  name?: string | null;
  slot_props?: string;
};

export type ComponentApiEvent = {
  type?: string;
  name?: string;
  detail?: string;
  description?: string;
};

export type ComponentApiEntry = {
  moduleName: string;
  filePath: string;
  props: ComponentApiProp[];
  typedefs: ComponentApiTypedef[];
  slots: ComponentApiSlot[];
  events: ComponentApiEvent[];
  rest_props?: { type: string; name: string };
};

type ComponentApiFile = {
  components: ComponentApiEntry[];
};

const TAG_LINE_RE = /^\s*</;
const WHITESPACE_RE = /\s+/;

const DOC_KBD_RE = /<DocKbd\b\s+label\s*=\s*(["'])(.*?)\1\s*\/>/g;
const DOC_KBD_SHORTCUT_RE =
  /<DocKbd\b\s+shortcut="([^"]+)"[^>]*\/>(?: on your platform)?/g;

const KBD_HTML_ESCAPE_AMP = /&/g;
const KBD_HTML_ESCAPE_LT = /</g;
const KBD_HTML_ESCAPE_GT = />/g;
const MD_LINE_OPENS_KBD_RE = /^<kbd\b/i;
const MD_LINE_OPENS_KBD_CLOSE_RE = /^<\/kbd>/i;

export const LEADING_SVELTE_SCRIPT_BLOCK_RE =
  /^\s*<script\b[\s\S]*?<\/script[^>]*>\s*\n*/i;
const FILE_SOURCE_SRC_ATTR_RE = /src="([^"]+)"/i;
const FILE_SOURCE_START_RE = /^\s*<FileSource\b/;
const HAS_SCRIPT_TAG_RE = /<script\b/i;

export const componentApi = JSON.parse(
  fs.readFileSync(
    new URL("../src/COMPONENT_API.json", import.meta.url),
    "utf8",
  ),
) as ComponentApiFile;

const componentNames = new Set(
  componentApi.components.map((c) => c.moduleName),
);

const vizNames = new Set(
  componentApi.components
    .filter((c) => c.filePath.startsWith("src/viz/"))
    .map((c) => c.moduleName),
);

const HTML_COMMENT_RE = /<!--[\s\S]*?-->/g;
const ATX_HEADING_RE = /^(#{1,6})(\s+)(.*)$/;

function escapeKbdInnerText(label: string) {
  return label
    .replace(KBD_HTML_ESCAPE_AMP, "&amp;")
    .replace(KBD_HTML_ESCAPE_LT, "&lt;")
    .replace(KBD_HTML_ESCAPE_GT, "&gt;");
}

const kbd = (label: string) => `<kbd>${escapeKbdInnerText(label)}</kbd>`;

/** Markdown has no platform to read, so a shortcut names the keys of both. */
export function convertDocKbdToKbdForMarkdown(body: string) {
  return body
    .replace(DOC_KBD_RE, (_m, _quote, label: string) => kbd(label))
    .replace(DOC_KBD_SHORTCUT_RE, (_m, shortcut: string) => {
      const [apple, other] = [true, false].map((apple) =>
        kbd(formatShortcut(shortcut, { apple }).join("+")),
      );
      return `${apple} on Apple platforms and ${other} elsewhere`;
    });
}

function lineOpensKbdMarkdownHtml(line: string) {
  const t = line.trimStart();
  return MD_LINE_OPENS_KBD_RE.test(t) || MD_LINE_OPENS_KBD_CLOSE_RE.test(t);
}

export function inlineFileSources(body: string) {
  const lines = body.split("\n");
  const out: string[] = [];

  let inFence = false;
  const isFence = (line: string) => line.trimStart().startsWith("```");

  for (const line of lines) {
    if (isFence(line)) {
      inFence = !inFence;
      out.push(line);
      continue;
    }

    const trimmed = line.trimStart();
    if (
      inFence ||
      !FILE_SOURCE_START_RE.test(trimmed) ||
      !trimmed.includes("src=") ||
      !trimmed.includes("/>")
    ) {
      out.push(line);
      continue;
    }

    const srcMatch = line.match(FILE_SOURCE_SRC_ATTR_RE);
    const src = srcMatch?.[1];
    if (!src) {
      out.push(line);
      continue;
    }

    const rel = src.startsWith("/") ? src.slice(1) : src;
    const filePath = path.join("src/pages", `${rel}.svelte`);

    try {
      const source = stripDocsOnly(fs.readFileSync(filePath, "utf8"));
      out.push("```svelte");
      out.push(source.trimEnd());
      out.push("```");
      out.push("");
    } catch {
      out.push(line);
    }
  }

  return out.join("\n");
}

function isIconName(text: string): boolean {
  return iconPackages.has(text) && !componentNames.has(text);
}

function injectImportsIntoSvelteSnippet(code: string): string {
  const trimmed = code.trimStart();
  if (HAS_SCRIPT_TAG_RE.test(code)) return code;
  if (FILE_SOURCE_START_RE.test(trimmed)) return code;

  const inlineComponents = new Set<string>();
  const icons = new Set<string>();
  const actions = new Set<string>();

  try {
    const { fragment } = parse(code, { css: false });
    walk(
      fragment,
      {
        enter(node) {
          if (node.type === "Component") {
            if (isIconName(node.name)) icons.add(node.name);
            else if (componentNames.has(node.name)) {
              inlineComponents.add(node.name);
            }
          } else if (node.type === "ExpressionTag") {
            const expr = node.expression;
            if (expr.type === "Identifier" && isIconName(expr.name)) {
              icons.add(expr.name);
            }
          } else if (
            node.type === "UseDirective" &&
            libraryExports(".").has(node.name)
          ) {
            actions.add(node.name);
          }
        },
      },
      markupVisitorKeys,
    );
  } catch {
    return code;
  }

  const names = [...inlineComponents, ...actions].sort();
  const ccsImports = names.filter((name) => !vizNames.has(name));
  const vizImports = names.filter((name) => vizNames.has(name));
  const iconImports = [...icons].sort();

  if (names.length === 0 && iconImports.length === 0) return code;

  const scriptLines = [
    "<script>",
    ...(ccsImports.length
      ? [
          `  import { ${ccsImports.join(", ")} } from "carbon-components-svelte";`,
        ]
      : []),
    ...(vizImports.length
      ? [
          `  import { ${vizImports.join(", ")} } from "carbon-components-svelte/viz";`,
        ]
      : []),
    ...iconImports.map(
      (icon) =>
        `  import ${icon} from "${iconPackages.get(icon)}/${icon}.svelte";`,
    ),
    "</script>",
    "",
  ];

  return scriptLines.join("\n") + code.trimStart();
}

export function fenceInlineSvelte(body: string) {
  const lines = body.split("\n");
  const out: string[] = [];

  let inCodeFence = false;
  let inSvelteFence = false;
  /** The example's lines so far, to tell when its markup has closed. */
  let example: string[] = [];

  const isFence = (line: string) => line.trimStart().startsWith("```");
  const isTagLine = (line: string) => TAG_LINE_RE.test(line);

  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx];
    if (isFence(line)) {
      if (inSvelteFence) {
        out.push("```");
        inSvelteFence = false;
      }
      inCodeFence = !inCodeFence;
      out.push(line);
      continue;
    }

    if (
      !inCodeFence &&
      !inSvelteFence &&
      isTagLine(line) &&
      !lineOpensKbdMarkdownHtml(line)
    ) {
      out.push("```svelte");
      inSvelteFence = true;
      example = [];
    }

    if (inSvelteFence) {
      out.push(line);
      example.push(line);

      // The example ends at a blank line once its tags have closed, as the
      // page compiler ends it: `<Slider` ... `/>` spans lines.
      const nextLine = lines[idx + 1] ?? "";
      if (nextLine.trim() === "" && parsesAsSvelte(example.join("\n"))) {
        out.push("```");
        inSvelteFence = false;
      }
      continue;
    }

    out.push(line);
  }

  if (inSvelteFence) out.push("```");

  return out.join("\n");
}

type MdChunk =
  | { type: "line"; line: string }
  | {
      type: "fence";
      open: string;
      close: string | null;
      lang: string;
      code: string;
    };

export async function formatSvelteFences(markdown: string) {
  const lines = markdown.split("\n");

  const chunks: MdChunk[] = [];
  const isFenceLine = (line: string) => line.trimStart().startsWith("```");

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!isFenceLine(line)) {
      chunks.push({ type: "line", line });
      continue;
    }

    const open = line;
    const info = line.trim().slice(3).trim();
    const lang = info.split(WHITESPACE_RE)[0]?.toLowerCase() ?? "";

    const codeLines: string[] = [];
    let close: string | null = null;

    for (let j = i + 1; j < lines.length; j++) {
      if (isFenceLine(lines[j])) {
        close = lines[j];
        i = j;
        break;
      }
      codeLines.push(lines[j]);
    }

    if (close === null) i = lines.length;

    chunks.push({
      type: "fence",
      open,
      close,
      lang,
      code: codeLines.join("\n"),
    });
  }

  const fenceChunks = chunks.filter(
    (c): c is Extract<MdChunk, { type: "fence" }> => c.type === "fence",
  );
  const svelteFences = fenceChunks.filter((c) => c.lang === "svelte");

  const formattedCodes = await Promise.all(
    svelteFences.map(async (c) => {
      try {
        const injected = injectImportsIntoSvelteSnippet(c.code);
        const formatted = await formatSvelte(injected);
        return String(formatted).trimEnd();
      } catch {
        return null;
      }
    }),
  );

  const out: string[] = [];
  let formattedIdx = 0;

  for (const chunk of chunks) {
    if (chunk.type === "line") {
      out.push(chunk.line);
      continue;
    }

    out.push(chunk.open);
    const formatted =
      chunk.lang === "svelte" ? formattedCodes[formattedIdx++] : null;
    const code = formatted ?? chunk.code;
    if (code) out.push(...code.split("\n"));
    if (chunk.close !== null) out.push(chunk.close);
  }

  return out.join("\n");
}

/**
 * Pass `embeddedCode: false` to leave the code in fences as written. The
 * formatter otherwise reformats it, which turns a deliberate fragment such as an
 * unclosed `<html>` tag into a complete element.
 */
export async function formatMarkdown(
  markdown: string,
  { embeddedCode = true }: { embeddedCode?: boolean } = {},
) {
  try {
    const formatted = await (
      embeddedCode ? formatMarkdownText : formatMarkdownPlain
    )(markdown);
    return `${String(formatted).trimEnd()}\n`;
  } catch {
    return markdown;
  }
}

/** Some clients read UTF-8 as Windows-1252 and show mojibake. */
export function asciiNormalizeGeneratedMarkdown(text: string): string {
  return text
    .replaceAll("\u2014", "--") // em dash
    .replaceAll("\u2013", "-") // en dash
    .replaceAll("\u2212", "-") // minus sign
    .replaceAll("\u2018", "'")
    .replaceAll("\u2019", "'")
    .replaceAll("\u201c", '"')
    .replaceAll("\u201d", '"')
    .replaceAll("\u2026", "...")
    .replaceAll("\u00a0", " ")
    .replaceAll("\u2318", "Cmd")
    .replaceAll("\u2325", "Option")
    .replaceAll("\u21e7", "Shift")
    .replaceAll("\u238b", "Esc")
    .replaceAll("\ufeff", "");
}

export function shiftMarkdownHeadings(md: string) {
  const lines = md.split("\n");
  let inFence = false;
  const isFence = (line: string) => line.trimStart().startsWith("```");

  return lines
    .map((line: string) => {
      if (isFence(line)) {
        inFence = !inFence;
        return line;
      }
      if (inFence) return line;
      if (ATX_HEADING_RE.test(line)) return `#${line}`;
      return line;
    })
    .join("\n");
}

/** Removes HTML comments, repeating so a removal cannot leave a new one. */
function stripHtmlComments(text: string) {
  let out = text;
  let prev: string;
  do {
    prev = out;
    out = out.replace(HTML_COMMENT_RE, "");
  } while (out !== prev);
  return out;
}

/**
 * Drops the markup a guide renders as a live demo (a component or an HTML
 * block outside a code fence) and its HTML comments, which have no meaning
 * in Markdown. Run it after
 * `<FileSource>` is inlined and `<DocKbd>` is converted, so the code
 * examples stay as fences and `<kbd>` stays as prose.
 */
function stripRenderedMarkup(body: string) {
  const out: string[] = [];
  let inFence = false;
  /** The lines of the demo being dropped, kept until its markup closes. */
  let demo: string[] = [];

  for (const line of body.split("\n")) {
    if (demo.length === 0 && line.trimStart().startsWith("```")) {
      inFence = !inFence;
      out.push(line);
      continue;
    }
    if (inFence) {
      out.push(line);
      continue;
    }

    const text = stripHtmlComments(line).trimEnd();

    if (
      demo.length === 0 &&
      TAG_LINE_RE.test(text) &&
      !lineOpensKbdMarkdownHtml(text)
    ) {
      demo = [text];
    } else if (demo.length > 0) {
      demo.push(text);
    } else {
      if (text.trim() === "" && out.at(-1)?.trim() === "") continue;
      out.push(text);
      continue;
    }

    if (parsesAsSvelte(demo.join("\n"))) demo = [];
  }

  // Markup that never closed is prose, not a demo: keep it.
  out.push(...demo);

  return out.join("\n");
}

/**
 * Renders a guide page (`src/pages/<name>.md`) to Markdown with the same
 * steps as a component page: the frontmatter is split off (its `title`
 * becomes the heading), `<FileSource>` is inlined, and Svelte fences,
 * Markdown, and characters are normalized. Returns the title and the Markdown.
 */
export async function renderGuideMarkdown(source: string, name: string) {
  const { body } = splitFrontmatter(source);
  const meta: Record<string, unknown> = readFrontmatter(source, name);
  const title = typeof meta.title === "string" ? meta.title : name;
  const description =
    typeof meta.description === "string" ? `\n\n${meta.description}` : "";

  const content = stripRenderedMarkup(
    inlineFileSources(
      convertDocKbdToKbdForMarkdown(
        body.replace(LEADING_SVELTE_SCRIPT_BLOCK_RE, ""),
      ),
    ),
  );

  const md = `# ${title}${description}\n\n${content.trim()}`;
  const svelteFormatted = await formatSvelteFences(md);
  return {
    title,
    md: asciiNormalizeGeneratedMarkdown(
      await formatMarkdown(svelteFormatted, { embeddedCode: false }),
    ),
  };
}
