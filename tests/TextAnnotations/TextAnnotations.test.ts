import { fireEvent, render, screen, within } from "@testing-library/svelte";
import { tick } from "svelte";
import { createTextAnchor } from "../../src/TextAnnotations/text-anchor.js";
import { user } from "../utils/user";
import TextAnnotationsTest from "./TextAnnotations.test.svelte";

const TEXT =
  "Kestner moves parts between Hamburg, Leipzig and Verona. Tidewell pays 1.2 million a year, in twelve equal parts. Each invoice is paid within thirty days after it arrives.";

const annotate = (id: string, quote: string, text = TEXT) => {
  const start = text.indexOf(quote);
  return { id, ...createTextAnchor(text, start, start + quote.length) };
};

const ANNOTATIONS = [
  annotate("days", "within thirty days"),
  annotate("price", "1.2 million"),
  annotate("parts", "1.2 million a year, in twelve equal parts"),
  annotate("plants", "Hamburg, Leipzig and Verona"),
];

const entries = () =>
  Array.from(
    screen
      .getByRole("region", { name: "Comments" })
      .querySelectorAll("ol > li"),
  ).filter((entry) => entry.querySelector("[class*='__words']"));

const quotes = () =>
  entries().map((entry) =>
    entry.querySelector("[class*='__words']")?.textContent?.trim(),
  );

const state = () => JSON.parse(screen.getByTestId("state").textContent ?? "");

/** Selects words in the text, as a pointer or the keyboard would. */
const select = async (words: string) => {
  const node = screen.getByRole("region", { name: "Text" }).querySelector("p")
    ?.firstChild as Text;
  const start = node.data.indexOf(words);
  document
    .getSelection()
    ?.setBaseAndExtent(node, start, node, start + words.length);
  document.dispatchEvent(new Event("selectionchange"));
  await tick();
};

const button = () => screen.queryByRole("button", { name: "Comment" });

const startComment = async (words: string) => {
  await select(words);
  await user.click(button() as HTMLElement);
  return screen.getByRole("textbox", { name: "Comment" });
};

const setup = (props = {}) => {
  const onReanchor = vi.fn();
  const result = render(TextAnnotationsTest, {
    props: { text: TEXT, annotations: ANNOTATIONS, onReanchor, ...props },
  });
  return { ...result, onReanchor };
};

describe("TextAnnotations", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("lists the comments in the order of the text, the longer words first", async () => {
    const { onReanchor } = setup();
    await tick();
    expect(quotes()).toEqual([
      "Hamburg, Leipzig and Verona",
      "1.2 million a year, in twelve equal parts",
      "1.2 million",
      "within thirty days",
    ]);
    expect(onReanchor).not.toHaveBeenCalled();
  });

  it("follows the words when the text changes, and says where they are", async () => {
    const { rerender, onReanchor } = setup();
    await tick();
    const next = `New. ${TEXT.replace("thirty", "sixty").replace(
      " between Hamburg, Leipzig and Verona",
      "",
    )}`;
    await rerender({ text: next });

    await vi.waitFor(() =>
      expect(quotes()).toEqual([
        "Hamburg, Leipzig and Verona",
        "1.2 million a year, in twelve equal parts",
        "1.2 million",
        "within sixty days",
      ]),
    );
    const [gone, , , changed] = entries() as HTMLElement[];
    expect(gone).toHaveTextContent("This text is no longer in the document");
    expect(within(gone).queryByRole("button", { name: /Hamburg/ })).toBeNull();
    expect(changed).toHaveTextContent(
      "Changed since, it was “within thirty days”",
    );

    expect(onReanchor).toHaveBeenCalledTimes(1);
    const [changes] = onReanchor.mock.calls[0];
    const start = next.indexOf("within sixty days");
    expect(changes).toHaveLength(4);
    expect(changes).toContainEqual({
      id: "days",
      ...createTextAnchor(next, start, start + "within sixty days".length),
      quote: undefined,
    });
  });

  it("waits for a pause between changes to the text", async () => {
    vi.useFakeTimers();
    const { rerender, onReanchor } = setup({ stores: false });
    await tick();
    await rerender({ text: `x${TEXT}` });
    await vi.advanceTimersByTimeAsync(200);
    await rerender({ text: `xx${TEXT}` });
    await vi.advanceTimersByTimeAsync(200);
    await rerender({ text: `xxx${TEXT}` });
    await vi.advanceTimersByTimeAsync(200);
    expect(onReanchor).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(300);
    expect(onReanchor).toHaveBeenCalledTimes(2);
    const [changes] = onReanchor.mock.calls[1];
    expect(changes[0].range.start).toBe(ANNOTATIONS[0].range.start + 3);
  });

  it("makes the comment with the focus the active one", async () => {
    setup();
    await tick();
    screen.getByRole("region", { name: "Text" }).focus();
    expect(screen.queryByRole("textbox")).toBeNull();

    // Past the button of a narrow container.
    await user.tab();
    await user.tab();
    expect(state().activeId).toBe("plants");
    expect(document.activeElement).toHaveAttribute("aria-current", "true");
    await user.tab();
    expect(screen.getByRole("textbox")).toHaveFocus();
    expect(entries()[0]).toContainElement(screen.getByRole("textbox"));
  });

  it("goes back to the words with Escape, but not from a text", async () => {
    setup({ activeId: "price", open: true });
    await tick();
    const field = screen.getByRole("textbox");
    await user.type(field, "Is this new?");
    await user.keyboard("{Escape}");
    expect(field).toHaveFocus();
    expect(field).toHaveValue("Is this new?");

    await user.clear(field);
    await user.keyboard("{Escape}");
    const text = screen.getByRole("region", { name: "Text" });
    expect(text).toHaveFocus();
    expect(state().open).toBe(false);
    const { anchorNode, anchorOffset } = document.getSelection() ?? {};
    expect(anchorNode?.textContent?.slice(anchorOffset)).toMatch(
      /^1\.2 million/,
    );
  });

  it("opens the list when the page sets the active comment", async () => {
    const { rerender } = setup({ activeId: "price" });
    await tick();
    expect(state().open).toBe(false);
    await rerender({ activeId: "days" });
    await tick();
    expect(state()).toMatchObject({ activeId: "days", open: true });
  });

  it("says nothing of the words while the text is still to come", async () => {
    const { rerender, onReanchor } = setup({ text: "" });
    await tick();
    expect(quotes()).toHaveLength(4);
    expect(screen.queryByText(/no longer in the document/)).toBeNull();
    await rerender({ text: TEXT });
    await tick();
    expect(onReanchor).not.toHaveBeenCalled();
  });

  it("goes to the next comment when the active one is taken out", async () => {
    const without = (...ids: string[]) =>
      ANNOTATIONS.filter(({ id }) => !ids.includes(id));
    const { rerender } = setup();
    await tick();
    screen.getByRole("button", { name: "1.2 million" }).focus();
    await tick();
    screen.getByRole("textbox").focus();
    await rerender({ annotations: without("price") });
    await tick();
    expect(
      screen.getByRole("button", { name: "within thirty days" }),
    ).toHaveFocus();
    expect(state().activeId).toBe("days");

    await rerender({ annotations: without("price", "days") });
    await tick();
    expect(
      screen.getByRole("button", { name: /in twelve equal parts/ }),
    ).toHaveFocus();

    await rerender({ annotations: [] });
    await tick();
    expect(screen.getByRole("region", { name: "Text" })).toHaveFocus();
    expect(state().activeId).toBeNull();
  });

  it("keeps the active comment until its annotation comes", async () => {
    const { rerender } = setup({ activeId: "price", annotations: [] });
    await tick();
    await rerender({ annotations: ANNOTATIONS.slice(0, 1) });
    await tick();
    expect(state().activeId).toBe("price");
    await rerender({ annotations: ANNOTATIONS.slice(1) });
    await tick();
    expect(screen.getByRole("button", { name: "1.2 million" })).toHaveAttribute(
      "aria-current",
      "true",
    );
    expect(document.body).toHaveFocus();
  });

  it("counts the comments that aren't done", async () => {
    setup({
      annotations: ANNOTATIONS.map((annotation) => ({
        ...annotation,
        done: annotation.id === "price",
      })),
    });
    await tick();
    expect(
      screen.getByRole("heading", { name: /^Comments 3/ }),
    ).toBeInTheDocument();
  });

  it("makes an entry active on the click, not on the press before it", async () => {
    setup({ activeId: "plants" });
    await tick();
    const quote = screen.getByRole("button", { name: "within thirty days" });
    await fireEvent.pointerDown(quote);
    quote.focus();
    expect(state().activeId).toBe("plants");
    await fireEvent.click(quote);
    expect(state().activeId).toBe("days");
  });

  describe("a new comment", () => {
    it("stands at its place in the text, and becomes an annotation", async () => {
      const onComment = vi.fn();
      setup({ activeId: "price", onComment });
      await tick();
      const field = await startComment("Each invoice");
      expect(field).toHaveFocus();
      expect(state().activeId).toBeNull();
      expect(quotes()).toEqual([
        "Hamburg, Leipzig and Verona",
        "1.2 million a year, in twelve equal parts",
        "1.2 million",
        "Each invoice",
        "within thirty days",
      ]);
      expect(
        screen.getByRole("heading", { name: /^Comments 4/ }),
      ).toBeInTheDocument();

      await user.type(field, "Also partial ones?");
      await user.click(screen.getByRole("button", { name: "Send" }));
      expect(onComment).toHaveBeenCalledWith({
        text: "Also partial ones?",
        mentions: [],
        ...annotate("", "Each invoice"),
        id: undefined,
      });
      expect(quotes()).toHaveLength(5);
      expect(state().activeId).toBe("Also partial ones?");
      expect(
        screen.getByRole("button", { name: "Each invoice" }),
      ).toHaveFocus();
    });

    it("keeps its text while another comment is active", async () => {
      setup();
      await tick();
      const field = await startComment("Each invoice");
      await user.type(field, "Also partial ones?");
      await user.keyboard("{Escape}");
      expect(field).toHaveFocus();
      await user.click(screen.getByRole("button", { name: "1.2 million" }));
      expect(state().activeId).toBe("price");
      expect(screen.getByRole("textbox", { name: "Comment" })).toHaveValue(
        "Also partial ones?",
      );
    });

    it("goes without a text, back to the words", async () => {
      setup();
      await tick();
      await startComment("Each invoice");
      await user.keyboard("{Escape}");
      expect(quotes()).toHaveLength(4);
      expect(screen.getByRole("region", { name: "Text" })).toHaveFocus();

      await startComment("Each invoice");
      await user.click(screen.getByRole("button", { name: "1.2 million" }));
      expect(quotes()).toHaveLength(4);
    });

    it("stays open until its annotation comes when the page keeps it", async () => {
      const { rerender } = setup({ refuse: true });
      await tick();
      const field = await startComment("Each invoice");
      await user.type(field, "Also partial ones?");
      await user.click(screen.getByRole("button", { name: "Send" }));
      expect(field).toHaveValue("Also partial ones?");

      await rerender({
        annotations: [...ANNOTATIONS, annotate("new", "Each invoice")],
      });
      await tick();
      expect(quotes()).toHaveLength(5);
      expect(state()).toMatchObject({ activeId: "new", value: "" });
    });
  });
});
