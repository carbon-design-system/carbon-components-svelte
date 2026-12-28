// @depends-on src/** docs/src/pages/framed/**
import { readFileSync } from "node:fs";
import path from "node:path";
import { fireEvent, render } from "@testing-library/svelte";
import { type Component, tick } from "svelte";
import { stubIntersectionObserver } from "./utils/intersection-observer-mock";
import { user } from "./utils/user";

const FRAMED = "../docs/src/pages/framed/";
const modules = import.meta.glob<Component>(
  "../docs/src/pages/framed/**/*.svelte",
  { import: "default" },
);

/** The names of the examples whose source matches. */
const examples = (source: RegExp) =>
  Object.keys(modules)
    .filter((file) =>
      source.test(readFileSync(path.join(import.meta.dirname, file), "utf8")),
    )
    .map((file) => file.slice(FRAMED.length));

// A closed dialog is inert.
const buttonsIn = (root: ParentNode) =>
  [...root.querySelectorAll<HTMLElement>("button:not(:disabled)")].filter(
    (button) => button.closest("[inert]") === null,
  );

const DIALOG =
  "[role=dialog], [role=alertdialog], .bx--modal-container, dialog[open]";
const DISMISS = /^(cancel|close|discard|back|previous)\b/i;

const dismissButtons = () =>
  buttonsIn(document).filter(
    (button) =>
      button.closest(DIALOG) !== null &&
      DISMISS.test(
        button.getAttribute("aria-label") ?? button.textContent.trim(),
      ),
  );

type Act = (button: HTMLElement) => Promise<unknown>;

const click: Act = (button) => fireEvent.click(button);

/** Mounts an example and acts on one of its buttons. */
async function press(example: Component, index: number, act: Act) {
  const { unmount } = render(example);
  await tick();
  const button = buttonsIn(document)[index];
  if (button) await act(button);
  return unmount;
}

describe("docs examples", () => {
  beforeAll(() => {
    stubIntersectionObserver();
  });

  it("finds the buttons that dismiss a dialog", async () => {
    const example = await modules[`${FRAMED}Modal/ModalSmall.svelte`]();
    await press(example, 0, click);
    expect(dismissButtons().map((button) => button.textContent.trim())).toEqual(
      ["Close the modal", "Cancel"],
    );
  });

  it.each(examples(/<(\w*Modal|ModalFooter|Tearsheet|SidePanel|Dialog)\b/))(
    "%s has no dismiss button that does nothing",
    async (name) => {
      const example = await modules[FRAMED + name]();
      const dead = new Set<string>();

      // -1 presses nothing, for a dialog that starts open.
      const unmount = await press(example, -1, click);
      const triggers =
        dismissButtons().length > 0 ? [-1] : [...buttonsIn(document).keys()];
      unmount();

      for (const trigger of triggers) {
        let index = 0;
        let count = 0;
        do {
          // Each button gets a fresh mount, as the last one closed the dialog.
          // eslint-disable-next-line no-await-in-loop -- one mount at a time
          const unmountOpen = await press(example, trigger, click);
          const buttons = dismissButtons();
          count = buttons.length;
          if (count > 0) {
            const before = document.body.innerHTML;
            // eslint-disable-next-line no-await-in-loop -- one mount at a time
            await click(buttons[index]);
            if (document.body.innerHTML === before) {
              dead.add(buttons[index].outerHTML);
            }
          }
          unmountOpen();
          index++;
        } while (index < count);
      }

      expect([...dead]).toEqual([]);
    },
  );

  // The key handler of a wrapper can undo what the button's click did.
  it.each(examples(/role="button"/))(
    "%s does the same on Enter as on a click",
    async (name) => {
      const example = await modules[FRAMED + name]();
      const textAfter = async (act: Act) => {
        const unmount = await press(example, 0, act);
        const text = document.body.textContent;
        unmount();
        return text;
      };

      const clicked = await textAfter((button) => user.click(button));
      const entered = await textAfter((button) => {
        button.focus();
        return user.keyboard("{Enter}");
      });

      expect(entered).toBe(clicked);
    },
  );
});
