import { render, waitFor } from "@testing-library/svelte";
import DueScale from "carbon-components-svelte/DueLine/DueScale.svelte";

const HOUR = 3_600_000;
const FROM = Date.UTC(2026, 10, 3, 8);

describe("DueScale", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  // Svelte 3 and 4 append an iframe as wide as the element that
  // `bind:clientWidth` is on, next to the labels.
  it("shows the hours that the current time leaves room for", async () => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(800);
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
      function (this: Element) {
        return new DOMRect(0, 0, this.tagName === "IFRAME" ? 800 : 40, 16);
      },
    );
    const { container } = render(DueScale, {
      from: FROM,
      to: FROM + 8 * HOUR,
      now: FROM + 4 * HOUR,
      timeZone: "UTC",
    });

    await waitFor(() => {
      expect(
        container.querySelectorAll(
          ".bx--due-scale__hour:not(.bx--due-scale__hour--hidden)",
        ),
      ).toHaveLength(6);
    });
  });
});
