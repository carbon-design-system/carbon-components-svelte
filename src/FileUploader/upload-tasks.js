// @ts-check
import { writable } from "svelte/store";

/** @typedef {import("./upload-tasks.js").UploadTask} UploadTask */

/** Whether the browser knows it has no network. `false` on the server. */
function isOffline() {
  return typeof navigator !== "undefined" && navigator.onLine === false;
}

/**
 * Runs `upload` for each file, a few at a time and in order, and keeps the
 * state of each one. It makes no request itself.
 *
 * @type {typeof import("./upload-tasks.js").createUploadTasks}
 */
export function createUploadTasks(upload, options = {}) {
  const { concurrency = 3, errorText = "Upload failed" } = options;

  /** @type {import("svelte/store").Writable<ReadonlyArray<UploadTask>>} */
  const store = writable([]);
  /** @type {ReadonlyArray<UploadTask>} */
  let tasks = [];
  /** @type {Map<File, AbortController>} */
  const running = new Map();
  let nextId = 0;
  let allPaused = false;
  let waitsForNetwork = false;

  /** @param {ReadonlyArray<UploadTask>} next */
  function write(next) {
    tasks = next;
    store.set(next);
  }

  /**
   * @param {File | undefined} file Every file when `undefined`.
   * @param {(task: UploadTask) => UploadTask} change
   */
  function update(file, change) {
    write(
      tasks.map((task) =>
        file === undefined || task.file === file ? change(task) : task,
      ),
    );
  }

  /** @param {File} file */
  function abort(file) {
    const controller = running.get(file);
    running.delete(file);
    controller?.abort();
  }

  function handleOnline() {
    waitsForNetwork = false;
    startNext();
  }

  function waitForNetwork() {
    if (waitsForNetwork) return;
    waitsForNetwork = true;
    window.addEventListener("online", handleOnline, { once: true });
  }

  function startNext() {
    while (running.size < concurrency) {
      const next = tasks.find((task) => task.status === "waiting");
      if (!next) return;
      if (isOffline()) {
        waitForNetwork();
        return;
      }
      start(next.file);
    }
  }

  /** @param {File} file */
  async function start(file) {
    const controller = new AbortController();
    running.set(file, controller);
    const isCurrent = () => running.get(file) === controller;
    update(file, (task) => ({ ...task, status: "uploading" }));
    /** @type {Partial<UploadTask>} */
    let outcome;
    try {
      await upload(file, {
        signal: controller.signal,
        progress(ratio) {
          if (!isCurrent()) return;
          const progress = Math.min(1, Math.max(0, ratio));
          update(file, (task) => ({ ...task, progress }));
        },
      });
      outcome = { status: "complete", progress: 1 };
    } catch (error) {
      // Nobody did anything wrong: it starts again with the network.
      outcome = isOffline()
        ? { status: "waiting" }
        : {
            status: "error",
            error:
              error instanceof Error && error.message
                ? error.message
                : errorText,
            canRetry: /** @type {any} */ (error)?.retry !== false,
          };
    }
    if (!isCurrent()) return;
    running.delete(file);
    update(file, (task) => ({ ...task, ...outcome }));
    startNext();
  }

  /** @param {ReadonlyArray<File>} files */
  function add(files) {
    const known = new Set(tasks.map((task) => task.file));
    const added = files.filter((file) => !known.has(file));
    if (added.length === 0) return;
    write([
      ...tasks,
      ...added.map((file) => ({
        id: `upload-${nextId++}`,
        file,
        status: /** @type {UploadTask["status"]} */ (
          allPaused ? "paused" : "waiting"
        ),
        progress: undefined,
        error: undefined,
        canRetry: false,
      })),
    ]);
    startNext();
  }

  /** @param {(task: UploadTask) => boolean} isGone */
  function remove(isGone) {
    const gone = tasks.filter(isGone);
    if (gone.length === 0) return;
    for (const task of gone) abort(task.file);
    write(tasks.filter((task) => !gone.includes(task)));
    startNext();
  }

  return {
    subscribe: store.subscribe,
    add,
    sync(files) {
      const wanted = new Set(files);
      remove((task) => !wanted.has(task.file));
      add(files);
    },
    remove(file) {
      remove((task) => file === undefined || task.file === file);
    },
    retry(file) {
      update(file, (task) =>
        task.status === "error" && (file !== undefined || task.canRetry)
          ? {
              ...task,
              status: "waiting",
              progress: undefined,
              error: undefined,
              canRetry: false,
            }
          : task,
      );
      startNext();
    },
    pause(file) {
      if (file === undefined) allPaused = true;
      update(file, (task) => {
        if (task.status !== "uploading" && task.status !== "waiting") {
          return task;
        }
        abort(task.file);
        return { ...task, status: "paused" };
      });
      startNext();
    },
    resume(file) {
      if (file === undefined) allPaused = false;
      update(file, (task) =>
        task.status === "paused" ? { ...task, status: "waiting" } : task,
      );
      startNext();
    },
  };
}

/**
 * The props that show `tasks` in the rows of a `FileUploader`.
 *
 * @type {typeof import("./upload-tasks.js").uploadTaskProps}
 */
export function uploadTaskProps(tasks) {
  const byFile = new Map(tasks.map((task) => [task.file, task]));
  return {
    fileStatus(file) {
      const status = byFile.get(file)?.status;
      if (status === "complete") return "complete";
      return status === "error" ? "edit" : "uploading";
    },
    fileInvalid: (file) => byFile.get(file)?.status === "error",
    fileErrorSubject: (file) => byFile.get(file)?.error ?? "",
  };
}
