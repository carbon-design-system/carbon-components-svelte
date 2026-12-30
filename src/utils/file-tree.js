// @ts-check
import { nameEnd } from "./tree-edits.js";
import { byName } from "./tree-move.js";

/**
 * @typedef {object} Folder
 * @property {string} id
 * @property {string} text
 * @property {Folder[]} folders
 * @property {string[]} files
 */

/** @param {string} path */
export function parentPath(path) {
  return path.slice(0, path.lastIndexOf("/") + 1);
}

/** @param {{ text: string }} a @param {{ text: string }} b */
function compareText(a, b) {
  return byName.compare(a.text, b.text);
}

/**
 * Without the endings first: "pool.go" goes before "pool_test.go".
 * @param {{ text: string }} a
 * @param {{ text: string }} b
 */
function compareFiles(a, b) {
  return byName.compare(stem(a.text), stem(b.text)) || compareText(a, b);
}

/** @param {string} name */
function stem(name) {
  return name.slice(0, nameEnd(name, false));
}

/**
 * @param {ReadonlyArray<string>} paths
 * @param {import("./file-tree.js").FileTreeOptions} options
 * @returns {import("./file-tree.js").FileTreeModel}
 */
export function toFileTree(paths, { joinFolders, getIcon, lazy }) {
  /** @type {Folder} */
  const root = { id: "", text: "", folders: [], files: [] };
  /** @type {Map<string, Folder>} */
  const folders = new Map();
  /** @type {Map<string, string>} */
  const joined = new Map();
  const files = new Set(paths);

  for (const path of files) {
    let parent = root;
    let start = 0;
    let end = path.indexOf("/");
    while (end !== -1) {
      // A path can start with a slash, or have two in a row.
      if (end > start) {
        const id = path.slice(0, end);
        let folder = folders.get(id);
        if (!folder) {
          folder = {
            id,
            text: path.slice(start, end),
            folders: [],
            files: [],
          };
          folders.set(id, folder);
          parent.folders.push(folder);
        }
        parent = folder;
      }
      start = end + 1;
      end = path.indexOf("/", start);
    }
    if (start < path.length) parent.files.push(path);
  }

  /**
   * @param {Folder} first
   * @returns {import("./file-tree.js").FileTreeNode}
   */
  function toFolderNode(first) {
    let folder = first;
    let { text } = first;
    const shared = [];
    while (
      joinFolders &&
      folder.folders.length === 1 &&
      folder.files.length === 0
    ) {
      shared.push(folder.id);
      [folder] = folder.folders;
      text += ` / ${folder.text}`;
    }
    const { id } = folder;
    for (const sharedId of shared) joined.set(sharedId, id);
    const nodes = toNodes(folder);
    return {
      id,
      text,
      icon: getIcon(id, true),
      ...(folder !== first && { editText: folder.text }),
      ...(lazy && nodes.length === 0 ? { hasChildren: true } : { nodes }),
    };
  }

  /**
   * @param {Folder} folder
   * @returns {import("./file-tree.js").FileTreeNode[]}
   */
  function toNodes(folder) {
    return [
      ...folder.folders.map(toFolderNode).sort(compareText),
      ...folder.files
        .filter((id) => !folders.has(id))
        .map((id) => ({
          id,
          text: id.slice(id.lastIndexOf("/") + 1),
          icon: getIcon(id, false),
        }))
        .sort(compareFiles),
    ];
  }

  return {
    nodes: toNodes(root),
    joined,
    has: (id) => files.has(id) || folders.has(id),
  };
}

/**
 * @param {Iterable<readonly [path: string, count: number]>} entries
 * @returns {Map<string, number>}
 */
export function countByFolder(entries) {
  /** @type {Map<string, number>} */
  const counts = new Map();
  for (const [path, count] of entries) {
    let end = path.indexOf("/", 1);
    while (end !== -1) {
      const id = path.slice(0, end);
      counts.set(id, (counts.get(id) ?? 0) + count);
      end = path.indexOf("/", end + 1);
    }
  }
  return counts;
}

/**
 * @param {string} id
 * @param {ReadonlyArray<{ from: string; to: string }>} changes
 * @returns {string}
 */
export function newPath(id, changes) {
  let path = id;
  for (const { from, to } of changes) {
    if (path === from || path.startsWith(`${from}/`)) {
      path = to + path.slice(from.length);
    }
  }
  return path;
}
