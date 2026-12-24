// @ts-check

/**
 * @template T
 * @param {(resolve: (value: T) => void, reject: (error: unknown) => void) => void} read
 * @returns {Promise<T>}
 */
function promisify(read) {
  return new Promise(read);
}

/**
 * Everything directly inside a folder. A reader hands out its entries in
 * batches (100 at a time in Chrome) and is done when one comes back empty.
 * @param {FileSystemDirectoryReader} reader
 * @param {FileSystemEntry[]} [entries] The ones read so far.
 * @returns {Promise<FileSystemEntry[]>}
 */
async function readEntries(reader, entries = []) {
  /** @type {FileSystemEntry[]} */
  const batch = await promisify((resolve, reject) =>
    reader.readEntries(resolve, reject),
  );
  if (batch.length === 0) return entries;
  entries.push(...batch);
  return readEntries(reader, entries);
}

/**
 * Set the path a file has when its folder is picked with a file input.
 * `webkitRelativePath` is a getter on the prototype and empty for a drop.
 * @param {File} file
 * @param {FileSystemEntry} entry
 * @returns {File}
 */
function withRelativePath(file, entry) {
  return Object.defineProperty(file, "webkitRelativePath", {
    value: entry.fullPath.slice(1),
    configurable: true,
  });
}

/**
 * @param {FileSystemDirectoryEntry} folder
 * @param {File[]} unreadable Collects the folders that can't be read.
 * @returns {Promise<File[]>}
 */
async function readFolder(folder, unreadable) {
  try {
    const entries = await readEntries(folder.createReader());
    const files = await Promise.all(
      entries.map(async (entry) =>
        entry.isDirectory
          ? readFolder(
              /** @type {FileSystemDirectoryEntry} */ (entry),
              unreadable,
            )
          : withRelativePath(
              await promisify((resolve, reject) =>
                /** @type {FileSystemFileEntry} */ (entry).file(
                  resolve,
                  reject,
                ),
              ),
              entry,
            ),
      ),
    );
    return files.flat();
  } catch {
    unreadable.push(withRelativePath(new File([], folder.name), folder));
    return [];
  }
}

/**
 * The files of a drop that has folders in it, with the content of each folder
 * and its subfolders in the folder's place. `null` without a folder, when
 * `dataTransfer.files` is all there is to read.
 *
 * The `DataTransfer` is empty once its event is over, so everything is taken
 * from it before the first `await`.
 *
 * @param {DataTransfer | null} dataTransfer
 * @returns {Promise<{ files: File[]; unreadable: File[] }> | null}
 */
export function readDroppedFolders(dataTransfer) {
  const items = Array.from(dataTransfer?.items ?? [])
    .filter((item) => item.kind === "file")
    .map((item) => ({
      entry: item.webkitGetAsEntry?.(),
      file: item.getAsFile(),
    }));
  if (!items.some(({ entry }) => entry?.isDirectory)) return null;

  /** @type {File[]} */
  const unreadable = [];
  return Promise.all(
    items.map(({ entry, file }) => {
      if (entry?.isDirectory) {
        return readFolder(
          /** @type {FileSystemDirectoryEntry} */ (entry),
          unreadable,
        );
      }
      return file ? [file] : [];
    }),
  ).then((files) => ({ files: files.flat(), unreadable }));
}
