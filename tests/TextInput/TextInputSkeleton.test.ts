import { render, screen } from "@testing-library/svelte";
import CopyInputSkeleton from "carbon-components-svelte/CopyInput/CopyInputSkeleton.svelte";
import PasswordInputSkeleton from "carbon-components-svelte/TextInput/PasswordInputSkeleton.svelte";
import TextInputSkeleton from "carbon-components-svelte/TextInput/TextInputSkeleton.svelte";

describe.each([
  ["TextInputSkeleton", TextInputSkeleton],
  ["PasswordInputSkeleton", PasswordInputSkeleton],
  ["CopyInputSkeleton", CopyInputSkeleton],
])("%s", (_, Skeleton) => {
  it("renders a label and a field", () => {
    render(Skeleton, { props: { "data-testid": "skeleton" } });

    const skeleton = screen.getByTestId("skeleton");
    expect(skeleton).toHaveClass("bx--form-item");
    expect(skeleton.children).toHaveLength(2);
    expect(skeleton.children[0]).toHaveClass("bx--label", "bx--skeleton");
    expect(skeleton.children[1]).toHaveClass("bx--skeleton", "bx--text-input");
  });

  it("hides the label when hideLabel is true", () => {
    render(Skeleton, { props: { "data-testid": "skeleton", hideLabel: true } });

    const skeleton = screen.getByTestId("skeleton");
    expect(skeleton.children).toHaveLength(1);
    expect(skeleton.children[0]).toHaveClass("bx--skeleton", "bx--text-input");
  });

  it("applies no size modifier by default (md)", () => {
    const { container } = render(Skeleton);
    const field = container.querySelector(".bx--skeleton.bx--text-input");
    assert(field);
    expect(field.className).not.toMatch(/bx--text-input--(xs|sm|xl)/);
  });

  it.each(["xs", "sm", "xl"] as const)(
    "applies the %s size modifier",
    (size) => {
      const { container } = render(Skeleton, { props: { size } });
      expect(
        container.querySelector(".bx--skeleton.bx--text-input"),
      ).toHaveClass(`bx--text-input--${size}`);
    },
  );
});
