/**
 * Say which files fit, from the props that check them: "PDF, Word or Excel,
 * up to 25 MB each." Empty without a limit. `locale` is for the numbers.
 * @example
 * ```svelte
 * <script>
 *   const limits = { accept: [".pdf"], maxFileSize: 25_000_000, multiple: true };
 * </script>
 *
 * <p id="limits">{fileLimitsText(limits)}</p>
 * <FileUploaderDropContainer {...limits} aria-describedby="limits" />
 * ```
 */
export function fileLimitsText(
  limits: {
    accept?: string | ReadonlyArray<string>;
    minFileSize?: number;
    maxFileSize?: number;
    maxFiles?: number;
    multiple?: boolean;
  },
  locale?: string,
): string;
