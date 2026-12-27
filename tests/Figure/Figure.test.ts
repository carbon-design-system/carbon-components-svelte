import { render, screen, waitFor, within } from "@testing-library/svelte";
import Figure from "carbon-components-svelte/Figure/Figure.svelte";
import { user } from "../utils/user";
import FigureTest from "./Figure.test.svelte";

const button = (name: string) => screen.getByRole("button", { name });

describe("Figure", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("names the figure, its toolbar and the table by the title", () => {
    render(FigureTest);

    const figure = screen.getByRole("figure", { name: "Highest memory" });
    expect(
      within(figure).getByRole("toolbar", { name: "Highest memory" }),
    ).toBeInTheDocument();
    expect(
      within(figure).getByRole("table", { name: "Highest memory" }),
    ).toBeInTheDocument();
  });

  it("leaves the name of a table that has its own title", () => {
    render(FigureTest, { props: { tableTitle: "Nodes" } });

    expect(screen.getByRole("table", { name: "Nodes" })).toBeInTheDocument();
  });

  it("takes an aria-label in place of the title", () => {
    render(Figure, { props: { titleText: "A", "aria-label": "B" } });

    expect(screen.getByRole("figure", { name: "B" })).toBeInTheDocument();
  });

  it("renders no caption and no actions without any of their props", () => {
    render(Figure);

    expect(screen.getByRole("figure").childElementCount).toBe(0);
  });

  it("copies the text, says so, and dispatches copy", async () => {
    const writeText = vi
      .spyOn(navigator.clipboard, "writeText")
      .mockResolvedValue();
    const onCopy = vi.fn();
    render(FigureTest, {
      props: { props: { copyText: "worker-fra-03,7.6" }, onCopy },
    });

    await user.click(button("Copy"));

    expect(writeText).toHaveBeenCalledWith("worker-fra-03,7.6");
    expect(onCopy).toHaveBeenCalledTimes(1);
    expect(button("Copied!")).toBeInTheDocument();
    await waitFor(() =>
      expect(
        screen
          .getAllByRole("status")
          .some((status) => status.textContent === "Copied!"),
      ).toBe(true),
    );
  });

  it("says that copying failed and dispatches copy:error", async () => {
    const error = new Error("denied");
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(error);
    const onCopyError = vi.fn();
    render(FigureTest, {
      props: { props: { copyText: "x" }, onCopyError },
    });

    await user.click(button("Copy"));

    expect(onCopyError).toHaveBeenCalledTimes(1);
    expect(button("Failed to copy")).toBeInTheDocument();
  });

  it("opens the expanded content in a modal and returns the focus", async () => {
    render(FigureTest, {
      props: { props: { expandedDescriptionText: "All nodes" } },
    });
    expect(screen.queryByText("worker-ams-01")).toBeNull();

    // Not a click: the pointer would stay on the button, and once its tooltip
    // shows, the tooltip takes the first Escape.
    button("Open").focus();
    await user.keyboard("{Enter}");

    const dialog = screen.getByRole("dialog", { name: "All nodes" });
    expect(within(dialog).getByText("worker-ams-01")).toBeInTheDocument();
    expect(screen.getByText("true")).toBeInTheDocument();
    expect(dialog.closest("figure")).toBeNull();

    await user.keyboard("{Escape}");
    expect(screen.getByText("false")).toBeInTheDocument();
    expect(button("Open")).toHaveFocus();
  });
});
