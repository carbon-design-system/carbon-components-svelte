/**
 * The accepted types as people name them: "PDF, Word or images". Empty when
 * a type has no such name, since a shorter list would be wrong.
 */
export function typeList(accept: string | ReadonlyArray<string>): string;

/** The name of a file's type by its ending, such as "Word" for `.docx`. */
export function fileTypeName(file: { name: string }): string | undefined;

/**
 * Whether a file of this MIME type can't be added. All a browser tells about
 * a file before the drop. `false` when the types can't be compared.
 */
export function isRefusedType(
  type: string,
  accept: string | ReadonlyArray<string>,
): boolean;
