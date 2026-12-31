import { fireEvent, render, screen } from "@testing-library/svelte";
import { user } from "../utils/user";
import CommentField from "./CommentField.test.svelte";

const field = () => screen.getByRole("textbox");
const button = (name: string) => screen.queryByRole("button", { name });

describe("CommentField", () => {
  it("shows its buttons with the first character, not on focus", async () => {
    render(CommentField);

    await user.click(field());
    expect(button("Send")).toBeNull();
    await user.keyboard("a");
    expect(button("Send")).toBeEnabled();
    await user.keyboard("{Backspace}");
    expect(button("Send")).toBeNull();
  });

  it("holds Send while there are only spaces", async () => {
    const onSubmit = vi.fn();
    render(CommentField, { onSubmit });

    await user.type(field(), "  {Control>}{Enter}{/Control}");

    expect(button("Send")).toBeDisabled();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("sends from the button, clears the field and keeps the focus in it", async () => {
    const onSubmit = vi.fn();
    render(CommentField, { onSubmit });

    await user.type(field(), "one{Enter}two");
    await user.click(screen.getByRole("button", { name: "Send" }));

    expect(onSubmit.mock.calls).toEqual([[{ text: "one\ntwo", mentions: [] }]]);
    expect(field()).toHaveValue("");
    expect(field()).toHaveFocus();
  });

  it("gives the places of the mentions in the text without the spaces around it", async () => {
    const onSubmit = vi.fn();
    render(CommentField, { onSubmit });

    await user.type(field(), "  Ask @Ja");
    await user.keyboard("{Enter}today {Meta>}{Enter}{/Meta}");

    expect(onSubmit).toHaveBeenCalledTimes(1);
    const { text, mentions } = onSubmit.mock.calls[0][0];
    expect(text).toBe("Ask @Jana today");
    expect(mentions).toMatchObject([{ id: "jw", start: 4, end: 9 }]);
  });

  it("keeps the text when the page refuses it", async () => {
    render(CommentField, { refuse: true });

    await user.type(field(), "Not yet{Control>}{Enter}{/Control}");

    expect(field()).toHaveValue("Not yet");
  });

  it("doesn't send the Enter that ends a composition", async () => {
    const onSubmit = vi.fn();
    render(CommentField, { value: "にほんご", onSubmit });

    await fireEvent.keyDown(field(), {
      key: "Enter",
      ctrlKey: true,
      isComposing: true,
    });

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("clears the field on Cancel and keeps the focus in it", async () => {
    const onCancel = vi.fn();
    render(CommentField, { onCancel });

    await user.type(field(), "Never mind");
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(field()).toHaveValue("");
    expect(field()).toHaveFocus();
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("cancels on Escape only while it is open without a text", async () => {
    const onCancel = vi.fn();
    const onOuterKeydown = vi.fn();
    render(CommentField, { open: true, onCancel, onOuterKeydown });

    await user.type(field(), "a{Escape}");
    expect(onCancel).not.toHaveBeenCalled();
    expect(field()).toHaveValue("a");
    expect(onOuterKeydown).toHaveBeenCalledWith("Escape");

    await user.keyboard("{Backspace}");
    onOuterKeydown.mockClear();
    await user.keyboard("{Escape}");
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onOuterKeydown).not.toHaveBeenCalled();
  });

  it("closes the menu first on Escape", async () => {
    const onCancel = vi.fn();
    render(CommentField, { open: true, onCancel });

    await user.type(field(), "@");
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    await user.keyboard("{Escape}");

    expect(screen.queryByRole("listbox")).toBeNull();
    expect(onCancel).not.toHaveBeenCalled();
    expect(field()).toHaveValue("@");
  });

  it("says who gets a message at the field and at the button", async () => {
    render(CommentField, { helperText: "Message to Jana" });

    expect(field()).not.toHaveAccessibleDescription();
    await user.type(field(), "a");
    expect(field()).toHaveAccessibleDescription("Message to Jana");
    expect(button("Send")).toHaveAccessibleDescription("Message to Jana");
  });

  it("shows the slot `end` while there is no text", async () => {
    render(CommentField, { withEnd: true });

    expect(button("Done")).toBeInTheDocument();
    await user.type(field(), "a");
    expect(button("Done")).toBeNull();
  });
});
