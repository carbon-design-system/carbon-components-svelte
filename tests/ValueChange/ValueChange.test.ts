import { render, screen } from "@testing-library/svelte";
import ValueChange from "carbon-components-svelte/ValueChange/ValueChange.svelte";

describe("ValueChange", () => {
  it("reads as a sentence, without the arrow", () => {
    render(ValueChange, {
      props: { from: 3, to: 5, "data-testid": "change" },
    });

    const change = screen.getByTestId("change");
    expect(change).toHaveTextContent(/^From 3 to 5$/);
    expect(change.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("takes translated words", () => {
    render(ValueChange, {
      props: {
        from: "8 GiB",
        to: "12 GiB",
        fromText: "Von",
        toText: "auf",
        "data-testid": "change",
      },
    });

    expect(screen.getByTestId("change")).toHaveTextContent(
      /^Von 8 GiB auf 12 GiB$/,
    );
  });
});
