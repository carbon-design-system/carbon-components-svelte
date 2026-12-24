import { render, screen, within } from "@testing-library/svelte";
import { tick } from "svelte";
import {
  createUploadTasks,
  type UploadOptions,
} from "../../src/FileUploader/upload-tasks.js";
import { user } from "../utils/user";
import UploadList from "./UploadList.test.svelte";

type Call = UploadOptions & {
  resolve: () => void;
  reject: (error: Error) => void;
};

async function setup(names: string[], props: Record<string, unknown> = {}) {
  const calls = new Map<string, Call>();
  const uploads = createUploadTasks(
    (file, options) =>
      new Promise<void>((resolve, reject) => {
        calls.set(file.name, { ...options, resolve, reject });
      }),
  );
  uploads.add(names.map((name) => new File(["x".repeat(1000)], name)));
  render(UploadList, { uploads, ...props });
  await tick();
  const call = (name: string) => {
    const found = calls.get(name);
    if (!found) throw new Error(`${name} hasn't started`);
    return found;
  };
  return { uploads, call };
}

const button = (name: string) => screen.getByRole("button", { name });
const total = () => screen.getByRole("progressbar", { name: "Uploads" });
const rows = (name: string) =>
  within(screen.getByRole("list", { name }))
    .getAllByRole("listitem")
    .map((row) => row.textContent?.replace(/\s+/g, " ").trim());

describe("UploadList", () => {
  it("shows nothing without files", async () => {
    await setup([]);
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
  });

  it("sums up all files, and counts those that it doesn't show", async () => {
    const { call } = await setup(["a", "b", "c", "d", "e"], { maxVisible: 3 });
    call("a").resolve();
    call("b").progress(0.5);

    expect(
      await screen.findByRole("heading", { name: "1 of 5 files uploaded" }),
    ).toBeInTheDocument();
    expect(screen.getByText("1.5 kB of 5 kB")).toBeInTheDocument();
    expect(total()).toHaveAttribute("aria-valuenow", "30");
    expect(rows("Uploads")[0]).toContain("500 B of 1 kB");
    expect(rows("Uploads")).toHaveLength(3);
    expect(screen.getByText("and 1 more")).toBeInTheDocument();

    await user.click(button("Show the uploaded file"));
    expect(rows("Uploaded")).toHaveLength(1);
  });

  it("puts failed files first, with a retry only where it can help", async () => {
    const { call } = await setup(["a", "b", "c"]);
    call("b").reject(new Error("The connection broke off."));
    call("c").reject(
      Object.assign(new Error("It has a password."), { retry: false }),
    );

    expect(
      await screen.findByRole("list", { name: "2 files need your attention" }),
    ).toBeInTheDocument();
    expect(rows("2 files need your attention")).toEqual([
      expect.stringContaining("The connection broke off."),
      expect.stringContaining("It has a password."),
    ]);
    expect(button("Try b again")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Try c again" }),
    ).not.toBeInTheDocument();
    // The failed ones are not part of what is left to send.
    expect(screen.getByText("0 B of 1 kB")).toBeInTheDocument();
  });

  it("tries all failed files again at once", async () => {
    const { uploads, call } = await setup(["a", "b"]);
    const retry = vi.spyOn(uploads, "retry");
    call("a").reject(new Error("No"));
    call("b").reject(new Error("No"));

    await user.click(
      await screen.findByRole("button", { name: "Try 2 files again" }),
    );

    expect(retry).toHaveBeenCalledExactlyOnceWith(undefined);
    expect(screen.queryByText("No")).not.toBeInTheDocument();
  });

  it("pauses and resumes all files with one button", async () => {
    await setup(["a", "b"]);

    await user.click(button("Pause all"));
    expect(screen.getByText("Paused")).toBeInTheDocument();
    expect(rows("Uploads")[0]).toContain("1 kB, paused");
    expect(button("Resume all")).toHaveFocus();

    await user.click(button("Resume all"));
    expect(screen.queryByText("Paused")).not.toBeInTheDocument();
  });

  it("moves the focus to the next file", async () => {
    await setup(["a", "b"]);

    await user.click(button("Cancel a"));
    await vi.waitFor(() => expect(button("Cancel b")).toHaveFocus());
  });

  it("keeps the focus in the list when its last button leaves", async () => {
    const { call } = await setup(["a"]);
    button("Pause all").focus();
    call("a").resolve();

    const title = await screen.findByRole("heading", {
      name: "1 file uploaded",
    });
    await vi.waitFor(() => expect(title).toHaveFocus());
  });

  it("announces a failure once, and the end", async () => {
    const { call } = await setup(["a", "b", "c"]);
    call("a").reject(new Error("No space"));
    const status = await screen.findByRole("status");
    await vi.waitFor(() => expect(status).toHaveTextContent("a: No space"));

    call("b").resolve();
    call("c").resolve();
    await vi.waitFor(() =>
      expect(status).toHaveTextContent(/^2 of 3 files uploaded$/),
    );
  });

  it("says that it waits without a network", async () => {
    await setup(["a"]);
    window.dispatchEvent(new Event("offline"));
    await tick();

    expect(
      screen.getByText("No connection. The upload goes on when it is back."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Pause all" }),
    ).not.toBeInTheDocument();

    window.dispatchEvent(new Event("online"));
    await tick();
    expect(screen.queryByText(/No connection/)).not.toBeInTheDocument();
  });

  it("folds when docked, still says what failed, and closes when done", async () => {
    const onclose = vi.fn();
    const { call } = await setup(["a", "b"], { dock: true, onclose });
    expect(
      screen.queryByRole("button", { name: "Close" }),
    ).not.toBeInTheDocument();

    await user.click(button("Hide files"));
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
    expect(button("Show files")).toHaveAttribute("aria-expanded", "false");

    call("a").reject(new Error("No"));
    expect(
      await screen.findByText("1 file needs your attention"),
    ).toBeInTheDocument();
    call("b").resolve();
    await user.click(await screen.findByRole("button", { name: "Close" }));
    expect(onclose).toHaveBeenCalledTimes(1);
  });
});
