export type RunPlanStatus =
  "incomplete" | "active" | "waiting" | "complete" | "invalid" | "stopped";

export type RunPlanStep = {
  type?: undefined;
  id: string | number;
  label: string;
  /** A second line, such as a result or how long it took. */
  secondaryLabel?: string;
  /** @default "incomplete" */
  status?: RunPlanStatus;
};

/** Steps after each other, or at the same time. */
export type RunPlanFlow<Step extends RunPlanStep = RunPlanStep> = {
  type: "sequence" | "parallel";
  children: ReadonlyArray<RunPlanNode<Step>>;
};

/** Steps that can go back to the first of them for another round. */
export type RunPlanLoop<Step extends RunPlanStep = RunPlanStep> = {
  type: "loop";
  /** The most rounds it can take. */
  max?: number;
  /** The rounds that went back. @default 0 */
  value?: number;
  children: ReadonlyArray<RunPlanNode<Step>>;
};

/** A named field around steps that belong together. */
export type RunPlanGroup<Step extends RunPlanStep = RunPlanStep> = {
  type: "group";
  label: string;
  secondaryLabel?: string;
  children: ReadonlyArray<RunPlanNode<Step>>;
};

export type RunPlanNode<Step extends RunPlanStep = RunPlanStep> =
  Step | RunPlanFlow<Step> | RunPlanLoop<Step> | RunPlanGroup<Step>;

/** Whether the run took a line, or `null` for none. */
export type PlanLine = "taken" | "open" | null;

/** The lines beside one branch, up and down to where the branches meet. */
export type PlanBranch = {
  into: PlanLine;
  intoUp: PlanLine;
  intoDown: PlanLine;
  /** Without it the branch ends here. */
  out: PlanLine;
  outUp: PlanLine;
  outDown: PlanLine;
};

/** Every step, in the order of the plan. */
export function planSteps<Step extends RunPlanStep>(
  node: RunPlanNode<Step>,
): Step[];

/** Whether the way to a node was taken. */
export function isStarted(node: RunPlanNode): boolean;

/** Whether the way on from a node was taken. */
export function isDone(node: RunPlanNode): boolean;

/** Whether the run stopped in a node, so nothing goes on from it. */
export function isStopped(node: RunPlanNode): boolean;

/** How many times the lines part before the last step at an end of a node. */
export function planForks(node: RunPlanNode | undefined, end: 0 | -1): number;

/** The lines of steps at the same time, one entry for each. */
export function planBranches(
  children: ReadonlyArray<RunPlanNode>,
): PlanBranch[];

/** What every part of the plan needs. */
export type PlanView<Step extends RunPlanStep = RunPlanStep> = {
  selectable: boolean;
  selected: Step["id"] | undefined;
  highlighted: ReadonlySet<Step["id"]>;
  tabStop: Step["id"] | undefined;
  words: PlanWords;
  onSelect: (step: Step, event: Event) => void;
  onFocus: (step: Step) => void;
};

export type PlanWords = Record<RunPlanStatus | "parallel", string> & {
  round: (value: number, max: number) => string;
};
