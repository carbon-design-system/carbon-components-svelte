import { tick } from "svelte";

/** Settles the deferred `programmatic` close dispatch after `open` flips to false. */
export async function flushProgrammaticClose() {
  await tick();
  await tick();
}

/** Returns the `.bx--modal` overlay element. */
export function getOverlay() {
  const overlay = document.querySelector(".bx--modal");
  assert(overlay);
  return overlay;
}

/** Dispatches the `transform` `transitionend` that ends a modal's closing transition. */
export async function finishClose() {
  getOverlay().dispatchEvent(
    new TransitionEvent("transitionend", { propertyName: "transform" }),
  );
  await tick();
}

/**
 * Reports a closing transition on the dialog (jsdom has none), so focus is
 * restored only by `transitionend`. Restored after the test.
 */
export function reportClosingTransition() {
  const getComputedStyle = window.getComputedStyle.bind(window);
  const spy = vi
    .spyOn(window, "getComputedStyle")
    .mockImplementation((element, pseudo) =>
      element instanceof HTMLElement &&
      element.getAttribute("role") === "dialog"
        ? ({ transitionDuration: "0.24s" } as CSSStyleDeclaration)
        : getComputedStyle(element, pseudo),
    );
  onTestFinished(() => spy.mockRestore());
}
