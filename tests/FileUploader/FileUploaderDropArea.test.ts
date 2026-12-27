import { render, screen, within } from "@testing-library/svelte";
import { tick } from "svelte";
import { user } from "../utils/user";
import FileUploaderDropArea from "./FileUploaderDropArea.test.svelte";
import { createDragEvent, makeFile } from "./helpers";

const pdf = (name: string) => makeFile(name, 10, { type: "application/pdf" });
const png = (name: string) => makeFile(name, 10, { type: "image/png" });

const overlay = () => document.querySelector(".bx--file-drop-overlay");

/** Drags `files` onto `target` and returns whether the page keeps them. */
async function drag(
  target: Element,
  type: "dragenter" | "dragleave" | "dragover" | "drop",
  files: File[] = [],
  types = ["Files"],
) {
  const event = createDragEvent(type as "drop", files);
  assert(event.dataTransfer);
  Object.defineProperties(event.dataTransfer, {
    types: { value: types },
    items: {
      value: files.map((file) => ({
        kind: "file",
        type: file.type,
        getAsFile: () => file,
      })),
    },
  });
  target.dispatchEvent(event);
  await tick();
  return event;
}

async function hover(target: Element, files: File[]) {
  await drag(target, "dragenter", files);
  return drag(target, "dragover", files);
}

async function paste(target: Element, files: File[]) {
  const event = new Event("paste", { bubbles: true, cancelable: true });
  Object.defineProperty(event, "clipboardData", { value: { files } });
  target.dispatchEvent(event);
  await tick();
}

describe("FileUploaderDropContainer around content", () => {
  it("says how many files hang over it, where they go, and which don't fit", async () => {
    render(FileUploaderDropArea);
    const row = screen.getByRole("button", { name: "Row" });

    await hover(row, [pdf("a.pdf"), pdf("b.pdf")]);
    expect(overlay()).toHaveTextContent(/^Add 2 files to Contracts$/);

    await drag(row, "dragleave");
    expect(overlay()).not.toBeInTheDocument();

    await hover(row, [pdf("a.pdf"), png("b.png")]);
    expect(overlay()).toHaveTextContent("1 of them can't be added");
  });

  it("counts the files over the limit before the drop", async () => {
    render(FileUploaderDropArea, { maxFiles: 1 });
    await hover(screen.getByText("Row"), [pdf("a.pdf"), pdf("b.pdf")]);

    expect(overlay()).toHaveTextContent("1 of them can't be added");
  });

  it.each(["element", "window"])(
    "leaves files over a plain file input to it, with target %s",
    async (target) => {
      const onadd = vi.fn();
      render(FileUploaderDropArea, { props: { onadd, target } });
      const input = screen.getByLabelText("Plain input");

      const over = await hover(input, [pdf("a.pdf")]);
      const drop = await drag(input, "drop", [pdf("a.pdf")]);

      expect(over.defaultPrevented).toBe(false);
      expect(drop.defaultPrevented).toBe(false);
      expect(overlay()).not.toBeInTheDocument();
      expect(onadd).not.toHaveBeenCalled();
    },
  );

  it("stays while the pointer moves inside it", async () => {
    render(FileUploaderDropArea, { props: { target: "window" } });
    const row = screen.getByText("Row");
    await hover(row, [pdf("a.pdf")]);

    await drag(screen.getByText("Outside"), "dragenter");
    await drag(row, "dragleave");

    expect(overlay()).toBeInTheDocument();
  });

  it("ignores text, links and images of a page", async () => {
    render(FileUploaderDropArea);
    const row = screen.getByText("Row");

    const text = await drag(row, "dragover", [], ["text/plain"]);
    const image = await drag(
      row,
      "dragover",
      [png("a.png")],
      ["text/uri-list", "text/html", "Files"],
    );

    expect(overlay()).not.toBeInTheDocument();
    expect(text.defaultPrevented).toBe(false);
    expect(image.defaultPrevented).toBe(false);
  });

  it("adds the files that fit and names the others until it is closed", async () => {
    const onadd = vi.fn();
    render(FileUploaderDropArea, { onadd });
    const row = screen.getByText("Row");
    const [a, c] = [pdf("a.pdf"), pdf("c.pdf")];

    await drag(row, "drop", [a, makeFile("plan.dwg", 10, { type: "" })]);
    expect(onadd).toHaveBeenLastCalledWith([a]);
    const message = screen.getByRole("alert");
    expect(message).toHaveTextContent("1 of 2 files not added");
    expect(message).toHaveTextContent("DWG files can't be added. Use PDF.");

    await drag(row, "drop", [c]);
    expect(onadd).toHaveBeenLastCalledWith([c]);
    expect(message).toBeInTheDocument();

    await user.click(within(message).getByRole("button", { name: /close/i }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByTestId("rejected")).toHaveTextContent("0");
  });

  it("doesn't fire add when no file fits", async () => {
    const onadd = vi.fn();
    render(FileUploaderDropArea, { onadd });
    await drag(screen.getByText("Row"), "drop", [png("a.png")]);

    expect(onadd).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("File not added");
  });

  it("folds more than three files", async () => {
    render(FileUploaderDropArea);
    const names = ["a.png", "b.png", "c.png", "d.png"];
    await drag(screen.getByText("Row"), "drop", names.map(png));

    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    const toggle = screen.getByRole("button", { name: "Show all 4" });
    await user.click(toggle);
    expect(screen.getAllByRole("listitem")).toHaveLength(4);
    expect(toggle).toHaveFocus();
    expect(toggle).toHaveTextContent("Show fewer");
  });

  it("keeps the browser from opening files that miss it", async () => {
    const onadd = vi.fn();
    render(FileUploaderDropArea, { onadd });
    const outside = screen.getByText("Outside");

    const over = await hover(outside, [pdf("a.pdf")]);
    const drop = await drag(outside, "drop", [pdf("a.pdf")]);

    expect(overlay()).not.toBeInTheDocument();
    expect(over.dataTransfer?.dropEffect).toBe("none");
    expect(drop.defaultPrevented).toBe(true);
    expect(onadd).not.toHaveBeenCalled();
  });

  it("takes files anywhere in the window, dropped or pasted", async () => {
    const onadd = vi.fn();
    render(FileUploaderDropArea, { props: { onadd, target: "window" } });
    const [a, b, c] = [pdf("a.pdf"), pdf("b.pdf"), pdf("c.pdf")];

    await drag(screen.getByText("Outside"), "drop", [a]);
    expect(onadd).toHaveBeenLastCalledWith([a]);

    await paste(document.body, [b]);
    expect(onadd).toHaveBeenLastCalledWith([b]);

    await paste(screen.getByRole("textbox"), [c]);
    expect(onadd).toHaveBeenCalledTimes(2);
  });

  it("leaves files over another drop target to that one", async () => {
    const onadd = vi.fn();
    render(FileUploaderDropArea, { props: { onadd, target: "window" } });
    const row = screen.getByText("Row");
    const box = screen.getByRole("button", { name: "Nested box" });
    await hover(row, [pdf("a.pdf")]);

    await drag(box, "dragenter", [pdf("a.pdf")]);
    await drag(row, "dragleave");
    expect(overlay()).not.toBeInTheDocument();

    await drag(box, "drop", [pdf("a.pdf")]);
    expect(onadd).not.toHaveBeenCalled();
  });

  it("takes no files from a dialog above it", async () => {
    const onadd = vi.fn();
    render(FileUploaderDropArea, {
      props: { onadd, target: "window", modalOpen: true },
    });
    const event = await drag(screen.getByText("In the dialog"), "drop", [
      pdf("a.pdf"),
    ]);

    expect(onadd).not.toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(true);
  });

  it("takes no files while disabled", async () => {
    const onadd = vi.fn();
    render(FileUploaderDropArea, { onadd, disabled: true });
    const row = screen.getByText("Row");

    await hover(row, [pdf("a.pdf")]);
    expect(overlay()).not.toBeInTheDocument();
    await drag(row, "drop", [pdf("a.pdf")]);
    expect(onadd).not.toHaveBeenCalled();
  });
});
