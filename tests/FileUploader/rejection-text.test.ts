import { fileRejectionText } from "../../src/FileUploader/rejection-text.js";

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
    [[".csv", "application/vnd.ms-excel"], "a.pdf can't be added."],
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
