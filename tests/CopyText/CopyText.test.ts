import { render, screen, waitFor } from "@testing-library/svelte";
import { user } from "../utils/user";
import CopyText from "./CopyText.test.svelte";

describe("CopyText", () => {
  let writeText: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    writeText = vi.spyOn(navigator.clipboard, "writeText");
  });

  it("renders the text inline beside a copy button", () => {
    render(CopyText, { props: { text: "f8a2c91d" } });

    const root = screen.getByTestId("copy-text");
    expect(root.tagName).toBe("SPAN");
    expect(root).toHaveClass("bx--copy-text");
    expect(root.querySelector(".bx--copy-text__value")).toHaveTextContent(
      "f8a2c91d",
    );
    expect(
      screen.getByRole("button", { name: "Copy to clipboard" }),
    ).toBeInTheDocument();
  });

  it("copies `text` and dispatches copy", async () => {
    const consoleLog = vi.spyOn(console, "log");
    render(CopyText, { props: { text: "f8a2c91d" } });

    await user.click(screen.getByRole("button"));

    expect(writeText).toHaveBeenCalledWith("f8a2c91d");
    expect(consoleLog).toHaveBeenCalledWith("copied");
  });

  it("prefers text over slot content when both are set", async () => {
    render(CopyText, { props: { useSlot: true, text: "override" } });

    await user.click(screen.getByRole("button"));

    expect(writeText).toHaveBeenCalledWith("override");
  });

  it("uses a custom copy function", async () => {
    const copy = vi.fn();
    render(CopyText, { props: { text: "abc", copy } });

    await user.click(screen.getByRole("button"));

    expect(copy).toHaveBeenCalledWith("abc");
    expect(writeText).not.toHaveBeenCalled();
  });

  it("dispatches copy:error when copying fails", async () => {
    const consoleLog = vi.spyOn(console, "log");
    render(CopyText, {
      props: {
        text: "abc",
        copy: () => Promise.reject(new Error("nope")),
      },
    });

    await user.click(screen.getByRole("button"));

    expect(consoleLog).toHaveBeenCalledWith("copy-error");
  });

  it("exposes ref to the root element", () => {
    const { component } = render(CopyText, { props: { text: "abc" } });

    expect(component.ref).toBe(screen.getByTestId("copy-text"));
  });

  it("copies the text content of the slot when text is unset", async () => {
    render(CopyText, { props: { useSlot: true } });

    await user.click(screen.getByRole("button"));

    expect(writeText).toHaveBeenCalledWith("host:5432");
  });

  it("copies an empty string when there is no value", async () => {
    render(CopyText);

    await user.click(screen.getByRole("button"));

    expect(writeText).toHaveBeenCalledWith("");
  });

  it("reads the current text at click time", async () => {
    const { component } = render(CopyText, { props: { text: "before" } });

    component.text = "after";
    await user.click(screen.getByRole("button"));

    expect(writeText).toHaveBeenCalledWith("after");
  });

  it("labels the button with iconDescription", () => {
    render(CopyText, {
      props: { text: "abc", extra: { iconDescription: "Copy endpoint" } },
    });

    expect(
      screen.getByRole("button", { name: "Copy endpoint" }),
    ).toBeInTheDocument();
  });

  it("shows feedback in the tooltip after copying", async () => {
    render(CopyText, {
      props: { text: "abc", extra: { feedback: "Endpoint copied" } },
    });

    await user.click(screen.getByRole("button"));

    await waitFor(() =>
      expect(
        document.querySelector("[data-floating-portal]"),
      ).toHaveTextContent("Endpoint copied"),
    );
  });

  it("shows errorFeedback when copying fails", async () => {
    render(CopyText, {
      props: {
        text: "abc",
        copy: () => Promise.reject(new Error("nope")),
        extra: { errorFeedback: "Could not copy" },
      },
    });

    await user.click(screen.getByRole("button"));

    await waitFor(() =>
      expect(
        document.querySelector("[data-floating-portal]"),
      ).toHaveTextContent("Could not copy"),
    );
  });

  it("describes the button with the value", () => {
    render(CopyText, { props: { text: "abc" } });

    expect(screen.getByRole("button")).toHaveAccessibleDescription("abc");
  });

  it("joins a consumer's aria-describedby after the value", () => {
    render(CopyText, {
      props: { text: "abc", extra: { "aria-describedby": "hint" } },
    });

    const button = screen.getByRole("button");
    const [valueId, hint] = (
      button.getAttribute("aria-describedby") ?? ""
    ).split(" ");
    expect(document.getElementById(valueId)).toHaveTextContent("abc");
    expect(hint).toBe("hint");
  });

  it("merges restProps and keeps the root class", () => {
    render(CopyText, {
      props: {
        text: "abc",
        extra: { class: "custom", id: "endpoint", title: "Endpoint" },
      },
    });

    const root = screen.getByTestId("copy-text");
    expect(root).toHaveClass("custom", "bx--copy-text");
    expect(root).toHaveAttribute("id", "endpoint");
    expect(root).toHaveAttribute("title", "Endpoint");
  });

  describe("short", () => {
    const sha = "697189126cdfeb13f6f5f31f462ba2ff366cbe66";

    it("shows the short form and copies all of the text", async () => {
      render(CopyText, { props: { text: sha, extra: { short: 7 } } });
      const shown = screen.getByText("6971891");
      expect(shown).toHaveAccessibleDescription(sha);

      await user.click(screen.getByRole("button"));
      expect(writeText).toHaveBeenCalledWith(sha);
    });

    it("shows all of the text in a tooltip on focus", async () => {
      render(CopyText, { props: { text: sha, extra: { short: 7 } } });
      await user.tab();
      expect(screen.getByText("6971891")).toHaveFocus();
      const box = document.querySelector(".bx--tooltip-portal__content");
      expect(box).toHaveTextContent(sha);
    });

    it("has no tab stop or description when nothing is cut", () => {
      render(CopyText, { props: { text: "v2.14", extra: { short: 7 } } });
      const shown = screen.getByText("v2.14");
      expect(shown).not.toHaveAttribute("tabindex");
      expect(shown).not.toHaveAttribute("aria-describedby");
    });

    it("is replaced by the slot", () => {
      render(CopyText, {
        props: { text: sha, useSlot: true, extra: { short: 7 } },
      });
      expect(screen.getByTestId("copy-text")).toHaveTextContent("host:5432");
      expect(screen.queryByText("6971891")).not.toBeInTheDocument();
    });

    it("describes the link with all of the text", () => {
      render(CopyText, {
        props: { text: sha, extra: { short: 7, href: "#/commit" } },
      });
      const link = screen.getByRole("link", { name: "6971891" });
      expect(link).toHaveAttribute("href", "#/commit");
      expect(link).toHaveAccessibleDescription(sha);
    });
  });
});
