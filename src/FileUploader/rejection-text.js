// @ts-check
import { formatFileSize } from "../utils/format-file-size.js";

const FILE_GROUPS = new Map([
  ["image/*", "images"],
  ["video/*", "videos"],
  ["audio/*", "audio files"],
  ["text/*", "text files"],
]);

const PLAIN_SUBTYPE = /^[a-z]+\/([a-z0-9]+)(?:\+[a-z]+)?$/;

/**
 * The name people know a type by, or `undefined` for a MIME type without one,
 * such as `application/vnd.ms-excel`.
 * @param {string} token
 */
function typeName(token) {
  if (token.startsWith(".")) return token.slice(1).toUpperCase();
  const group = FILE_GROUPS.get(token);
  if (group) return group;
  return PLAIN_SUBTYPE.exec(token)?.[1].toUpperCase();
}

/**
 * "PEM, CRT or images". Empty when a type has no name people know, since
 * a shorter list would be wrong.
 * @param {string | ReadonlyArray<string>} accept
 */
function typeList(accept) {
  const tokens = (typeof accept === "string" ? accept.split(",") : accept)
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean);
  const names = [...new Set(tokens.map(typeName))];
  if (names.includes(undefined)) return "";
  const last = names.pop() ?? "";
  return names.length > 0 ? `${names.join(", ")} or ${last}` : last;
}

/**
 * @param {ReadonlyArray<File>} files
 * @param {import("../utils/admit-files.js").FileLimits} limits
 */
function sizeText(files, { minFileSize, maxFileSize }) {
  const [file] = files;
  const isTooSmall = minFileSize !== undefined && file.size < minFileSize;
  const limit = formatFileSize((isTooSmall ? minFileSize : maxFileSize) ?? 0);
  if (files.length > 1) {
    return `${files.length} files don't have the right size.`;
  }
  if (file.size === 0) return `${file.name} is empty.`;
  const size = `${file.name} is ${formatFileSize(file.size)}.`;
  return isTooSmall
    ? `${size} The minimum is ${limit}.`
    : `${size} The limit is ${limit}.`;
}

/**
 * Say why `files` were refused and what to do instead.
 * @type {typeof import("./rejection-text.js").fileRejectionText}
 */
export function fileRejectionText(files, reason, limits) {
  const isOne = files.length === 1;
  const name = isOne ? files[0].name : `${files.length} files`;
  if (reason === "size") return sizeText(files, limits);
  if (reason === "type") {
    const types = typeList(limits.accept ?? []);
    return `${name} can't be added.${types ? ` Use ${types}.` : ""}`;
  }
  if (reason === "duplicate") {
    return `${name} ${isOne ? "is" : "are"} already added.`;
  }
  if (reason === "count") {
    const max = limits.maxFiles ?? 1;
    return `${name} ${isOne ? "wasn't" : "weren't"} added. The limit is ${max} ${max === 1 ? "file" : "files"}.`;
  }
  if (reason === "folder") return `${name} can't be read.`;
  return `${name} can't be added.`;
}
