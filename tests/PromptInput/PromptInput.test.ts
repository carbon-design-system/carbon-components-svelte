import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/svelte";
import { tick } from "svelte";
import {
  createDragEvent,
  getFileInput,
  makeFile,
  simulateFileSelection,
} from "../FileUploader/helpers";
import { pressEscape } from "../utils/tooltip-escape";
import { user } from "../utils/user";
import PromptInput from "./PromptInput.test.svelte";
import PromptInputEvents from "./PromptInputEvents.test.svelte";
import PromptInputInModal from "./PromptInputInModal.test.svelte";

const field = () => screen.getByRole("textbox", { name: "Message" });
const log = () => screen.getByTestId("log").textContent;
const sendButton = () => screen.getByRole("button", { name: /^(Send|Stop)$/ });
// The shared announcer's region. The fixture's `<output>`s are statuses too.
const announced = () =>
  document.querySelector('[role="status"]')?.textContent?.trim() ?? "";

describe("PromptInput sending", () => {
  it("sends on Enter, trims the text, clears the field and keeps focus", async () => {
    render(PromptInput);

    await user.type(field(), "  Summarize the report  {Enter}");

    expect(log()).toBe('submit "Summarize the report" []');
    expect(field()).toHaveValue("");
    expect(field()).toHaveFocus();
  });

  it("starts a new line on Shift+Enter", async () => {
    render(PromptInput);

    await user.type(field(), "one{Shift>}{Enter}{/Shift}two");

    expect(log()).toBe("");
    expect(field()).toHaveValue("one\ntwo");
  });

  it("doesn't send the Enter that confirms an IME composition", async () => {
    render(PromptInput, { value: "にほんご" });

    // Safari ends the composition first, so only keyCode 229 gives it away.
    await fireEvent.keyDown(field(), { key: "Enter", keyCode: 229 });
    await fireEvent.keyDown(field(), { key: "Enter", isComposing: true });

    expect(log()).toBe("");
    await fireEvent.keyDown(field(), { key: "Enter" });
    expect(log()).toBe('submit "にほんご" []');
  });

  it("doesn't send a Ctrl+Enter that confirms a composition, in mod-enter mode", async () => {
    render(PromptInput, { submitOn: "mod-enter", value: "にほんご" });

    await fireEvent.keyDown(field(), {
      key: "Enter",
      ctrlKey: true,
      isComposing: true,
    });
    await fireEvent.keyDown(field(), {
      key: "Enter",
      metaKey: true,
      keyCode: 229,
    });

    expect(log()).toBe("");
  });

  it("sends on Ctrl+Enter or Cmd+Enter only, in mod-enter mode", async () => {
    render(PromptInput, { submitOn: "mod-enter", value: "hello" });

    await user.type(field(), "{Enter}");
    expect(log()).toBe("");
    expect(field()).toHaveValue("hello\n");

    await user.type(field(), "{Control>}{Enter}{/Control}");
    expect(log()).toBe('submit "hello" []');
  });

  it("can't send nothing, or more than maxCount, and shows the count", async () => {
    render(PromptInput, { maxCount: 5 });
    expect(sendButton()).toBeDisabled();
    expect(screen.getByText("0/5")).toBeInTheDocument();

    await user.type(field(), "abcdef");

    expect(screen.getByText("6/5")).toHaveClass("bx--prompt-input__hint--over");
    expect(field()).toHaveAttribute("aria-invalid", "true");
    expect(sendButton()).toBeDisabled();
    await user.type(field(), "{Enter}");
    expect(log()).toBe("");
  });

  it("describes the field by a custom hint", () => {
    render(PromptInput, {
      hintText: (value: string) => `~${value.length} tokens`,
    });

    expect(field()).toHaveAccessibleDescription("~0 tokens");
  });

  it("sends with the Send button", async () => {
    render(PromptInput, { value: "hello" });

    await user.click(sendButton());

    expect(log()).toBe('submit "hello" []');
    expect(field()).toHaveFocus();
  });
});

describe("PromptInput field events", () => {
  it("forwards the field's events", async () => {
    render(PromptInputEvents);

    await user.click(field());
    await user.keyboard("a");
    await fireEvent.paste(field(), {
      clipboardData: { files: [], types: [], getData: () => "" },
    });
    await user.click(screen.getByRole("button", { name: "Elsewhere" }));

    expect(log()).toBe("focus,keydown a,input,keyup a,paste,change,blur");
  });

  it("lets an on:keydown handler keep Enter from sending", async () => {
    render(PromptInputEvents, { value: "/summarize", takeKeys: ["Enter"] });

    // Without capture: the handler runs before the send, as a command
    // menu's would.
    await fireEvent.keyDown(field(), { key: "Enter" });

    expect(log()).toBe("keydown Enter");
    expect(field()).toHaveValue("/summarize");
  });

  it("sends on Enter that an on:keydown handler leaves alone", async () => {
    render(PromptInputEvents, { value: "hello", takeKeys: ["Tab"] });
    field().focus();

    await fireEvent.keyDown(field(), { key: "Enter" });

    expect(log()).toBe("focus,keydown Enter,submit hello");
  });

  it("doesn't attach a paste an on:paste handler took", async () => {
    render(PromptInputEvents, { takePaste: true });
    const image = new File(["x"], "image.png", { type: "image/png" });

    await fireEvent.paste(field(), {
      clipboardData: { files: [image], types: ["Files"], getData: () => "" },
    });

    expect(log()).toBe("paste");
  });
});

describe("PromptInput while a response arrives", () => {
  it("turns Send into Stop, which stops", async () => {
    render(PromptInput, { status: "streaming", value: "next question" });

    const stop = screen.getByRole("button", { name: "Stop" });
    expect(stop).toBeEnabled();
    await user.click(stop);

    expect(log()).toBe("stop");
  });

  it("stops on Escape and doesn't send on Enter", async () => {
    render(PromptInput, { status: "streaming", value: "next question" });

    await user.type(field(), "{Enter}");
    expect(log()).toBe("");

    await user.type(field(), "{Escape}");
    expect(log()).toBe("stop");
  });

  it("leaves the Escape that cancels a composition, and doesn't stop", async () => {
    render(PromptInput, { status: "streaming", value: "かな" });

    const composing = await fireEvent.keyDown(field(), {
      key: "Escape",
      isComposing: true,
    });
    const safari = await fireEvent.keyDown(field(), {
      key: "Escape",
      keyCode: 229,
    });

    expect([composing, safari]).toEqual([true, true]);
    expect(log()).toBe("");
  });

  it("shows the wait on the stop button while submitted", () => {
    render(PromptInput, { status: "submitted" });

    expect(screen.getByRole("button", { name: "Stop" })).toHaveAttribute(
      "aria-busy",
      "true",
    );
  });

  it("keeps the same button when it turns, so focus stays on it", async () => {
    const { rerender } = render(PromptInput, { value: "hello" });
    const button = sendButton();

    await rerender({ status: "streaming" });

    expect(sendButton()).toBe(button);
  });

  it("disables everything, Stop included", () => {
    render(PromptInput, { disabled: true, status: "streaming" });

    expect(field()).toBeDisabled();
    const buttons = screen
      .getAllByRole("button")
      .filter((button) => button.classList.contains("bx--btn"));
    expect(buttons).toHaveLength(2);
    for (const button of buttons) expect(button).toBeDisabled();
  });
});

describe("PromptInput inside a Modal", () => {
  const isModalOpen = () =>
    document.querySelector(".bx--modal")?.classList.contains("is-visible");

  it("stops on Escape without closing the modal", async () => {
    render(PromptInputInModal);
    field().focus();

    const defaultAllowed = await pressEscape();

    expect(log()).toBe("stop");
    expect(isModalOpen()).toBe(true);
    // Nor a native modal `<dialog>`, which closes as Escape's default action.
    expect(defaultAllowed).toBe(false);
  });

  it("lets Escape close the modal when there is nothing to stop", async () => {
    render(PromptInputInModal, { status: "ready" });
    field().focus();

    await pressEscape();

    expect(log()).toBe("modal-close");
    expect(isModalOpen()).toBe(false);
  });
});

describe("PromptInput history", () => {
  const history = ["first prompt", "second prompt"];

  it("recalls earlier prompts with ArrowUp in an empty field and returns with ArrowDown", async () => {
    render(PromptInput, { history });
    field().focus();

    await user.keyboard("{ArrowUp}");
    expect(field()).toHaveValue("second prompt");
    await user.keyboard("{ArrowUp}");
    expect(field()).toHaveValue("first prompt");
    await user.keyboard("{ArrowUp}");
    expect(field()).toHaveValue("first prompt");
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(field()).toHaveValue("");
  });

  it("brings back the draft, and ArrowUp in a field with text moves the caret", async () => {
    render(PromptInput, { history, value: "draft" });
    field().focus();

    await user.keyboard("{ArrowUp}");
    expect(field()).toHaveValue("draft");
  });

  it("doesn't recall a prompt on an ArrowUp inside a composition", async () => {
    render(PromptInput, { history });

    await fireEvent.keyDown(field(), { key: "ArrowUp", isComposing: true });

    expect(field()).toHaveValue("");
  });

  it("adds a sent prompt, once in a row", async () => {
    render(PromptInput, { history });

    await user.type(field(), "third prompt{Enter}");
    await user.type(field(), "third prompt{Enter}");
    await user.keyboard("{ArrowUp}");

    expect(field()).toHaveValue("third prompt");
    await user.keyboard("{ArrowUp}");
    expect(field()).toHaveValue("second prompt");
  });

  it("keeps nothing with a limit of 0", async () => {
    render(PromptInput, { historyLimit: 0 });

    await user.type(field(), "private{Enter}");
    await user.keyboard("{ArrowUp}");

    expect(field()).toHaveValue("");
  });
});

describe("PromptInput attachments", () => {
  it("attaches picked files as chips, and removes one", async () => {
    const { container } = render(PromptInput);

    simulateFileSelection(getFileInput(container), [
      makeFile("report.txt", 2048),
      makeFile("notes.txt", 10),
    ]);

    const list = await screen.findByRole("list", { name: "Attachments" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);
    expect(within(list).getByText("2 kB")).toBeInTheDocument();
    expect(log()).toBe("attach report.txt,notes.txt");

    await user.click(screen.getByRole("button", { name: "Remove report.txt" }));

    expect(within(list).getAllByRole("listitem")).toHaveLength(1);
    expect(log()).toContain("remove report.txt");
    expect(field()).toHaveFocus();
  });

  it("sends the attachments with the text, with no text at all, and clears them", async () => {
    const { container } = render(PromptInput);

    simulateFileSelection(getFileInput(container), [makeFile("report.txt")]);
    await screen.findByRole("list", { name: "Attachments" });
    await user.click(sendButton());

    expect(log()).toContain('submit "" [report.txt]');
    expect(screen.queryByRole("list", { name: "Attachments" })).toBeNull();
  });

  it("turns away files by type, size, duplicate and count", async () => {
    const { container } = render(PromptInput, {
      accept: ".txt",
      maxFileSize: 100,
      maxFiles: 2,
    });

    simulateFileSelection(getFileInput(container), [
      makeFile("a.txt"),
      makeFile("b.png", 10, { type: "image/png" }),
      makeFile("big.txt", 500),
      makeFile("c.txt"),
      makeFile("d.txt"),
    ]);

    await screen.findByRole("list", { name: "Attachments" });
    expect(log()).toBe(
      [
        "attach a.txt,c.txt",
        "reject b.png type",
        "reject big.txt size",
        "reject d.txt count",
      ].join("\n"),
    );
    expect(
      screen.getByText(/Couldn't attach b\.png: type not accepted/),
    ).toHaveTextContent("Couldn't attach d.txt: too many files");
  });

  it("attaches a pasted image, but lets pasted text paste", async () => {
    render(PromptInput);
    const image = new File(["x"], "image.png", { type: "image/png" });

    const withText = await fireEvent.paste(field(), {
      clipboardData: {
        files: [image],
        types: ["Files", "text/plain"],
        getData: () => "cells",
      },
    });
    expect(withText).toBe(true);
    expect(log()).toBe("");

    const imageOnly = await fireEvent.paste(field(), {
      clipboardData: { files: [image], types: ["Files"], getData: () => "" },
    });
    expect(imageOnly).toBe(false);
    expect(log()).toBe("attach image.png");
  });

  it("says attach and remove in the shared status, the latest only", async () => {
    const { container } = render(PromptInput);

    simulateFileSelection(getFileInput(container), [makeFile("report.txt")]);
    await screen.findByRole("list", { name: "Attachments" });
    expect(
      container.querySelector('.bx--prompt-input [role="status"]'),
    ).toBeNull();
    await vi.waitFor(() => expect(announced()).toBe("Attached report.txt"));

    await user.click(screen.getByRole("button", { name: "Remove report.txt" }));

    await vi.waitFor(() => expect(announced()).toBe("Removed report.txt"));
  });

  it("says once when a paste takes the message past maxCount", async () => {
    vi.useFakeTimers();
    try {
      render(PromptInput, { maxCount: 10 });

      await fireEvent.input(field(), { target: { value: "x".repeat(24) } });
      await fireEvent.input(field(), { target: { value: "x".repeat(30) } });
      await vi.advanceTimersByTimeAsync(1500);

      expect(announced()).toBe(
        "24 of 10 characters. Shorten the message to send it.",
      );
      expect(field()).toHaveValue("x".repeat(30));
      expect(sendButton()).toBeDisabled();
    } finally {
      vi.useRealTimers();
    }
  });

  it("doesn't announce a draft that starts past maxCount", async () => {
    vi.useFakeTimers();
    try {
      render(PromptInput, { maxCount: 3, value: "too long" });
      await vi.advanceTimersByTimeAsync(1500);

      expect(announced()).toBe("");
    } finally {
      vi.useRealTimers();
    }
  });

  it("attaches dropped files and shows the drop target while they are over it", async () => {
    const { container } = render(PromptInput);
    const root = container.querySelector(".bx--prompt-input") as HTMLElement;
    const drag = (type: "dragover" | "dragleave" | "drop", files: File[]) => {
      const event = createDragEvent(type, files);
      root.dispatchEvent(event);
      return event;
    };

    root.dispatchEvent(
      Object.assign(
        new Event("dragenter", { bubbles: true, cancelable: true }),
        {
          dataTransfer: { types: ["Files"], files: [] },
        },
      ),
    );
    await Promise.resolve();
    expect(root).toHaveClass("bx--prompt-input--dragging");

    const event = drag("drop", [makeFile("dropped.txt")]);
    expect(event.defaultPrevented).toBe(true);
    await screen.findByText("dropped.txt");
    expect(root).not.toHaveClass("bx--prompt-input--dragging");
    expect(log()).toBe("attach dropped.txt");
  });

  it("leaves an image dragged from the page alone", async () => {
    const { container } = render(PromptInput);
    const root = container.querySelector(".bx--prompt-input") as HTMLElement;
    const event = createDragEvent("drop", [makeFile("page.png")]);
    Object.defineProperty(event.dataTransfer, "types", {
      value: ["text/html", "Files"],
    });

    root.dispatchEvent(event);
    await tick();

    expect(event.defaultPrevented).toBe(false);
    expect(screen.queryByText("page.png")).not.toBeInTheDocument();
  });

  it("holds Send while a file uploads, shows its progress and holds it for an error", async () => {
    const { rerender } = render(PromptInput, {
      value: "describe this",
      attachments: [
        { id: "1", name: "scan.pdf", status: "uploading", progress: 40 },
      ],
    });

    expect(sendButton()).toBeDisabled();
    const bar = screen.getByRole("progressbar", { name: "Uploading 40%" });
    expect(bar).toHaveAttribute("aria-valuenow", "40");

    await rerender({
      attachments: [
        { id: "1", name: "scan.pdf", status: "error", errorText: "Too large" },
      ],
    });
    expect(screen.getByText("Too large")).toBeInTheDocument();
    expect(sendButton()).toBeDisabled();

    await rerender({
      attachments: [{ id: "1", name: "scan.pdf", status: "complete" }],
    });
    expect(sendButton()).toBeEnabled();
  });

  it("leaves out the attach button and ignores files when not attachable", () => {
    render(PromptInput, { attachable: false });

    expect(screen.queryByRole("button", { name: "Attach files" })).toBeNull();
  });
});

describe("PromptInput context", () => {
  const sees = ["This page: granite-inference", "3 nodes selected"];
  const remove = (name: string) =>
    within(
      screen.getByRole("group", { name: "What the assistant can see" }),
    ).getByRole("button", { name: `Remove ${name}` });

  it("moves focus to the field, not to the next item, when one is removed", async () => {
    render(PromptInput, { sees });

    remove(sees[0]).focus();
    await user.keyboard("{Enter}");

    expect(field()).toHaveFocus();
    expect(remove(sees[1])).toBeInTheDocument();
  });

  it("moves focus to the field in Safari, where a click doesn't focus the button", async () => {
    render(PromptInput, { sees });

    await fireEvent.click(remove(sees[1]));

    await waitFor(() => expect(field()).toHaveFocus());
  });
});

describe("PromptInput queue", () => {
  it("dispatches queue instead of submit while busy, and clears the field", async () => {
    render(PromptInput, { status: "streaming", queueable: true });

    await user.type(field(), "And in November?{Enter}");

    expect(log()).toBe('queue "And in November?" []');
    expect(field()).toHaveValue("");
  });

  it("holds a queued message until its files are uploaded", async () => {
    const file = { id: "1", name: "plan.pdf" };
    const { rerender } = render(PromptInput, {
      status: "streaming",
      queueable: true,
      attachments: [{ ...file, status: "uploading" }],
    });

    await user.type(field(), "Read this{Enter}");
    expect(log()).toBe("");

    await rerender({ attachments: [{ ...file, status: "complete" }] });
    await user.keyboard("{Enter}");
    expect(log()).toBe('queue "Read this" [plan.pdf]');
  });
});

describe("PromptInput collapsible", () => {
  const opener = () => screen.queryByRole("button", { name: "Message" });
  const composer = () => screen.queryByRole("textbox", { name: "Message" });

  it("opens from its button and gives focus back to it on Escape", async () => {
    render(PromptInput, { collapsible: true });
    expect(composer()).toBeNull();

    await user.click(opener() as HTMLElement);
    expect(field()).toHaveFocus();
    expect(opener()).toBeNull();

    await user.type(field(), "Bend the antennae{Escape}");
    expect(composer()).toBeNull();
    expect(opener()).toHaveFocus();

    await user.click(opener() as HTMLElement);
    expect(field()).toHaveValue("Bend the antennae");
  });

  it("opens with the shortcut and gives focus back to where it was", async () => {
    render(PromptInput, { collapsible: true, shortcut: "/" });
    const elsewhere = screen.getByRole("button", { name: "Elsewhere" });
    elsewhere.focus();

    await user.keyboard("/");
    expect(field()).toHaveFocus();
    expect(field()).toHaveValue("");

    await user.click(screen.getByRole("button", { name: "Collapse" }));
    expect(elsewhere).toHaveFocus();
  });

  it("leaves the shortcut's key to another field", async () => {
    render(PromptInput, { collapsible: true, shortcut: "/" });
    const other = screen.getByRole("textbox", { name: "Other field" });

    await user.type(other, "a/b");

    expect(other).toHaveValue("a/b");
    expect(composer()).toBeNull();
  });

  it("collapses once a message is sent", async () => {
    render(PromptInput, { collapsible: true, collapsed: false });

    await user.type(field(), "Go{Enter}");

    expect(log()).toBe('submit "Go" []');
    expect(composer()).toBeNull();
    expect(opener()).toHaveFocus();
  });

  it("stays open after sending when `collapseOnSubmit` is off", async () => {
    render(PromptInput, {
      collapsible: true,
      collapsed: false,
      collapseOnSubmit: false,
    });

    await user.type(field(), "Go{Enter}");

    expect(log()).toBe('submit "Go" []');
    expect(field()).toHaveFocus();
  });

  it("describes the button with what stands before its label", () => {
    render(PromptInput, { collapsible: true });

    expect(opener()).toHaveAccessibleName("Message");
    expect(opener()).toHaveAccessibleDescription("2 running");
  });

  it("stops a response with the first Escape, and collapses with the next", async () => {
    const { rerender } = render(PromptInput, {
      collapsible: true,
      collapsed: false,
      status: "streaming",
    });
    field().focus();

    await user.keyboard("{Escape}");
    expect(log()).toBe("stop");
    expect(field()).toHaveFocus();

    await rerender({ status: "ready" });
    await user.keyboard("{Escape}");
    expect(composer()).toBeNull();
  });

  it("leaves focus alone when the app collapses it from outside", async () => {
    const { rerender } = render(PromptInput, {
      collapsible: true,
      collapsed: false,
    });
    const elsewhere = screen.getByRole("button", { name: "Elsewhere" });
    elsewhere.focus();

    await rerender({ collapsed: true });

    expect(composer()).toBeNull();
    expect(elsewhere).toHaveFocus();
  });
});
