type CommentKey = string | number;

export interface CommentFocus {
  /** The element of a comment, by its `id`. */
  itemOf(id: CommentKey | undefined): HTMLElement | undefined;
  /** Focus a comment, which is no tab stop. */
  focusItem(item: HTMLElement | undefined): void;
  /** Remember where "Delete" was pressed, since the page can ask first. */
  willDelete(id: CommentKey): void;
  /**
   * Call it before the page is patched. When the control that has the focus
   * goes, the focus goes to what is left at its place.
   */
  keep(comments: ReadonlyArray<{ id: CommentKey; deleted?: boolean }>): void;
}

/** Keeps the focus in a list of comments. */
export function createCommentFocus(
  getRoot: () => HTMLElement | null,
  /** What takes the focus when no comment is left that can. */
  getFallback: () => HTMLElement | null,
): CommentFocus;
