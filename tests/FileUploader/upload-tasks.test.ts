import { render, screen, waitFor } from "@testing-library/svelte";
import {
  createUploadTasks,
  type UploadOptions,
  type UploadTask,
} from "carbon-components-svelte/FileUploader/upload-tasks.js";
import { get } from "svelte/store";
import { user } from "../utils/user";
import FileUploaderUploadTasks from "./FileUploaderUploadTasks.test.svelte";

const file = (name: string) => new File(["a"], name);

/** An `upload` that settles by hand, with the calls it got. */
function manualUpload() {
  const calls: Array<
    {
      name: string;
      resolve: () => void;
      reject: (error: unknown) => void;
    } & UploadOptions
  > = [];
  const upload = (sent: File, options: UploadOptions) =>
    new Promise<void>((resolve, reject) => {
      calls.push({ name: sent.name, resolve, reject, ...options });
    });
  return { upload, calls, names: () => calls.map((call) => call.name) };
}

const settle = () => new Promise((resolve) => setTimeout(resolve));

const statuses = (uploads: Parameters<typeof get>[0]) =>
  (get(uploads) as ReadonlyArray<UploadTask>).map((task) => task.status);

describe("createUploadTasks", () => {
  it("uploads some at a time, in the order they were added", async () => {
    const { upload, calls, names } = manualUpload();
    const uploads = createUploadTasks(upload, { concurrency: 2 });

    uploads.add([file("a"), file("b"), file("c")]);
    expect(names()).toEqual(["a", "b"]);
    expect(statuses(uploads)).toEqual(["uploading", "uploading", "waiting"]);

    calls[1].resolve();
    await settle();

    expect(names()).toEqual(["a", "b", "c"]);
    expect(statuses(uploads)).toEqual(["uploading", "complete", "uploading"]);
  });

  it("keeps the progress between 0 and 1, and ignores it after the end", async () => {
    const { upload, calls } = manualUpload();
    const uploads = createUploadTasks(upload);
    uploads.add([file("a")]);
    expect(get(uploads)[0].progress).toBeUndefined();

    calls[0].progress(0.25);
    expect(get(uploads)[0].progress).toBe(0.25);
    calls[0].progress(1.4);
    expect(get(uploads)[0].progress).toBe(1);

    calls[0].resolve();
    await settle();
    calls[0].progress(0.5);
    expect(get(uploads)[0]).toMatchObject({ status: "complete", progress: 1 });
  });

  it("shows why a file failed and tries again those where it can help", async () => {
    const { upload, calls, names } = manualUpload();
    const uploads = createUploadTasks(upload);
    uploads.add([file("a"), file("b"), file("c")]);
    calls[0].reject(new Error("The connection was lost"));
    calls[1].reject(
      Object.assign(new Error("It has a password"), { retry: false }),
    );
    calls[2].reject(undefined);
    await settle();

    expect(
      get(uploads).map(({ error, canRetry }) => [error, canRetry]),
    ).toEqual([
      ["The connection was lost", true],
      ["It has a password", false],
      ["Upload failed", true],
    ]);

    uploads.retry();
    expect(names().slice(3)).toEqual(["a", "c"]);
    expect(get(uploads)[0].error).toBeUndefined();
    expect(statuses(uploads)).toEqual(["uploading", "error", "uploading"]);
  });

  it("aborts a file that sync takes out and starts the next one", () => {
    const { upload, calls, names } = manualUpload();
    const uploads = createUploadTasks(upload, { concurrency: 1 });
    const [a, b] = [file("a"), file("b")];
    uploads.sync([a, b]);

    uploads.sync([b]);

    expect(calls[0].signal.aborted).toBe(true);
    expect(names()).toEqual(["a", "b"]);
    expect(get(uploads)).toHaveLength(1);
  });

  it("holds every file while paused, also one added later", () => {
    const { upload, calls, names } = manualUpload();
    const uploads = createUploadTasks(upload);
    uploads.add([file("a")]);
    calls[0].progress(0.5);

    uploads.pause();
    uploads.add([file("b")]);
    expect(calls[0].signal.aborted).toBe(true);
    expect(statuses(uploads)).toEqual(["paused", "paused"]);
    expect(get(uploads)[0].progress).toBe(0.5);

    uploads.resume();
    expect(names()).toEqual(["a", "a", "b"]);
  });

  it("waits without a network instead of failing, and goes on with it", async () => {
    const onLine = vi.spyOn(navigator, "onLine", "get");
    try {
      const { upload, calls, names } = manualUpload();
      const uploads = createUploadTasks(upload);
      uploads.add([file("a")]);

      onLine.mockReturnValue(false);
      calls[0].reject(new TypeError("Failed to fetch"));
      await settle();
      expect(statuses(uploads)).toEqual(["waiting"]);
      expect(names()).toEqual(["a"]);

      onLine.mockReturnValue(true);
      window.dispatchEvent(new Event("online"));
      expect(names()).toEqual(["a", "a"]);
    } finally {
      onLine.mockRestore();
    }
  });

  it("shows each file's state in the rows of a FileUploader", async () => {
    const { upload, calls } = manualUpload();
    render(FileUploaderUploadTasks, {
      props: { upload, files: [file("a.txt"), file("b.txt")] },
    });
    expect(screen.queryByRole("button", { name: /^Remove/ })).toBeNull();

    calls[0].resolve();
    calls[1].reject(new Error("The connection was lost"));

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(
        "The connection was lost",
      ),
    );
    expect(screen.getByRole("img", { name: "Upload complete" })).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(calls).toHaveLength(3);
  });
});
