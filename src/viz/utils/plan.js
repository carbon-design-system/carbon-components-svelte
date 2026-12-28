// @ts-check

/** @typedef {import("./plan.d.ts").RunPlanNode} Node */

/**
 * @template {import("./plan.d.ts").RunPlanStep} Step
 * @param {import("./plan.d.ts").RunPlanNode<Step>} node
 * @returns {Step[]}
 */
export function planSteps(node) {
  return node.type === undefined
    ? [/** @type {Step} */ (node)]
    : node.children.flatMap((child) => planSteps(child));
}

/** @param {Node} node */
export function isStopped(node) {
  if (node.type === undefined) return node.status === "stopped";
  if (node.children.length === 0) return false;
  return node.type === "parallel"
    ? node.children.every(isStopped)
    : node.children.some(isStopped);
}

/** @param {Node} node */
export function isStarted(node) {
  return planSteps(node).some(
    ({ status = "incomplete" }) => status !== "incomplete",
  );
}

/** @param {Node} node */
export function isDone(node) {
  return (
    !isStopped(node) &&
    planSteps(node).every(
      ({ status }) => status === "complete" || status === "stopped",
    )
  );
}

/**
 * @param {Node | undefined} node
 * @param {0 | -1} end
 * @returns {number}
 */
export function planForks(node, end) {
  if (node?.type === "parallel") {
    return 1 + planForks(node.children.at(-1), end);
  }
  return node?.type === "sequence" || node?.type === "loop"
    ? planForks(node.children.at(end), end)
    : 0;
}

/**
 * The branches meet in the middle, so each carries the lines of those
 * farther out.
 * @param {ReadonlyArray<Node>} children
 */
export function planBranches(children) {
  const middle = (children.length - 1) / 2;
  const started = children.map(isStarted);
  const done = children.map(isDone);
  const goesOn = children.map((child) => !isStopped(child));

  /**
   * @param {boolean[]} exists
   * @param {boolean[]} taken
   * @param {(index: number) => boolean} isBehind
   * @returns {import("./plan.d.ts").PlanLine}
   */
  function line(exists, taken, isBehind) {
    const behind = children.flatMap((_, i) =>
      isBehind(i) && exists[i] ? [i] : [],
    );
    if (behind.length === 0) return null;
    return behind.some((i) => taken[i]) ? "taken" : "open";
  }

  const all = children.map(() => true);
  return children.map((_, i) => {
    const up = (/** @type {number} */ other) =>
      i > middle ? other >= i : other < i;
    const down = (/** @type {number} */ other) =>
      i < middle ? other <= i : other > i;
    const own = (/** @type {number} */ other) => other === i;
    return {
      into: line(all, started, own),
      intoUp: line(all, started, up),
      intoDown: line(all, started, down),
      out: line(goesOn, done, own),
      outUp: line(goesOn, done, up),
      outDown: line(goesOn, done, down),
    };
  });
}
