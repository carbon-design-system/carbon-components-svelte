import { render, screen } from "@testing-library/svelte";
import { user } from "../utils/user";
import ListBox from "./ListBox.test.svelte";

function getRoot(container: HTMLElement) {
  const el = container.querySelector<HTMLElement>(".bx--list-box");
  assert(el);
  return el;
}

describe("ListBox", () => {
  it("should not set a role on the root element", () => {
    const { container } = render(ListBox);

    expect(getRoot(container)).not.toHaveAttribute("role");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("should handle invalid state", () => {
    const { container } = render(ListBox, {
      props: {
        invalid: true,
        invalidText: "Invalid selection",
      },
    });

    const listbox = getRoot(container);
    expect(listbox).toHaveAttribute("data-invalid", "true");
    expect(screen.getByText("Invalid selection")).toBeInTheDocument();
    expect(screen.getByText("Invalid selection")).toHaveClass(
      "bx--form-requirement",
    );
    expect(screen.getByText("Invalid selection")).toHaveAttribute(
      "role",
      "alert",
    );
  });

  it("should handle warning state", () => {
    const { container } = render(ListBox, {
      props: {
        warn: true,
        warnText: "Warning message",
      },
    });

    const listbox = getRoot(container);
    expect(listbox).toHaveClass("bx--list-box--warning");
    expect(screen.getByText("Warning message")).toBeInTheDocument();
    expect(screen.getByText("Warning message")).toHaveClass(
      "bx--form-requirement",
    );
  });

  it("should render no id on the form-requirement text by default", () => {
    render(ListBox, {
      props: {
        invalid: true,
        invalidText: "Invalid selection",
      },
    });

    expect(screen.getByText("Invalid selection")).not.toHaveAttribute("id");
  });

  it("should set invalidId on the invalid text", () => {
    render(ListBox, {
      props: {
        invalid: true,
        invalidText: "Invalid selection",
        invalidId: "custom-error-id",
      },
    });

    expect(screen.getByText("Invalid selection")).toHaveAttribute(
      "id",
      "custom-error-id",
    );
  });

  it("should set warnId on the warning text", () => {
    render(ListBox, {
      props: {
        warn: true,
        warnText: "Warning message",
        warnId: "custom-warn-id",
      },
    });

    expect(screen.getByText("Warning message")).toHaveAttribute(
      "id",
      "custom-warn-id",
    );
  });

  it("should prioritize invalid over warning", () => {
    const { container } = render(ListBox, {
      props: {
        invalid: true,
        invalidText: "Invalid",
        warn: true,
        warnText: "Warning",
      },
    });

    const listbox = getRoot(container);
    expect(listbox).toHaveAttribute("data-invalid", "true");
    expect(listbox).not.toHaveClass("bx--list-box--warning");
    expect(screen.getByText("Invalid")).toBeInTheDocument();
    expect(screen.queryByText("Warning")).not.toBeInTheDocument();
  });

  it("should handle keydown events", async () => {
    const keydownHandler = vi.fn();
    const { container } = render(ListBox, {
      props: { onkeydown: keydownHandler },
    });

    await user.click(getRoot(container));
    await user.keyboard("{Escape}");

    expect(keydownHandler).toHaveBeenCalled();
  });

  it("should stop propagation of Escape key when open", async () => {
    const { container } = render(ListBox, { props: { open: true } });
    const escapeHandler = vi.fn();

    container.addEventListener("keydown", escapeHandler);

    await user.click(getRoot(container));
    await user.keyboard("{Escape}");

    expect(escapeHandler).not.toHaveBeenCalled();
  });

  it("should let Escape key propagate when closed", async () => {
    const { container } = render(ListBox);
    const escapeHandler = vi.fn();

    container.addEventListener("keydown", escapeHandler);

    await user.click(getRoot(container));
    await user.keyboard("{Escape}");

    expect(escapeHandler).toHaveBeenCalled();
  });

  it("should render slot content", () => {
    render(ListBox, {
      props: {
        slotContent: "Custom content",
      },
    });

    expect(screen.getByText("Custom content")).toBeInTheDocument();
  });

  it("should handle click events", async () => {
    const clickHandler = vi.fn();
    const { container } = render(ListBox, {
      props: { onclick: clickHandler },
    });

    await user.click(getRoot(container));

    expect(clickHandler).toHaveBeenCalled();
  });

  it("should apply custom attributes", () => {
    const { container } = render(ListBox, {
      props: {
        "data-testid": "custom-listbox",
      },
    });

    expect(getRoot(container)).toHaveAttribute("data-testid", "custom-listbox");
  });
});
