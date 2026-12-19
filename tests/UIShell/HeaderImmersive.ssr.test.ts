// @vitest-environment node
import { get } from "svelte/store";
import { shellImmersive } from "../../src/UIShell/nav-store.js";
import { renderSSR } from "../utils/ssr";
import Shell from "./HeaderImmersive.ssr.test.svelte";

describe("Header focus mode server render", () => {
  // The side nav and content come after the header, so the server can
  // render them in their final place: nothing moves on hydration.
  it.each([{ rail: false }, { rail: true }])(
    "renders the shell moved out and the content at the edge (%o)",
    ({ rail }) => {
      const { document } = renderSSR(Shell, { rail });

      expect(
        document
          .querySelector("header")
          ?.classList.contains("bx--header--immersive"),
      ).toBe(true);
      const nav = document.querySelector("nav");
      expect(nav?.classList.contains("bx--side-nav--immersive")).toBe(true);
      expect(nav?.classList.contains("bx--side-nav--peek")).toBe(false);
      const main = document.querySelector("main");
      expect(main?.classList.contains("bx--content--immersive")).toBe(true);
      expect(main?.style.marginInlineStart).toBe("0px");
      expect(
        document.querySelector(".bx--header__exit-immersive button"),
      ).not.toBeNull();
    },
  );

  it("does not carry focus mode into the next render", () => {
    renderSSR(Shell);
    expect(get(shellImmersive)).toBe(false);

    const { document } = renderSSR(Shell, { immersive: false });
    expect(
      document
        .querySelector("main")
        ?.classList.contains("bx--content--immersive"),
    ).toBe(false);
    expect(document.querySelector(".bx--header__exit-immersive")).toBeNull();
  });
});
