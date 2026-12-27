import { render, screen } from "@testing-library/svelte";
import ProgressBar from "carbon-components-svelte/ProgressBar/ProgressBar.svelte";
import ProgressBarSlot from "./ProgressBar.slot.test.svelte";
import ProgressBarValueChildren from "./ProgressBar.test.svelte";

function getLiveRegion(container: HTMLElement) {
  const region = container.querySelector('[aria-live="polite"]');
  if (region === null) throw new Error("live region not found");
  return region;
}

function getDescriptions(container: HTMLElement, progressBar: HTMLElement) {
  return (progressBar.getAttribute("aria-describedby") ?? "")
    .split(" ")
    .filter(Boolean)
    .map((id) => {
      const description = container.querySelector(`#${id}`);
      if (description === null) throw new Error(`description ${id} not found`);
      return description;
    });
}

describe("ProgressBar", () => {
  it("should render indeterminate if status is active", () => {
    const { container } = render(ProgressBar, { props: { status: "active" } });

    expect(container.firstElementChild).toHaveClass(
      "bx--progress-bar--indeterminate",
    );
    const progressBar = screen.getByRole("progressbar");
    expect(progressBar).not.toHaveAttribute("aria-valuenow");
    expect(progressBar).not.toHaveAttribute("aria-valuemin");
    expect(progressBar).not.toHaveAttribute("aria-valuemax");
  });

  it.each([
    [{ size: "sm" }, "bx--progress-bar--small"],
    [{ size: "md" }, "bx--progress-bar--big"],
    [{ size: "small" }, "bx--progress-bar--small"],
    [{ size: "big" }, "bx--progress-bar--big"],
    [{ kind: "inline" }, "bx--progress-bar--inline"],
    [{ kind: "indented" }, "bx--progress-bar--indented"],
  ] as const)("renders %j with the %s class", (props, className) => {
    const { container } = render(ProgressBar, {
      props: { value: 60, ...props },
    });

    expect(container.firstElementChild).toHaveClass(className);
  });

  it.each([
    ["the value", { value: 40, max: 100 }, "40", "100"],
    ["the value on error", { status: "error", value: 40 }, "40", "100"],
    [
      "the maximum when finished",
      { status: "finished", value: 40 },
      "100",
      "100",
    ],
    [
      "the maximum when finished with no value",
      { status: "finished" },
      "100",
      "100",
    ],
    [
      "0 on error with a maximum of 0",
      { status: "error", value: 5, max: 0 },
      "0",
      "0",
    ],
    ["no more than the maximum", { value: 150, max: 100 }, "100", "100"],
    ["no less than 0", { value: -10 }, "0", "100"],
  ] as const)("reports %s", (_, props, now, max) => {
    render(ProgressBar, { props });

    const progressBar = screen.getByRole("progressbar");
    expect(progressBar).toHaveAttribute("aria-valuenow", now);
    expect(progressBar).toHaveAttribute("aria-valuemin", "0");
    expect(progressBar).toHaveAttribute("aria-valuemax", max);
  });

  it("collapses the label row when the label is hidden and nothing else shows", () => {
    const { container } = render(ProgressBar, {
      props: {
        kind: "inline",
        labelText: "Hidden label",
        hideLabel: true,
        value: 50,
      },
    });

    expect(container.querySelector(".bx--progress-bar__label")).toHaveClass(
      "bx--visually-hidden",
    );
    expect(
      screen.getByRole("progressbar", { name: "Hidden label" }),
    ).toBeInTheDocument();
  });

  it("keeps the label row visible for the status icon when the label is hidden", () => {
    const { container } = render(ProgressBar, {
      props: { labelText: "Hidden label", hideLabel: true, status: "finished" },
    });

    expect(container.querySelector(".bx--progress-bar__label")).not.toHaveClass(
      "bx--visually-hidden",
    );
    expect(screen.getByText("Hidden label")).toHaveClass("bx--visually-hidden");
  });

  it.each([
    ["0 when max is 0", { status: "active", value: 5, max: 0 }, "scaleX(0)"],
    ["the value's share", { value: 40, max: 100 }, "scaleX(0.4)"],
    ["0 when indeterminate", { status: "active" }, "scaleX(0)"],
  ] as const)("scales the bar to %s", (_, props, transform) => {
    const { container } = render(ProgressBar, { props });

    expect(container.querySelector(".bx--progress-bar__bar")).toHaveStyle({
      transform,
    });
  });

  it("associates the label with the progressbar via aria-labelledby", () => {
    render(ProgressBar, { props: { value: 40, labelText: "Progress 40%" } });

    const label = screen.getByText("Progress 40%");
    expect(screen.getByRole("progressbar")).toHaveAttribute(
      "aria-labelledby",
      label.id,
    );
    expect(label).toHaveClass("bx--progress-bar__label-text");
    expect(label.parentElement).toHaveClass("bx--progress-bar__label");
  });

  it("supports custom label slot", () => {
    render(ProgressBarSlot);

    const customLabel = screen.getByText("Custom label content");
    expect(customLabel.parentElement).toHaveClass(
      "bx--progress-bar__label-text",
      "bx--progress-bar__label-text--slotted",
    );
  });

  it("uses valueText for aria-valuetext and shows it in the label row", () => {
    const { container } = render(ProgressBar, {
      props: { labelText: "Upload", value: 40, valueText: "40 MB of 100 MB" },
    });

    const progressBar = screen.getByRole("progressbar", { name: "Upload" });
    expect(progressBar).toHaveAttribute("aria-valuetext", "40 MB of 100 MB");
    expect(progressBar).toHaveAttribute("aria-valuenow", "40");
    expect(container).toHaveTextContent("40 MB of 100 MB");
  });

  it.each([
    ["unset", undefined],
    ["whitespace", "   "],
  ])(
    "omits aria-valuetext and the value-text node when valueText is %s",
    (_, valueText) => {
      const { container } = render(ProgressBar, {
        props: { labelText: "Upload", value: 40, valueText },
      });

      expect(screen.getByRole("progressbar")).not.toHaveAttribute(
        "aria-valuetext",
      );
      expect(
        container.querySelector(".bx--progress-bar__value-text"),
      ).toBeNull();
    },
  );

  it("keeps value text visible when the label is visually hidden", () => {
    const { container } = render(ProgressBar, {
      props: {
        labelText: "Upload",
        hideLabel: true,
        value: 40,
        valueText: "40 MB of 100 MB",
      },
    });

    expect(screen.getByText("Upload")).toHaveClass("bx--visually-hidden");
    expect(container.querySelector(".bx--progress-bar__label")).not.toHaveClass(
      "bx--visually-hidden",
    );
    expect(screen.getByText("40 MB of 100 MB")).not.toHaveClass(
      "bx--visually-hidden",
    );
    expect(screen.getByRole("progressbar", { name: "Upload" })).toHaveAttribute(
      "aria-valuetext",
      "40 MB of 100 MB",
    );
  });

  it("renders valueChildren while using valueText as its accessible equivalent", () => {
    render(ProgressBarValueChildren);

    expect(screen.getByText("40 MB / 100 MB")).toBeInTheDocument();
    expect(
      screen.getByRole("progressbar", { name: "Rich upload value" }),
    ).toHaveAttribute("aria-valuetext", "40 MB of 100 MB");
  });

  it("clears valueText after mount without throwing", async () => {
    const { rerender } = render(ProgressBar, {
      props: { valueText: "40 MB of 100 MB" },
    });

    const progressBar = screen.getByRole("progressbar");
    expect(progressBar).toHaveAttribute("aria-valuetext", "40 MB of 100 MB");

    await rerender({ valueText: undefined });
    expect(progressBar).not.toHaveAttribute("aria-valuetext");
  });

  it("switches between determinate and indeterminate when value changes after mount", async () => {
    const { container, rerender } = render(ProgressBar, {
      props: { status: "active", value: 40 },
    });

    const root = container.querySelector(".bx--progress-bar");
    const progressBar = screen.getByRole("progressbar");
    expect(root).not.toHaveClass("bx--progress-bar--indeterminate");
    expect(progressBar).toHaveAttribute("aria-valuenow", "40");

    await rerender({ status: "active", value: undefined });
    expect(root).toHaveClass("bx--progress-bar--indeterminate");
    expect(progressBar).not.toHaveAttribute("aria-valuenow");

    await rerender({ status: "active", value: 40 });
    expect(root).not.toHaveClass("bx--progress-bar--indeterminate");
    expect(progressBar).toHaveAttribute("aria-valuenow", "40");
  });

  it("sets aria-busy only while the status is active", async () => {
    const { rerender } = render(ProgressBar, {
      props: { status: "active", value: 40 },
    });

    const progressBar = screen.getByRole("progressbar");
    expect(progressBar).toHaveAttribute("aria-busy", "true");

    await rerender({ status: "error", value: 40 });
    expect(progressBar).toHaveAttribute("aria-busy", "false");

    await rerender({ status: "finished", value: 40 });
    expect(progressBar).toHaveAttribute("aria-busy", "false");
  });

  it.each(["error", "finished"] as const)(
    "leaves the bar without an inline transform when %s",
    (status) => {
      const { container } = render(ProgressBar, {
        props: { status, value: 40 },
      });

      const bar = container.querySelector<HTMLElement>(
        ".bx--progress-bar__bar",
      );
      assert(bar);
      expect(bar.style.transform).toBe("");
    },
  );

  it("announces a status change but not value ticks or the first render", async () => {
    const { container, rerender } = render(ProgressBar, {
      props: { status: "active", value: 40 },
    });

    const liveRegion = getLiveRegion(container);
    expect(liveRegion).toHaveTextContent("");
    expect(liveRegion).toHaveAttribute("aria-atomic", "true");
    expect(liveRegion).toHaveClass("bx--visually-hidden");

    await rerender({ status: "error", value: 40 });
    expect(liveRegion).toHaveTextContent("Error");

    await rerender({ status: "active", value: 40 });
    expect(liveRegion).toHaveTextContent("");

    await rerender({ status: "finished", value: 40 });
    expect(liveRegion).toHaveTextContent("Complete");

    await rerender({ status: "active", value: 40 });
    await rerender({ status: "active", value: 50 });
    expect(liveRegion).toHaveTextContent("");
  });

  it("describes but does not announce a status the bar already mounted with", () => {
    const { container } = render(ProgressBar, {
      props: { status: "error", value: 40 },
    });

    expect(getLiveRegion(container)).toHaveTextContent("");
    const progressBar = screen.getByRole("progressbar");
    const descriptions = getDescriptions(container, progressBar);
    expect(descriptions).toHaveLength(1);
    expect(descriptions[0]).toHaveTextContent("Error");
    expect(descriptions[0]).toHaveClass("bx--visually-hidden");
  });

  it("supports localized status text alongside helper text", async () => {
    const { container, rerender } = render(ProgressBar, {
      props: {
        status: "active",
        value: 40,
        helperText: "Uploading",
        errorText: "Échec",
        finishedText: "Terminé",
      },
    });

    await rerender({
      status: "error",
      value: 40,
      helperText: "Uploading",
      errorText: "Échec",
      finishedText: "Terminé",
    });

    const progressBar = screen.getByRole("progressbar");
    const descriptions = getDescriptions(container, progressBar);
    expect(descriptions).toHaveLength(2);
    expect(descriptions.map((description) => description.textContent)).toEqual([
      "Uploading",
      "Échec",
    ]);
    expect(getLiveRegion(container)).toHaveTextContent("Échec");
  });
});
