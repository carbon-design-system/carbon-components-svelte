// @vitest-environment node
import { fileLimitsText } from "../../src/FileUploader/limits-text.js";
import {
  fileRejectionReason,
  fileRejectionText,
} from "../../src/FileUploader/rejection-text.js";

const file = (name: string, size = 0) => new File(["x".repeat(size)], name);

describe("fileRejectionText", () => {
  it.each([
    [[".pem"], "a.pdf can't be added. Use PEM."],
    [
      [".pem", ".crt", "image/*"],
      "a.pdf can't be added. Use PEM, CRT or images.",
    ],
    ["image/svg+xml,image/png", "a.pdf can't be added. Use SVG or PNG."],
    // A shorter list would leave out a type that works.
    [[".csv", "application/octet-stream"], "a.pdf can't be added."],
    [
      [".docx", ".doc", "application/vnd.ms-excel"],
      "a.pdf can't be added. Use Word or Excel.",
    ],
  ])("names the types of %j", (accept, text) => {
    expect(fileRejectionText([file("a.pdf")], "type", { accept })).toBe(text);
  });

  it.each([
    [2100, "a.pem is 2.1 kB. The limit is 1 kB."],
    [5, "a.pem is 5 B. The minimum is 10 B."],
    [0, "a.pem is empty."],
  ])("says the size of a file with %i bytes", (size, text) => {
    const limits = { minFileSize: 10, maxFileSize: 1000 };
    expect(fileRejectionText([file("a.pem", size)], "size", limits)).toBe(text);
  });

  it("counts more than one file", () => {
    const files = [file("a.pem"), file("b.pem")];
    expect(fileRejectionText(files, "count", { maxFiles: 1 })).toBe(
      "2 files weren't added. The limit is 1 file.",
    );
    expect(fileRejectionText(files, "duplicate", {})).toBe(
      "2 files are already added.",
    );
  });
});

describe("fileRejectionReason", () => {
  const limits = {
    accept: [".pdf"],
    minFileSize: 10,
    maxFileSize: 1000,
    maxFiles: 2,
  };

  it.each([
    ["a.dwg", 20, "type", "DWG files can't be added. Use PDF."],
    ["README", 20, "type", "This type can't be added. Use PDF."],
    ["a.pdf", 2100, "size", "2.1 kB, the limit is 1 kB."],
    ["a.pdf", 5, "size", "5 B, the minimum is 10 B."],
    ["a.pdf", 0, "size", "The file is empty. It may still be syncing."],
    ["a.pdf", 20, "count", "The limit is 2 files."],
  ] as const)(
    "says why %s with %i bytes is refused by %s",
    (name, size, reason, text) => {
      expect(fileRejectionReason(file(name, size), reason, limits)).toBe(text);
    },
  );
});

describe("fileLimitsText", () => {
  it.each([
    [
      {
        accept: [".pdf", ".docx", ".xlsx"],
        minFileSize: 1,
        maxFileSize: 25_000_000,
        multiple: true,
      },
      "PDF, Word or Excel, up to 25 MB each.",
    ],
    [{ accept: "image/*", maxFileSize: 5_000_000 }, "Images, up to 5 MB."],
    [
      { minFileSize: 1000, maxFiles: 10, multiple: true },
      "At least 1 kB each, 10 files at most.",
    ],
    [{ multiple: true }, ""],
  ])("puts %j into words", (limits, text) => {
    expect(fileLimitsText(limits)).toBe(text);
  });
});

it("writes sizes and counts in the locale", () => {
  const limits = { maxFileSize: 1_500_000, maxFiles: 1200, multiple: true };
  expect(fileLimitsText(limits, "de")).toBe(
    "Up to 1,5 MB each, 1.200 files at most.",
  );
  const many = Array.from({ length: 1204 }, () => file("a.pdf"));
  expect(fileRejectionText(many, "count", limits, "de")).toBe(
    "1.204 files weren't added. The limit is 1.200 files.",
  );
  expect(
    fileRejectionReason(file("a.pdf", 1_600_000), "size", limits, "de"),
  ).toBe("1,6 MB, the limit is 1,5 MB.");
});
