import { screen } from "@testing-library/svelte";
import { rect } from "../utils/rect";

/**
 * A 1000 x 600 window. The box is 400 x 100; the popover opens 160px tall
 * below a 40px anchor, so it runs past the box.
 */
export function stubClippedWindow() {
  vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(
    1000,
  );
  vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(
    600,
  );
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    function (this: HTMLElement) {
      if (this.dataset.testid === "box")
        return rect({ width: 400, height: 100 });
      if (this.id === "pop") return rect({ top: 40, width: 200, height: 160 });
      return rect({ width: 40, height: 40 });
    },
  );
}

/** Makes the box clip what runs past it. */
export function clipBox() {
  const box = screen.getByTestId("box");
  box.style.overflowX = "hidden";
  box.style.overflowY = "hidden";
  Object.defineProperty(box, "clientWidth", { value: 400 });
  Object.defineProperty(box, "clientHeight", { value: 100 });
}
