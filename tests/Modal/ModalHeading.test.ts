import { render, screen } from "@testing-library/svelte";
import ComposedModalTest from "../ComposedModal/ComposedModal.test.svelte";
import ModalTest from "./Modal.test.svelte";
import ModalHeadingSlot from "./ModalHeadingSlot.test.svelte";
import ModalLabelSlot from "./ModalLabelSlot.test.svelte";

describe("modal heading level", () => {
  it("renders the Modal label and heading as h2", () => {
    render(ModalTest, {
      props: {
        open: true,
        modalLabel: "Account settings",
        modalHeading: "Edit profile",
      },
    });

    expect(
      screen.getByRole("heading", { level: 2, name: "Edit profile" }),
    ).toHaveClass("bx--modal-header__heading");
    expect(
      screen.getByRole("heading", { level: 2, name: "Account settings" }),
    ).toHaveClass("bx--modal-header__label");
  });

  it("renders no heading without modalHeading", () => {
    const { container } = render(ModalTest, { props: { open: true } });

    expect(screen.queryByRole("heading")).toBeNull();
    expect(container.querySelector(".bx--modal-content")).not.toHaveAttribute(
      "aria-labelledby",
    );
  });

  it("renders the heading slot without modalHeading", () => {
    render(ModalHeadingSlot);

    expect(
      screen.getByRole("heading", { level: 2, name: "Create database" }),
    ).toHaveClass("bx--modal-header__heading");
  });

  it("renders the label slot without modalLabel", () => {
    render(ModalLabelSlot);

    expect(
      screen.getByRole("heading", { level: 2, name: "Cloudant" }),
    ).toHaveClass("bx--modal-header__label");
  });

  it("renders the labelChildren slot as the label", () => {
    render(ModalLabelSlot, { props: { slots: "labelChildren" } });

    expect(
      screen.getByRole("heading", { level: 2, name: "New label" }),
    ).toHaveClass("bx--modal-header__label");
  });

  it("prefers the labelChildren slot over the label slot", () => {
    render(ModalLabelSlot, { props: { slots: "both" } });

    expect(
      screen.getByRole("heading", { level: 2, name: "New label" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Cloudant")).toBeNull();
  });

  it("renders the ModalHeader label and title as h2", () => {
    render(ComposedModalTest, {
      props: {
        open: true,
        headerLabel: "Account settings",
        headerTitle: "Edit profile",
      },
    });

    expect(
      screen.getByRole("heading", { level: 2, name: "Edit profile" }),
    ).toHaveClass("bx--modal-header__heading", "bx--type-beta");
    expect(
      screen.getByRole("heading", { level: 2, name: "Account settings" }),
    ).toHaveClass("bx--modal-header__label");
  });
});
