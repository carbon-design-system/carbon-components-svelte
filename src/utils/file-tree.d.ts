export type FileTreeNode = {
  id: string;
  text: string;
  icon?: any;
  editText?: string;
  hasChildren?: boolean;
  nodes?: FileTreeNode[];
};

export type FileTreeOptions = {
  /** Whether folders that hold one folder and nothing else are one row. */
  joinFolders: boolean;
  getIcon: (path: string, isFolder: boolean) => any;
  /** Whether a folder without files is one that isn't loaded. */
  lazy: boolean;
};

export type FileTreeModel = {
  nodes: FileTreeNode[];
  /** The folders without a row of their own, and the row they are in. */
  joined: ReadonlyMap<string, string>;
  has: (id: string) => boolean;
};

/** The path of the folder a file is in, with its slash. */
export function parentPath(path: string): string;

/**
 * The nodes of `TreeView` for a list of paths, folders first, then by name.
 * A path that ends with a slash is a folder.
 */
export function toFileTree(
  paths: ReadonlyArray<string>,
  options: FileTreeOptions,
): FileTreeModel;

/** The sum of the counts in each folder, at any depth. */
export function countByFolder(
  entries: Iterable<readonly [path: string, count: number]>,
): Map<string, number>;

/** A path after renames and moves of it, or of a folder it is in. */
export function newPath(
  id: string,
  changes: ReadonlyArray<{ from: string; to: string }>,
): string;
