/** A name for a state of the table. */
export interface ToolbarView<
  State extends Record<string, any> = Record<string, any>,
> {
  id: string;
  name: string;
  /**
   * The state of the table, without the page and the selection. A key that is
   * missing has the value of the first view.
   */
  state: Partial<State>;
  /**
   * Lists the view under "Shared", or under "Yours" with `false`. Unset, it
   * comes before both.
   */
  shared?: boolean;
  /** The view can't be saved over, renamed or deleted. */
  locked?: boolean;
}

/** What a view keeps: all but the page and the selection. */
export function keptState<State extends Record<string, any>>(
  state: State,
): Partial<State>;

/** The whole state of a view, with what it lacks from the first view. */
export function stateOfView<State extends Record<string, any>>(
  view: ToolbarView<State>,
  views: ReadonlyArray<ToolbarView<State>>,
): Partial<State>;

/**
 * Whether a table shows a view as it was saved. A key that no view has, such
 * as a new filter, is no difference.
 */
export function isAsSaved<State extends Record<string, any>>(
  state: State,
  saved: Partial<State>,
): boolean;
