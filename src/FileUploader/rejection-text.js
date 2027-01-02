// @ts-check
import { formatFileSize } from "../utils/format-file-size.js";
import { fileTypeName, typeList } from "./file-types.js";

/**
 * @param {ReadonlyArray<File>} files
 * @param {import("../utils/admit-files.js").FileLimits} limits
 * @param {string} [locale]
 */
function sizeText(files, { minFileSize, maxFileSize }, locale) {
  const [file] = files;
  const isTooSmall = minFileSize !== undefined && file.size < minFileSize;
  const limit = formatFileSize((isTooSmall ? minFileSize : maxFileSize) ?? 0, {
    locale,
  });
  if (files.length > 1) {
    return `${files.length.toLocaleString(locale)} files don't have the right size.`;
  }
  if (file.size === 0) return `${file.name} is empty.`;
  const size = `${file.name} is ${formatFileSize(file.size, { locale })}.`;
  return isTooSmall
    ? `${size} The minimum is ${limit}.`
    : `${size} The limit is ${limit}.`;
}

/**
 * Say why `files` were refused and what to do instead.
 * @type {typeof import("./rejection-text.js").fileRejectionText}
 */
export function fileRejectionText(files, reason, limits, locale) {
  const isOne = files.length === 1;
  const name = isOne
    ? files[0].name
    : `${files.length.toLocaleString(locale)} files`;
  if (reason === "size") return sizeText(files, limits, locale);
  if (reason === "type") {
    const types = typeList(limits.accept ?? []);
    return `${name} can't be added.${types ? ` Use ${types}.` : ""}`;
  }
  if (reason === "duplicate") {
    return `${name} ${isOne ? "is" : "are"} already added.`;
  }
  if (reason === "count") {
    const max = limits.maxFiles ?? 1;
    return `${name} ${isOne ? "wasn't" : "weren't"} added. The limit is ${max.toLocaleString(locale)} ${max === 1 ? "file" : "files"}.`;
  }
  if (reason === "folder") return `${name} can't be read.`;
  return `${name} can't be added.`;
}

/**
 * The same for one file whose name stands above the text.
 * @type {typeof import("./rejection-text.js").fileRejectionReason}
 */
export function fileRejectionReason(file, reason, limits, locale) {
  const { minFileSize, maxFileSize } = limits;
  if (reason === "size") {
    if (file.size === 0) return "The file is empty. It may still be syncing.";
    const size = formatFileSize(file.size, { locale });
    return minFileSize !== undefined && file.size < minFileSize
      ? `${size}, the minimum is ${formatFileSize(minFileSize, { locale })}.`
      : `${size}, the limit is ${formatFileSize(maxFileSize ?? 0, { locale })}.`;
  }
  if (reason === "type") {
    const type = fileTypeName(file);
    const types = typeList(limits.accept ?? []);
    return `${type ? `${type} files` : "This type"} can't be added.${types ? ` Use ${types}.` : ""}`;
  }
  if (reason === "duplicate") return "Already added.";
  if (reason === "count") {
    const max = limits.maxFiles ?? 1;
    return `The limit is ${max.toLocaleString(locale)} ${max === 1 ? "file" : "files"}.`;
  }
  if (reason === "folder") return "The folder can't be read.";
  return "The file can't be added.";
}
