import {
  createTextIndex,
  toDomRange,
  toTextRange,
} from "../../src/TextAnnotations/text-index.js";

function setup(html: string) {
  const root = document.createElement("div");
  root.innerHTML = html;
  document.body.append(root);
  return { root, index: createTextIndex(root) };
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("text index", () => {
  it("reads the same text however the markup is written", () => {
    const { index } = setup(`
      <h2>1. Term</h2>
      <p>
        This <em>agree</em>ment begins
        on <a href="#d">March 1</a>.<style>p { color: red }</style>
      </p>
      <ul><li>Twelve months</li><li>Then yearly</li></ul>
    `);
    expect(index.text).toBe(
      "1. Term\nThis agreement begins on March 1.\nTwelve months\nThen yearly",
    );
    expect(
      setup(
        "<h2>1. Term</h2><p>This agreement begins on March 1.</p><p>Twelve months</p><p>Then yearly</p>",
      ).index.text,
    ).toBe(index.text);
  });

  it("goes from offsets to the page and back", () => {
    const { index } = setup(
      Array.from(
        { length: 40 },
        (_, i) => `<p>Clause ${i}\n   <em>bin</em>ds the <b>parties</b>.</p>`,
      ).join("\n"),
    );
    for (const words of [
      "Clause 0",
      "7 binds the",
      "parties.\nClause 20 bin",
      "ds the parties.",
    ]) {
      const start = index.text.indexOf(words);
      const end = start + words.length;
      const range = toDomRange(index, start, end);
      if (!range) throw new Error("no range");
      expect(range.toString().replaceAll(/\s+/g, " ")).toBe(
        words.replaceAll("\n", " "),
      );
      expect(toTextRange(index, range)).toEqual({ start, end });
    }
  });

  it("leaves out white space that was selected at the ends", () => {
    const { root, index } = setup("<p>One two </p> <p> three</p>");
    const range = document.createRange();
    const [first, second] = root.querySelectorAll("p");
    range.setStart(first.firstChild as Text, 3);
    range.setEnd(second.firstChild as Text, 1);
    const { start, end } = toTextRange(index, range);
    expect(index.text.slice(start, end)).toBe("two");
  });

  it("covers an element that is selected as a whole", () => {
    const { root, index } = setup("<p>One</p><p>two <b>three</b></p><p>x</p>");
    const range = document.createRange();
    range.selectNode(root.children[1]);
    const { start, end } = toTextRange(index, range);
    expect(index.text.slice(start, end)).toBe("two three");
  });

  it("has no range where there is no text", () => {
    const { root, index } = setup("<p>One</p><p> </p>");
    const range = document.createRange();
    range.selectNodeContents(root.children[1]);
    const { start, end } = toTextRange(index, range);
    expect(end - start).toBe(0);
    expect(toDomRange(index, start, end)).toBeNull();
  });
});
