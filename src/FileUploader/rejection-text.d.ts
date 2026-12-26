import type { FileLimits, FileRejection } from "../utils/admit-files.js";

/**
 * Say why `files` were refused and what to do instead. All of them have the
 * same `reason`.
 */
export function fileRejectionText(
  files: ReadonlyArray<File>,
  reason: FileRejection["reason"],
  limits: FileLimits,
): string;
