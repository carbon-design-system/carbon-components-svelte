// What `bun run test:failed` (scripts/test-failed.ts) reads from the junit
// report `bun run test` writes.

const FILE_SUITE =
  /^ {2}<testsuite [^>]*\bfile="([^"]+)"[^>]*\bfailures="(\d+)"/gm;

/** The files with a failing test, or one that failed to load, in `xml`. */
export function failedFiles(xml: string): string[] {
  const files = new Set<string>();
  for (const [, file, failures] of xml.matchAll(FILE_SUITE)) {
    if (file && Number(failures) > 0) files.add(file);
  }
  return [...files];
}
