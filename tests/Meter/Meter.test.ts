import { render, screen, within } from "@testing-library/svelte";
import Meter from "carbon-components-svelte/Meter/Meter.svelte";
import type { ComponentProps } from "svelte";
import MeterValueChildren from "./MeterValueChildren.test.svelte";

const VALUE_TEXT = "812 GB of 1 TB";

/** Renders a Storage meter at 812 of 1,000 unless `props` says otherwise. */
function renderMeter(props: Partial<ComponentProps<Meter>> = {}) {
  const { container, rerender } = render(Meter, {
    props: {
      labelText: "Storage",
      value: 812,
      max: 1000,
      locale: "en-US",
      ...props,
    },
  });
  const root = container.querySelector<HTMLElement>(".bx--meter");
  assert(root);
  return { root, meter: within(root).getByRole("meter"), rerender };
}

/** Returns the trimmed text of the meter's live region. */
function getAnnouncement(root: HTMLElement) {
  return root.querySelector("[aria-live]")?.textContent?.trim();
}

describe("Meter", () => {
  it("renders ARIA min/max/now", () => {
    const { meter } = renderMeter();

    expect(meter).toHaveAccessibleName("Storage");
    expect(meter).toHaveAttribute("aria-valuemin", "0");
    expect(meter).toHaveAttribute("aria-valuemax", "1000");
    expect(meter).toHaveAttribute("aria-valuenow", "812");
  });

  it("uses valueText for aria-valuetext and visible text", () => {
    const { root, meter } = renderMeter({ valueText: VALUE_TEXT });

    expect(meter).toHaveAttribute("aria-valuetext", VALUE_TEXT);
    expect(root).toHaveTextContent(VALUE_TEXT);
  });

  it("prefers an explicit status over the thresholds", () => {
    const { root } = renderMeter({
      value: 960,
      thresholds: { warning: 800, error: 950 },
      status: "success",
    });

    expect(root).toHaveClass("bx--meter--success");
    expect(root).not.toHaveClass("bx--meter--error");
  });

  it("caps aria-valuenow and marks over-capacity when value exceeds max", () => {
    const { root, meter } = renderMeter({ value: 1200 });

    expect(meter).toHaveAttribute("aria-valuenow", "1000");
    expect(root).toHaveClass("bx--meter--over");
    expect(root).toHaveClass("bx--meter--error");
  });

  it.each([-5, Number.NaN])(
    "renders an empty bar with aria-valuenow 0 for %s",
    (value) => {
      const { root, meter } = renderMeter({ value, max: 100 });

      expect(meter).toHaveAttribute("aria-valuenow", "0");
      expect(meter).toHaveAttribute("aria-valuemin", "0");
      expect(root.querySelector(".bx--meter__bar")).toHaveStyle({
        transform: "scaleX(0)",
      });
    },
  );

  it("clamps an infinite value to a full bar like any large value", () => {
    const { root, meter } = renderMeter({
      value: Number.POSITIVE_INFINITY,
      max: 100,
    });

    expect(meter).toHaveAttribute("aria-valuenow", "100");
    expect(root.querySelector(".bx--meter__bar")).toHaveStyle({
      transform: "scaleX(1)",
    });
  });

  it("announces the real value and status when over capacity and valueText is unset", () => {
    const { meter } = renderMeter({ value: 1200 });

    expect(meter).toHaveAttribute("aria-valuetext", "1,200 of 1,000, Error");
  });

  it("keeps valueText for aria-valuetext even when the value is over capacity", () => {
    const { meter } = renderMeter({ value: 1200, valueText: VALUE_TEXT });

    expect(meter).toHaveAttribute("aria-valuetext", VALUE_TEXT);
  });

  it("omits aria-valuetext when the value is in range with no thresholds and no valueText", () => {
    const { meter } = renderMeter();

    expect(meter).not.toHaveAttribute("aria-valuetext");
  });

  it("describes the status when valueText is set", () => {
    const { meter } = renderMeter({
      value: 960,
      valueText: "960 GB of 1 TB",
      thresholds: { warning: 800, error: 950 },
    });

    expect(meter).toHaveAttribute("aria-valuetext", "960 GB of 1 TB");
    expect(meter).toHaveAccessibleDescription("Error");
  });

  it("does not describe the status twice when valueText is unset", () => {
    const { meter } = renderMeter({ thresholds: { warning: 800, error: 950 } });

    expect(meter).toHaveAccessibleDescription("");
  });

  it("uses a custom errorText in aria-valuetext", () => {
    const { meter } = renderMeter({
      value: 960,
      thresholds: { warning: 800, error: 950 },
      errorText: "Critical",
    });

    expect(meter).toHaveAttribute("aria-valuetext", "960 of 1,000, Critical");
  });

  it("uses a custom valueRangeText in aria-valuetext", () => {
    const { meter } = renderMeter({
      value: 1200,
      valueRangeText: (value, max) => `${value}/${max}`,
    });

    expect(meter).toHaveAttribute("aria-valuetext", "1200/1000, Error");
  });

  it("visually hides the whole label row when hideLabel is set", () => {
    const { root, meter } = renderMeter({ hideLabel: true });

    expect(root.querySelector(".bx--meter__label")).toHaveClass(
      "bx--visually-hidden",
    );
    expect(meter).toHaveAccessibleName("Storage");
  });

  it("keeps the label row for value text when hideLabel is set", () => {
    const { root } = renderMeter({ hideLabel: true, valueText: VALUE_TEXT });

    expect(root.querySelector(".bx--meter__label")).not.toHaveClass(
      "bx--visually-hidden",
    );
    expect(root.querySelector(".bx--meter__label-text")).toHaveClass(
      "bx--visually-hidden",
    );
    expect(screen.getByText(VALUE_TEXT)).toBeVisible();
  });

  it("hides the label row when hideLabel is set and valueText is whitespace", () => {
    const { root } = renderMeter({ hideLabel: true, valueText: "   " });

    expect(root.querySelector(".bx--meter__label")).toHaveClass(
      "bx--visually-hidden",
    );
    expect(root.querySelector(".bx--meter__value-text")).toBeNull();
  });

  it("renders a threshold marker per defined key when showThresholds is set", () => {
    const { root } = renderMeter({
      thresholds: { warning: 800, error: 950 },
      showThresholds: true,
    });

    const thresholds = root.querySelectorAll(".bx--meter__threshold");
    expect(thresholds).toHaveLength(2);
    expect(thresholds[0]).toHaveStyle({ left: "80%" });
    expect(thresholds[1]).toHaveStyle({ left: "95%" });
  });

  it("does not throw and renders a zero-width bar when max is 0", () => {
    const { root } = renderMeter({ value: 0, max: 0 });

    expect(root.querySelector(".bx--meter__bar")).toHaveStyle({
      transform: "scaleX(0)",
    });
  });

  it("announces a status transition to warning and error, and stays quiet for default and value ticks", async () => {
    const { root, rerender } = renderMeter({ value: 10, max: 100 });

    expect(getAnnouncement(root)).toBe("");

    await rerender({ status: "warning" });
    expect(getAnnouncement(root)).toBe("Warning");

    await rerender({ status: "error" });
    expect(getAnnouncement(root)).toBe("Error");

    await rerender({ status: "default" });
    expect(getAnnouncement(root)).toBe("");

    await rerender({ value: 20 });
    expect(getAnnouncement(root)).toBe("");
  });

  it("derives the status from value crossing thresholds, inclusive at each threshold", async () => {
    const { root, meter, rerender } = renderMeter({
      value: 10,
      max: 100,
      thresholds: { warning: 50, error: 90 },
    });

    expect(root).not.toHaveClass("bx--meter--warning");
    expect(root).not.toHaveClass("bx--meter--error");
    expect(getAnnouncement(root)).toBe("");

    await rerender({ value: 50 });
    expect(root).toHaveClass("bx--meter--warning");
    expect(meter).toHaveAttribute("aria-valuetext", "50 of 100, Warning");
    expect(getAnnouncement(root)).toBe("Warning");

    await rerender({ value: 90 });
    expect(root).toHaveClass("bx--meter--error");
    expect(meter).toHaveAttribute("aria-valuetext", "90 of 100, Error");
    expect(getAnnouncement(root)).toBe("Error");
  });

  it("uses a custom warningText in aria-valuetext and the announcement", async () => {
    const { root, meter, rerender } = renderMeter({
      value: 10,
      max: 100,
      thresholds: { warning: 50, error: 90 },
      warningText: "Careful",
    });

    await rerender({ value: 60 });
    expect(meter).toHaveAttribute("aria-valuetext", "60 of 100, Careful");
    expect(getAnnouncement(root)).toBe("Careful");
  });

  it("clamps threshold markers to the track when a threshold is outside 0 to max", () => {
    const { root } = renderMeter({
      value: 50,
      max: 100,
      thresholds: { warning: 150, error: -10 },
      showThresholds: true,
    });

    const markers = root.querySelectorAll(".bx--meter__threshold");
    expect(markers[0]).toHaveStyle({ left: "100%" });
    expect(markers[1]).toHaveStyle({ left: "0%" });
  });

  it("keeps the label row visible for valueChildren when hideLabel is set", () => {
    const { container } = render(MeterValueChildren);

    expect(container.querySelector(".bx--meter__label")).not.toHaveClass(
      "bx--visually-hidden",
    );
    expect(
      container.querySelector(".bx--meter__value-text strong"),
    ).toHaveTextContent("50 of 100");
  });

  it("stays quiet when a meter mounts already in error", () => {
    const { root } = renderMeter({ status: "error" });

    expect(getAnnouncement(root)).toBe("");
  });

  it("announces a custom errorText on transition to error", async () => {
    const { root, rerender } = renderMeter({ errorText: "Critical" });

    expect(getAnnouncement(root)).toBe("");

    await rerender({ status: "error" });
    expect(getAnnouncement(root)).toBe("Critical");
  });

  it("describes both thresholds in a hidden sentence", () => {
    const { meter } = renderMeter({
      thresholds: { warning: 700, error: 900 },
      showThresholds: true,
    });

    expect(meter).toHaveAttribute(
      "aria-describedby",
      screen.getByText("Warning at 700, error at 900").id,
    );
  });

  it("omits the threshold description and markers when showThresholds is set but thresholds is unset", async () => {
    const { root, meter, rerender } = renderMeter({ showThresholds: true });

    expect(meter).not.toHaveAttribute("aria-describedby");
    expect(root.querySelectorAll(".bx--meter__threshold")).toHaveLength(0);
    expect(screen.queryByText(/warning at/i)).not.toBeInTheDocument();

    await rerender({ thresholds: { warning: 700 } });
    expect(root.querySelectorAll(".bx--meter__threshold")).toHaveLength(1);
    expect(meter).toHaveAttribute(
      "aria-describedby",
      screen.getByText("Warning at 700").id,
    );
  });

  it("lists the helper text before the threshold sentence in aria-describedby", () => {
    const { meter } = renderMeter({
      helperText: "Approaching limit",
      thresholds: { warning: 700, error: 900 },
      showThresholds: true,
    });

    const helperText = screen.getByText("Approaching limit");
    const thresholdsText = screen.getByText("Warning at 700, error at 900");
    expect(meter).toHaveAttribute(
      "aria-describedby",
      `${helperText.id} ${thresholdsText.id}`,
    );
  });

  it("uses a custom thresholdsText function", () => {
    const { meter } = renderMeter({
      thresholds: { warning: 700, error: 900 },
      showThresholds: true,
      thresholdsText: ({ warning, error }) => `Custom: ${warning}/${error}`,
    });

    expect(meter).toHaveAttribute(
      "aria-describedby",
      screen.getByText("Custom: 700/900").id,
    );
  });

  it.each([
    ["showThresholds is unset", {}],
    [
      "thresholdsText is empty",
      { showThresholds: true, thresholdsText: () => "" },
    ],
  ])("omits the threshold description when %s", (_, props) => {
    const { meter } = renderMeter({
      thresholds: { warning: 700, error: 900 },
      ...props,
    });

    expect(meter).not.toHaveAttribute("aria-describedby");
    expect(screen.queryByText(/warning at/i)).not.toBeInTheDocument();
  });
});
