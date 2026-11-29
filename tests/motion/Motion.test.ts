import { render, screen } from "@testing-library/svelte";
import { advance, FRAME, useTransitionClock } from "../utils/transition-clock";
import MotionTest from "./Motion.test.svelte";

const DURATION = 40;
const target = () => screen.queryByTestId("target");

type Props = Partial<{
  outer: unknown;
  inner: unknown;
  transition: unknown;
  nested: boolean;
}>;

/** Hide the spinner, and report whether it stayed for an exit. */
async function exitAnimates(props: Props) {
  const { rerender } = render(MotionTest, props as never);
  await advance(DURATION * 3);
  await rerender({ show: false });
  const animates = target() !== null;
  await advance(DURATION + FRAME * 2);
  expect(target()).not.toBeInTheDocument();
  return animates;
}

useTransitionClock();

describe("Motion", () => {
  it("turns on the role's preset", async () => {
    expect(
      await exitAnimates({ outer: { loading: { duration: DURATION } } }),
    ).toBe(true);
  });

  it("lets the component's own prop win", async () => {
    expect(
      await exitAnimates({
        outer: { transition: { duration: DURATION } },
        transition: false,
      }),
    ).toBe(false);
    expect(
      await exitAnimates({
        outer: { transition: false },
        transition: { duration: DURATION },
      }),
    ).toBe(true);
  });

  it("falls back to the enclosing Motion for an unset role", async () => {
    expect(
      await exitAnimates({
        nested: true,
        outer: { loading: { duration: DURATION } },
        inner: { menu: false },
      }),
    ).toBe(true);
  });

  it("lets the inner Motion override a role", async () => {
    expect(
      await exitAnimates({
        nested: true,
        outer: { transition: { duration: DURATION } },
        inner: { loading: false },
      }),
    ).toBe(false);
  });

  it("follows a change to the setting", async () => {
    const { rerender } = render(MotionTest, {
      outer: { transition: false },
    } as never);
    await rerender({ outer: { transition: { duration: DURATION } } });
    await advance(DURATION * 3);
    await rerender({ show: false });
    expect(target()).toBeInTheDocument();
    await advance(DURATION + FRAME * 2);
    expect(target()).not.toBeInTheDocument();
  });

  it("renders no element of its own", () => {
    const { container } = render(MotionTest, {
      outer: { transition: true },
    } as never);
    expect(container.firstElementChild).toBe(target());
  });
});
