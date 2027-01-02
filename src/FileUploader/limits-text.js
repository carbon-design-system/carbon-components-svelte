// @ts-check
import { formatFileSize } from "../utils/format-file-size.js";
import { typeList } from "./file-types.js";

/** @type {typeof import("./limits-text.js").fileLimitsText} */
export function fileLimitsText(
  { accept = [], minFileSize, maxFileSize, maxFiles, multiple = false },
  locale,
) {
  const each = multiple ? " each" : "";
  const parts = [typeList(accept)];
  if (minFileSize !== undefined && minFileSize > 1) {
    parts.push(`at least ${formatFileSize(minFileSize, { locale })}${each}`);
  }
  if (maxFileSize !== undefined) {
    parts.push(`up to ${formatFileSize(maxFileSize, { locale })}${each}`);
  }
  if (multiple && maxFiles !== undefined) {
    parts.push(
      `${maxFiles.toLocaleString(locale)} ${maxFiles === 1 ? "file" : "files"} at most`,
    );
  }
  const text = parts.filter(Boolean).join(", ");
  return text && `${text.charAt(0).toUpperCase()}${text.slice(1)}.`;
}
