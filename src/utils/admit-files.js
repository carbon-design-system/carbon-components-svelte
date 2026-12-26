// @ts-check
import { filterIncomingFiles } from "./filter-incoming-files.js";

/**
 * Sort picked or dropped files into those a field takes and those it refuses.
 * @type {typeof import("./admit-files.js").admitFiles}
 */
export function admitFiles(incoming, options) {
  const {
    accept,
    minFileSize,
    maxFileSize,
    preventDuplicate = false,
    multiple = false,
    maxFiles,
    validateFiles,
    existingFiles,
    unreadableFolders = [],
  } = options;
  const { accepted, rejected: filtered } = filterIncomingFiles(incoming, {
    accept,
    minFileSize,
    maxFileSize,
    preventDuplicate: preventDuplicate && multiple,
    existingFiles,
  });
  const validated = validateFiles ? validateFiles(accepted) : accepted;
  const kept = new Set(validated);

  // The count comes last, so single mode keeps the first valid file. A new
  // selection replaces the file in single mode, so only then none counts.
  const capacity = multiple
    ? (maxFiles ?? Infinity)
    : Math.min(maxFiles ?? 1, 1);
  const slots = Math.max(0, capacity - (multiple ? existingFiles.length : 0));
  const added = validated.slice(0, slots);

  return {
    added,
    files: multiple ? [...existingFiles, ...added] : added,
    rejected: [
      ...unreadableFolders.map((file) => ({
        file,
        reason: /** @type {const} */ ("folder"),
      })),
      ...filtered,
      ...accepted
        .filter((file) => !kept.has(file))
        .map((file) => ({ file, reason: /** @type {const} */ ("invalid") })),
      ...validated
        .slice(slots)
        .map((file) => ({ file, reason: /** @type {const} */ ("count") })),
    ],
  };
}
