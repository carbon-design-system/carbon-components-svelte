/** The title and the search field above the options, in pixels. */
export const SHEET_TOP_HEIGHT: number;

/** Whether the window is a phone's: narrow, and used with a finger. */
export function isPhone(): boolean;

/**
 * Call `callback` now and whenever the window becomes a phone's or stops
 * being one.
 */
export function watchPhone(callback: (phone: boolean) => void): () => void;

export interface FullScreenParams {
  enabled: boolean;
  /** Close, Escape, or the phone's back button. */
  onClose: () => void;
  /** Set to `true` when typing opened it, so the search keeps the focus. */
  keepFocus: boolean;
  /** Takes the focus afterwards. */
  getFocusTarget: () => HTMLElement | null;
}

/**
 * Svelte action for the root of a list box: while `enabled`, it is a modal
 * dialog over the whole screen, above the on-screen keyboard.
 */
export function fullScreen(
  node: HTMLElement,
  params: FullScreenParams,
): {
  update: (params: FullScreenParams) => void;
  destroy: () => void;
};
