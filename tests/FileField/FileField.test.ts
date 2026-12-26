import { fireEvent, render, screen, within } from "@testing-library/svelte";
import { tick } from "svelte";
import type { UploadOptions } from "../../src/FileUploader/upload-tasks.js";
import { getForm } from "../utils/get-form";
import { resetForm } from "../utils/reset-form";
import { user } from "../utils/user";
import FileField from "./FileField.test.svelte";

const file = (name: string, size = 4) => new File(["x".repeat(size)], name);

const field = (name = /^Certificate/) => screen.getByRole("button", { name });

function input() {
  const element = document.querySelector<HTMLInputElement>("input[type=file]");
  if (!element) throw new Error("No file input");
  return element;
}

const names = (files: ReadonlyArray<File>) => files.map(({ name }) => name);

async function choose(...files: File[]) {
  Object.defineProperty(input(), "files", {
    value: files,
    configurable: true,
    writable: true,
  });
  await fireEvent.change(input());
}

function drag(type: string, files: File[], types = ["Files"]) {
  const event = new Event(type, { bubbles: true, cancelable: true });
  const dataTransfer = { types, files, items: [], dropEffect: "none" };
  Object.defineProperty(event, "dataTransfer", { value: dataTransfer });
  field().dispatchEvent(event);
  return { event, dataTransfer };
}

describe("FileField", () => {
  it("shows a single file in the field, and replaces it", async () => {
    const onevent = vi.fn();
    const { component } = render(FileField, { onevent });
    expect(field()).toHaveAccessibleName("Certificate Choose a file");

    const first = file("a.pem", 4000);
    await choose(first);
    expect(field()).toHaveAccessibleName("Certificate a.pem");
    expect(field()).toHaveTextContent("4 kB");
    expect(field()).toHaveAccessibleDescription("Choose another file");
    expect(onevent.mock.calls).toEqual([
      ["add", [first]],
      ["change", [first]],
    ]);

    await choose(file("b.pem"));
    expect(names(component.files ?? [])).toEqual(["b.pem"]);
  });

  it("opens the picker from the field", async () => {
    render(FileField);
    const click = vi.spyOn(input(), "click").mockImplementation(() => {});

    await user.click(field());

    expect(click).toHaveBeenCalledTimes(1);
  });

  it("keeps the file when another one is refused", async () => {
    const { component } = render(FileField, { accept: [".pem"] });
    await choose(file("a.pem"));
    await choose(file("orders.pdf"));

    expect(names(component.files ?? [])).toEqual(["a.pem"]);
    expect(
      within(getForm()).getByText("orders.pdf can't be added. Use PEM."),
    ).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      "orders.pdf can't be added. Use PEM.",
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows a refusal as the error of an empty field", async () => {
    render(FileField, { accept: [".pem"], helperText: "PEM" });
    await choose(file("orders.pdf"));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "orders.pdf can't be added. Use PEM.",
    );
    expect(field()).toHaveAccessibleDescription(
      "orders.pdf can't be added. Use PEM.",
    );

    await choose(file("a.pem"));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("lists refused files, and one message for those over the limit", async () => {
    const onevent = vi.fn();
    const { component } = render(FileField, {
      multiple: true,
      maxFiles: 2,
      maxFileSize: 10,
      onevent,
    });
    await choose(
      file("a.pem"),
      file("big.pem", 2000),
      file("b.pem"),
      file("c.pem"),
      file("d.pem"),
    );

    expect(names(component.files ?? [])).toEqual(["a.pem", "b.pem"]);
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    expect(
      screen.getByText("big.pem is 2 kB. The limit is 10 B."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("2 files weren't added. The limit is 2 files."),
    ).toBeInTheDocument();
    expect(onevent).toHaveBeenCalledWith("rejected", [
      { file: expect.objectContaining({ name: "big.pem" }), reason: "size" },
      { file: expect.objectContaining({ name: "c.pem" }), reason: "count" },
      { file: expect.objectContaining({ name: "d.pem" }), reason: "count" },
    ]);
    expect(field()).toHaveAttribute("aria-disabled", "true");

    await user.click(screen.getByRole("button", { name: "Remove big.pem" }));
    expect(names(component.files ?? [])).toEqual(["a.pem", "b.pem"]);
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  it("moves the focus to the next file, then to the field", async () => {
    render(FileField, {
      multiple: true,
      files: [file("a.pem"), file("b.pem")],
    });

    await user.click(screen.getByRole("button", { name: "Remove a.pem" }));
    await tick();
    expect(screen.getByRole("button", { name: "Remove b.pem" })).toHaveFocus();

    await user.keyboard("{Enter}");
    await tick();
    expect(field()).toHaveFocus();
  });

  it("moves the focus to the field when its only file is removed", async () => {
    const onevent = vi.fn();
    const only = file("a.pem");
    render(FileField, { files: [only], onevent });

    await user.click(screen.getByRole("button", { name: "Remove a.pem" }));
    await tick();

    expect(field()).toHaveFocus();
    expect(field()).toHaveAccessibleName("Certificate Choose a file");
    expect(onevent.mock.calls).toEqual([
      ["remove", only],
      ["change", []],
    ]);
  });

  it("takes dropped files, but not dragged text", async () => {
    const { component } = render(FileField);

    expect(drag("dragover", [], ["text/plain"]).event.defaultPrevented).toBe(
      false,
    );
    const over = drag("dragover", []);
    expect(over.event.defaultPrevented).toBe(true);
    expect(over.dataTransfer.dropEffect).toBe("copy");
    drag("drop", [file("a.pem")]);
    await tick();

    expect(names(component.files ?? [])).toEqual(["a.pem"]);
  });

  it.each([{ disabled: true }, { readonly: true }])(
    "takes no dropped file with %o",
    async (props) => {
      const { component } = render(FileField, props);

      const over = drag("dragover", []);
      expect(over.event.defaultPrevented).toBe(true);
      expect(over.dataTransfer.dropEffect).toBe("none");
      drag("drop", [file("a.pem")]);
      await tick();

      expect(component.files).toEqual([]);
    },
  );

  it("shows files without buttons when read-only", async () => {
    render(FileField, { readonly: true, files: [file("a.pem")] });
    const click = vi.spyOn(input(), "click").mockImplementation(() => {});

    expect(field()).toHaveAccessibleName("Certificate a.pem");
    expect(
      screen.queryByRole("button", { name: /Remove/ }),
    ).not.toBeInTheDocument();
    await user.click(field());
    expect(click).not.toHaveBeenCalled();
  });

  it("blocks the form without a required file, and focuses the field", async () => {
    render(FileField, { required: true });

    await user.click(screen.getByRole("button", { name: "Send" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Choose a file");
    await vi.waitFor(() => expect(field()).toHaveFocus());

    await choose(file("a.pem"));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("is empty after its form resets", async () => {
    const { component } = render(FileField, { accept: [".pem"] });
    await choose(file("a.pem"));
    await choose(file("orders.pdf"));

    await resetForm();

    expect(component.files).toEqual([]);
    expect(
      within(getForm()).queryByText(/orders\.pdf/),
    ).not.toBeInTheDocument();
  });

  describe("upload", () => {
    function setup(props: Record<string, unknown> = {}) {
      const calls: Array<
        UploadOptions & {
          file: File;
          resolve: () => void;
          reject: (error: Error) => void;
        }
      > = [];
      const upload = vi.fn(
        (sent: File, options: UploadOptions) =>
          new Promise<void>((resolve, reject) => {
            calls.push({ ...options, file: sent, resolve, reject });
          }),
      );
      return { calls, upload, ...render(FileField, { upload, ...props }) };
    }

    it("shows the progress, then that it is done", async () => {
      const { calls, component } = setup();
      await choose(file("a.pem"));
      calls[0].progress(0.62);
      await tick();

      expect(
        screen.getByRole("progressbar", { name: "a.pem" }),
      ).toHaveAttribute("aria-valuenow", "62");
      expect(field()).toHaveTextContent("62%");
      expect(
        screen.getByRole("button", { name: "Stop a.pem" }),
      ).toBeInTheDocument();

      calls[0].resolve();
      expect(
        await screen.findByRole("img", { name: "Uploaded" }),
      ).toBeInTheDocument();
      expect(component.uploads?.[0].status).toBe("complete");
      expect(await screen.findByText("a.pem uploaded.")).toBeInTheDocument();
    });

    it("shows the error of the file, and tries it again", async () => {
      const { calls, upload } = setup({ multiple: true });
      await choose(file("a.pem"), file("b.pem"));
      calls[0].reject(new Error("The connection was lost."));

      const error = await screen.findByText("The connection was lost.");
      const row = screen.getAllByRole("listitem")[0];
      expect(row).toContainElement(error);

      await user.click(
        within(row).getByRole("button", { name: "Try a.pem again" }),
      );
      expect(upload).toHaveBeenCalledTimes(3);
      expect(error).not.toBeInTheDocument();
    });

    it("stops the upload of a removed file, and all of them when it leaves", async () => {
      const { calls, unmount } = setup({ multiple: true });
      await choose(file("a.pem"), file("b.pem"));

      await user.click(screen.getByRole("button", { name: "Stop a.pem" }));
      expect(calls[0].signal.aborted).toBe(true);
      expect(calls[1].signal.aborted).toBe(false);

      unmount();
      expect(calls[1].signal.aborted).toBe(true);
    });
  });
});
