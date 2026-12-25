import { render, screen, waitFor } from "@testing-library/svelte";
import { get } from "svelte/store";
import { createUnsavedChanges } from "../../src/UnsavedChanges/unsaved-changes.js";
import { user } from "../utils/user";
import Fixture from "./UnsavedChangesSave.test.svelte";

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const save = () => button("Save and leave");

type Props = {
  save?: () => boolean | Promise<boolean>;
  onError?: (error: unknown) => void;
  invalidAfterSave?: boolean;
};

async function leave(props: Props) {
  const store = createUnsavedChanges();
  render(Fixture, { store, ...props });
  const name = screen.getByLabelText("Name");
  await user.type(name, "Ada");
  const decision = store.guard();
  await screen.findByRole("alertdialog");
  return { store, name, decision };
}

describe("UnsavedChangesPrompt save", () => {
  it("offers three buttons, with focus on the first", async () => {
    await leave({ save: () => true });

    const names = Array.from(
      document.querySelectorAll(".bx--modal-footer button"),
      (node) => node.textContent?.trim(),
    );
    expect(names).toEqual(["Keep editing", "Discard", "Save and leave"]);
    await waitFor(() => expect(button("Keep editing")).toHaveFocus());
  });

  it.each([
    ["Keep editing", false],
    ["Discard", true],
  ])("%s answers %s without saving", async (name, expected) => {
    const spy = vi.fn(() => true);
    const { decision, store } = await leave({ save: spy });

    await user.click(button(name));
    expect(await decision).toBe(expected);
    expect(get(store.dirty)).toBe(!expected);
    expect(spy).not.toHaveBeenCalled();
  });

  it("stays open and busy while it saves, then leaves", async () => {
    let finish: (saved: boolean) => void = () => {};
    const { decision, store } = await leave({
      save: () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    });
    const saved = vi.fn();
    store.onSaved(saved);
    await user.click(save());

    expect(button(/Saving/)).toBeDisabled();
    expect(button("Keep editing")).toBeDisabled();
    expect(button("Discard")).toBeDisabled();
    await user.keyboard("{Escape}");
    await user.click(screen.getByLabelText("Close the modal"));
    expect(document.querySelector(".bx--modal")).toHaveClass("is-visible");

    finish(true);
    expect(await decision).toBe(true);
    expect(get(store.dirty)).toBe(false);
    expect(saved).toHaveBeenCalledTimes(1);
    expect(document.querySelector(".bx--modal")).not.toHaveClass("is-visible");
  });

  it("stays on the page at the first error of the form when it returns false", async () => {
    const { decision, store } = await leave({
      save: () => Promise.resolve(false),
      invalidAfterSave: true,
    });
    await user.click(save());

    expect(await decision).toBe(false);
    expect(get(store.dirty)).toBe(true);
    await waitFor(() => expect(screen.getByLabelText("Owner")).toHaveFocus());

    // The next Keep editing goes back to where the user was.
    const name = screen.getByLabelText("Name");
    name.focus();
    store.guard();
    await screen.findByRole("alertdialog");
    await user.click(button("Keep editing"));
    await waitFor(() => expect(name).toHaveFocus());
  });

  it.each([
    [
      "throws",
      () => {
        throw new Error("offline");
      },
    ],
    ["rejects", () => Promise.reject(new Error("offline"))],
  ])("reports the error and stays when it %s", async (_, failing) => {
    const onError = vi.fn();
    const { decision, name } = await leave({ save: failing, onError });
    await user.click(save());

    expect(await decision).toBe(false);
    expect(onError).toHaveBeenCalledExactlyOnceWith(new Error("offline"));
    await waitFor(() => expect(name).toHaveFocus());
  });
});
