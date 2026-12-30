export type EditorWords = {
  /** What the keys do, and what they do in an editor that isn't `readonly`. */
  keys: string;
  editKeys: string;
  /** `name` is empty for a link without one. */
  link: (source: string, target: string, name: string) => string;
  from: (list: string) => string;
  to: (list: string) => string;
  /** `port` is empty for a node with one. */
  linking: (source: string, port: string) => string;
  connected: (source: string, target: string) => string;
  refused: (source: string, target: string) => string;
  canceled: string;
  moved: (x: number, y: number) => string;
  removed: (nodes: number, links: number) => string;
  arranged: string;
  undone: string;
  redone: string;
};

export const EDITOR_WORDS: EditorWords;
