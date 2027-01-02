// Sample data for the examples of "Approval".

export interface Terms {
  fee: number;
  payment: string;
  liability: string;
}

export interface ApprovalStep {
  id: string;
  label: string;
  /** Every one of them has to agree. */
  people: string[];
  /** What the step is for, in a sentence. */
  checks: string;
  /** What they check. Their approval ends when one of these changes. */
  terms: (keyof Terms)[];
}

export interface ApprovalEvent {
  id: number;
  time: number;
  stepId: string;
  person: string;
  kind: "sent" | "approved" | "returned" | "signed";
  /** The terms this person saw. */
  terms: Terms;
  reason?: string;
}

const DAY = 86_400_000;
const daysAgo = (days: number) => Date.now() - days * DAY;

export const steps: ApprovalStep[] = [
  {
    id: "draft",
    label: "Draft",
    people: ["Priya Raman"],
    checks: "Writes the contract.",
    terms: [],
  },
  {
    id: "legal",
    label: "Legal",
    people: ["Lena Vogt"],
    checks: "Checks the liability.",
    terms: ["liability"],
  },
  {
    id: "finance",
    label: "Finance",
    people: ["Jonas Weber"],
    checks: "Checks the fee and when it is paid.",
    terms: ["fee", "payment"],
  },
  {
    id: "signature",
    label: "Signature",
    people: ["Isabel Moreau", "Tomás Ruiz"],
    checks: "Both have to sign.",
    terms: ["fee", "payment", "liability"],
  },
];

export const terms: Terms = {
  fee: 240_000,
  payment: "30 days",
  liability: "€1 million",
};

export const choices = {
  payment: ["30 days", "45 days", "60 days"],
  liability: ["€1 million", "€2 million", "€5 million"],
};

export const events: ApprovalEvent[] = [
  {
    id: 1,
    time: daysAgo(6),
    stepId: "draft",
    person: "Priya Raman",
    kind: "sent",
    terms,
  },
  {
    id: 2,
    time: daysAgo(3),
    stepId: "legal",
    person: "Lena Vogt",
    kind: "approved",
    terms,
  },
];
