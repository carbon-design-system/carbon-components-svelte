// @vitest-environment node
import {
  isDone,
  isStarted,
  isStopped,
  planBranches,
  planSteps,
} from "carbon-components-svelte/viz/utils/plan.js";
import type {
  RunPlanNode,
  RunPlanStatus,
} from "carbon-components-svelte/viz/utils/plan.js";

const step = (id: string, status?: RunPlanStatus) => ({
  id,
  label: id,
  status,
});
const flow = (
  type: "sequence" | "parallel" | "loop",
  ...children: RunPlanNode[]
): RunPlanNode => ({ type, children });

describe("plan", () => {
  it("lists the steps in the order of the tree", () => {
    const plan = flow(
      "sequence",
      step("a"),
      flow("parallel", step("b"), flow("loop", step("c"), step("d"))),
      step("e"),
    );
    expect(
      planSteps(plan)
        .map(({ id }) => id)
        .join(""),
    ).toBe("abcde");
  });

  it("goes on when every branch that wasn't stopped is complete", () => {
    const done = step("a", "complete");
    const stopped = step("b", "stopped");
    expect(isDone(flow("parallel", done, stopped))).toBe(true);
    expect(isDone(flow("parallel", done, step("c", "active")))).toBe(false);
    expect(isDone(flow("parallel", stopped, stopped))).toBe(false);
    expect(isDone(flow("sequence", done, stopped))).toBe(false);
    expect(isStopped(flow("sequence", done, stopped))).toBe(true);
    expect(isStopped(flow("parallel", done, stopped))).toBe(false);
    expect(isStarted(flow("sequence", step("d"), step("e")))).toBe(false);
  });

  it("carries the lines of the outer branches past the inner ones", () => {
    const [first, second, third] = planBranches([
      step("a", "complete"),
      step("b"),
      step("c", "active"),
    ]);
    expect([first.intoUp, first.into, first.intoDown]).toEqual([
      null,
      "taken",
      "taken",
    ]);
    expect([second.intoUp, second.into, second.intoDown]).toEqual([
      "taken",
      "open",
      "taken",
    ]);
    expect([third.outUp, third.out, third.outDown]).toEqual([
      "open",
      "open",
      null,
    ]);
  });

  it("draws no line past the last branch that goes on", () => {
    const [first, second, third] = planBranches([
      step("a", "complete"),
      step("b", "complete"),
      step("c", "stopped"),
    ]);
    expect(first.outDown).toBe("taken");
    expect(second.outDown).toBeNull();
    expect([third.outUp, third.out]).toEqual([null, null]);
    expect(third.into).toBe("taken");
  });
});
