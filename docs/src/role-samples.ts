// Sample data for the examples of "Roles and permissions".

export interface Permission {
  /** Without dots, which a form reads as a path. */
  id: string;
  name: string;
  note: string;
}

export interface PermissionGroup {
  id: string;
  name: string;
  /** Level 1 gives the first permission, level 2 the first two. */
  levels: string[];
  permissions: Permission[];
}

export interface Role {
  id: string;
  name: string;
  people: number;
  /** The role this one builds on. */
  from?: string;
  /** What the role adds to that. */
  own: string[];
}

export const groups: PermissionGroup[] = [
  {
    id: "payments",
    name: "Payments",
    levels: ["No access", "Can view", "Can plan", "Full access"],
    permissions: [
      {
        id: "payments-view",
        name: "View payments",
        note: "Dates, amounts and accounts.",
      },
      {
        id: "payments-plan",
        name: "Plan payments",
        note: "Create them, and change them until they are released.",
      },
      {
        id: "payments-release",
        name: "Release payments",
        note: "The money leaves the bank account.",
      },
    ],
  },
  {
    id: "invoices",
    name: "Invoices",
    levels: ["No access", "Can view", "Can edit", "Can approve", "Full access"],
    permissions: [
      {
        id: "invoices-view",
        name: "View invoices",
        note: "Amounts, suppliers and files.",
      },
      {
        id: "invoices-edit",
        name: "Enter and correct invoices",
        note: "Until they are approved.",
      },
      {
        id: "invoices-approve",
        name: "Approve invoices",
        note: "Up to 10,000 EUR each.",
      },
      {
        id: "invoices-delete",
        name: "Delete invoices",
        note: "Only those that were never paid.",
      },
    ],
  },
  {
    id: "suppliers",
    name: "Suppliers",
    levels: ["No access", "Can view", "Can edit", "Full access"],
    permissions: [
      {
        id: "suppliers-view",
        name: "View suppliers",
        note: "Addresses, contacts and contracts.",
      },
      {
        id: "suppliers-edit",
        name: "Add and change suppliers",
        note: "Names, addresses and contacts.",
      },
      {
        id: "suppliers-bank",
        name: "Change bank details",
        note: "Where a supplier's money goes.",
      },
    ],
  },
  {
    id: "reports",
    name: "Reports",
    levels: ["No access", "Can view", "Full access"],
    permissions: [
      {
        id: "reports-view",
        name: "View reports",
        note: "Costs, budgets and forecasts.",
      },
      {
        id: "reports-export",
        name: "Export reports",
        note: "As CSV or Excel.",
      },
    ],
  },
  {
    id: "members",
    name: "Members",
    levels: ["No access", "Can view", "Can invite", "Full access"],
    permissions: [
      {
        id: "members-view",
        name: "View members",
        note: "Who has which role.",
      },
      {
        id: "members-invite",
        name: "Invite members",
        note: "And give them a role.",
      },
      {
        id: "members-roles",
        name: "Change roles",
        note: "What each role can do.",
      },
    ],
  },
];

export const savedRoles: Role[] = [
  {
    id: "viewer",
    name: "Viewer",
    people: 64,
    own: ["payments-view", "invoices-view", "suppliers-view", "reports-view"],
  },
  {
    id: "accountant",
    name: "Accountant",
    people: 12,
    from: "viewer",
    own: ["payments-plan", "invoices-edit", "suppliers-edit", "reports-export"],
  },
  {
    id: "approver",
    name: "Approver",
    people: 4,
    from: "viewer",
    own: ["payments-release", "invoices-approve"],
  },
  {
    id: "lead",
    name: "Finance lead",
    people: 2,
    from: "accountant",
    own: [
      "invoices-approve",
      "invoices-delete",
      "members-view",
      "members-invite",
    ],
  },
  {
    id: "admin",
    name: "Admin",
    people: 3,
    from: "lead",
    own: ["payments-release", "suppliers-bank", "members-roles"],
  },
];

/** Permissions that should stay with two people. */
export const conflicts = [
  {
    pair: ["payments-plan", "payments-release"],
    actions: "plan and release payments",
    rowText: "Whoever plans a payment can now release it too.",
    title: "Planning and releasing a payment should stay with two people.",
  },
  {
    pair: ["suppliers-bank", "payments-plan"],
    actions: "change bank details and plan payments",
    rowText: "Whoever changes bank details can now plan a payment to them.",
    title:
      "Changing bank details and planning a payment should stay with two people.",
  },
];

/** The role that gives a permission: this one, or one it builds on. */
export function findSource(
  roles: Role[],
  roleId: string | undefined,
  permissionId: string,
): Role | undefined {
  const role = roles.find(({ id }) => id === roleId);
  if (!role || role.own.includes(permissionId)) return role;
  return findSource(roles, role.from, permissionId);
}
