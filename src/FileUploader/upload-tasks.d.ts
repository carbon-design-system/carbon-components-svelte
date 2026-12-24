import type { Readable } from "svelte/store";

export type UploadTask = {
  /** Unique in its list, such as for an `{#each}` key. */
  id: string;
  file: File;
  /**
   * `"waiting"` until it is its turn, or until the network is back.
   * `"paused"` until `resume`.
   */
  status: "waiting" | "uploading" | "paused" | "complete" | "error";
  /** From 0 to 1. `undefined` until `upload` reports it. */
  progress: number | undefined;
  /** What happened, with `status` `"error"`. */
  error: string | undefined;
  /** Whether trying again can help, with `status` `"error"`. */
  canRetry: boolean;
};

export type UploadOptions = {
  /** Aborted when the file is removed or paused. Pass it to `fetch`. */
  signal: AbortSignal;
  /** Report how much is sent, from 0 to 1. */
  progress: (ratio: number) => void;
};

/**
 * Send one file. Reject to report a failure: the message of the error is shown
 * to the user. Set `retry: false` on the error when trying again can't help.
 */
export type UploadFile = (
  file: File,
  options: UploadOptions,
) => Promise<unknown>;

export type UploadTasksOptions = {
  /**
   * How many files upload at the same time.
   * @default 3
   */
  concurrency?: number;
  /**
   * What to show for an error without a message.
   * @default "Upload failed"
   */
  errorText?: string;
};

/** A store with one task for each file, in the order they were added. */
export type UploadTasks = Readable<ReadonlyArray<UploadTask>> & {
  /** Add files after those that wait. A file that is in the list stays. */
  add: (files: ReadonlyArray<File>) => void;
  /** Make the list hold exactly `files`: add the new ones, stop the others. */
  sync: (files: ReadonlyArray<File>) => void;
  /** Stop a file and take it out, or all of them without an argument. */
  remove: (file?: File) => void;
  /**
   * Try a failed file again. Without an argument, every one with `canRetry`.
   */
  retry: (file?: File) => void;
  /** Stop a file for now. Without an argument, all and those added later. */
  pause: (file?: File) => void;
  /**
   * Go on with a paused file, or with all of them. `upload` is called again,
   * so a file starts over unless your function can continue one.
   */
  resume: (file?: File) => void;
};

/**
 * Upload files a few at a time and in order. The helper makes no request: it
 * calls `upload` and keeps the progress, the errors and the queue. Without a
 * network the files wait, and go on when it is back.
 * @example
 * ```svelte
 * <script>
 *   import { createUploadTasks, FileUploader, uploadTaskProps } from "carbon-components-svelte";
 *
 *   let files = [];
 *   const uploads = createUploadTasks((file, { signal }) =>
 *     fetch("/files", { method: "POST", body: file, signal }),
 *   );
 *   $: uploads.sync(files);
 * </script>
 *
 * <FileUploader multiple bind:files {...uploadTaskProps($uploads)} />
 * ```
 */
export function createUploadTasks(
  upload: UploadFile,
  options?: UploadTasksOptions,
): UploadTasks;

/** The props that show the tasks in the rows of a `FileUploader`. */
export function uploadTaskProps(tasks: ReadonlyArray<UploadTask>): {
  fileStatus: (file: File) => "uploading" | "edit" | "complete";
  fileInvalid: (file: File) => boolean;
  fileErrorSubject: (file: File) => string;
};
