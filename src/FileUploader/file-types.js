// @ts-check

const GROUPS = new Map([
  ["image/*", "images"],
  ["video/*", "videos"],
  ["audio/*", "audio files"],
  ["text/*", "text files"],
]);

const OFFICE = "application/vnd.openxmlformats-officedocument.";

/**
 * The MIME type a browser gives a file with this ending. Only the ones
 * browsers agree on, so a wrong guess never says that a file won't fit.
 */
const MIME_TYPES = new Map([
  [".pdf", "application/pdf"],
  [".doc", "application/msword"],
  [".docx", `${OFFICE}wordprocessingml.document`],
  [".xls", "application/vnd.ms-excel"],
  [".xlsx", `${OFFICE}spreadsheetml.sheet`],
  [".ppt", "application/vnd.ms-powerpoint"],
  [".pptx", `${OFFICE}presentationml.presentation`],
  [".txt", "text/plain"],
  [".png", "image/png"],
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".gif", "image/gif"],
  [".svg", "image/svg+xml"],
  [".webp", "image/webp"],
  [".mp4", "video/mp4"],
]);

const NAMES = new Map([
  [".doc", "Word"],
  [".docx", "Word"],
  [".xls", "Excel"],
  [".xlsx", "Excel"],
  [".ppt", "PowerPoint"],
  [".pptx", "PowerPoint"],
  [".jpg", "JPEG"],
]);

const PLAIN_SUBTYPE = /^[a-z]+\/([a-z0-9]+)(?:\+[a-z]+)?$/;

/**
 * @param {string | ReadonlyArray<string>} accept
 * @returns {string[]}
 */
function tokensOf(accept) {
  return (typeof accept === "string" ? accept.split(",") : accept)
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * The name people know a type by, or `undefined` for a MIME type without
 * one, such as `application/octet-stream`.
 * @param {string} token
 * @returns {string | undefined}
 */
function typeName(token) {
  if (token.startsWith(".")) {
    return NAMES.get(token) ?? token.slice(1).toUpperCase();
  }
  const group = GROUPS.get(token);
  if (group) return group;
  for (const [ending, type] of MIME_TYPES) {
    if (type === token) return typeName(ending);
  }
  return PLAIN_SUBTYPE.exec(token)?.[1].toUpperCase();
}

/** @type {typeof import("./file-types.js").typeList} */
export function typeList(accept) {
  const names = [...new Set(tokensOf(accept).map(typeName))];
  if (names.includes(undefined)) return "";
  const last = names.pop() ?? "";
  return names.length > 0 ? `${names.join(", ")} or ${last}` : last;
}

/** @type {typeof import("./file-types.js").fileTypeName} */
export function fileTypeName({ name }) {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? typeName(name.slice(dot).toLowerCase()) : undefined;
}

/** @type {typeof import("./file-types.js").isRefusedType} */
export function isRefusedType(type, accept) {
  const tokens = tokensOf(accept);
  if (!type || tokens.length === 0) return false;
  return tokens.every((token) => {
    if (token.endsWith("/*")) return !type.startsWith(token.slice(0, -1));
    const accepted = token.startsWith(".") ? MIME_TYPES.get(token) : token;
    return accepted !== undefined && accepted !== type;
  });
}
