export type FileRejection = {
  file: File;
  reason: "type" | "size" | "duplicate" | "invalid" | "count" | "folder";
};

export type FileLimits = {
  accept?: string | ReadonlyArray<string>;
  minFileSize?: number;
  maxFileSize?: number;
  maxFiles?: number;
  multiple?: boolean;
};

/** Sort picked or dropped files into those a field takes and those it refuses. */
export function admitFiles(
  incoming: ReadonlyArray<File>,
  options: FileLimits & {
    preventDuplicate?: boolean;
    validateFiles?: (files: ReadonlyArray<File>) => ReadonlyArray<File>;
    existingFiles: ReadonlyArray<File>;
    /** An empty `File` for each dropped folder that can't be read. */
    unreadableFolders?: ReadonlyArray<File>;
  },
): {
  /** The field's new list. */
  files: ReadonlyArray<File>;
  added: ReadonlyArray<File>;
  rejected: FileRejection[];
};
