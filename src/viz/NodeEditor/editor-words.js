// @ts-check

/** The words for a screen reader, so an app can translate them. */
export const EDITOR_WORDS = {
  keys: "Arrow keys go through the nodes and along their links. Space selects.",
  editKeys:
    "Shift with an arrow key moves a node. C starts a link, and Enter ends it at another node. Delete removes.",
  /** @param {string} source @param {string} target @param {string} name */
  link: (source, target, name) =>
    `Link${name ? ` ${name}` : ""}, ${source} to ${target}`,
  /** @param {string} list */
  from: (list) => `From ${list}`,
  /** @param {string} list */
  to: (list) => `To ${list}`,
  /** @param {string} source @param {string} port */
  linking: (source, port) =>
    `Link from ${source}${port ? `, ${port}` : ""}. Go to a node and press Enter.`,
  /** @param {string} source @param {string} target */
  connected: (source, target) => `Linked ${source} to ${target}`,
  /** @param {string} source @param {string} target */
  refused: (source, target) => `${source} can't be linked to ${target}`,
  canceled: "Canceled",
  /** @param {number} x @param {number} y */
  moved: (x, y) => `Moved to ${x}, ${y}`,
  /** @param {number} nodes @param {number} links */
  removed: (nodes, links) => {
    const parts = [
      nodes > 0 && `${nodes} ${nodes === 1 ? "node" : "nodes"}`,
      links > 0 && `${links} ${links === 1 ? "link" : "links"}`,
    ];
    return `Removed ${parts.filter(Boolean).join(" and ")}`;
  },
  arranged: "Arranged",
  undone: "Undone",
  redone: "Redone",
};
