/**
 * The files of a drop that has folders in it, with the content of each folder
 * and its subfolders in the folder's place. Each of those files has its path
 * in `webkitRelativePath`, as one picked with a file input has. `unreadable`
 * holds an empty `File` for each folder that can't be read.
 *
 * Returns `null` when the drop has no folder. Call it before the first
 * `await` of the drop handler.
 */
export function readDroppedFolders(
  dataTransfer: DataTransfer | null,
): Promise<{ files: File[]; unreadable: File[] }> | null;
