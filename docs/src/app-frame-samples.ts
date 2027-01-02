// Sample data for the examples of "App frame".
import Activity from "carbon-icons-svelte/lib/Activity.svelte";
import Chip from "carbon-icons-svelte/lib/Chip.svelte";
import DataBase from "carbon-icons-svelte/lib/DataBase.svelte";
import Flow from "carbon-icons-svelte/lib/Flow.svelte";
import Kubernetes from "carbon-icons-svelte/lib/Kubernetes.svelte";
import MachineLearning from "carbon-icons-svelte/lib/MachineLearning.svelte";
import Network_3 from "carbon-icons-svelte/lib/Network_3.svelte";
import Receipt from "carbon-icons-svelte/lib/Receipt.svelte";
import Security from "carbon-icons-svelte/lib/Security.svelte";

export interface Page {
  id: string;
  text: string;
  /** What would be there, for the pages that the example leaves out. */
  about: string;
}

const page = (text: string, about: string): Page => ({
  id: text.toLowerCase().replaceAll(" ", "-"),
  text,
  about,
});

export const headerPages = [
  page("Catalog", "Every service you can add to this account."),
  page("Costs", "What each service cost this month, and who used it."),
  page("Support", "Your open cases, and a form for a new one."),
  page("Docs", "How to use each service, with examples."),
];

/** Pages that no menu lists. A button or the profile leads to them. */
export const otherPages = [
  page("Create instance", "The form for a new instance."),
  page("Help", "Shortcuts, guides and a way to reach support."),
  page("Profile", "Your name, your language and your notifications."),
  page("Sign out", "You would be signed out here."),
];

export const groups = [
  {
    text: "Compute",
    icon: Chip,
    pages: [
      page("Instances", ""),
      page("Images", "Disk images to start new instances from."),
      page("Snapshots", "Copies of a disk at one moment."),
      page("Placement groups", "Rules that keep instances on separate hosts."),
      page("Reservations", "Capacity that is held for you at a lower price."),
      page("Dedicated hosts", "Machines that run only your instances."),
      page("Templates", "Saved settings for new instances."),
      page("Scaling groups", "Instances that start and stop with the load."),
      page("Limits", "How many of each this account may have."),
    ],
  },
  {
    text: "Containers",
    icon: Kubernetes,
    pages: [
      page("Clusters", "Clusters with their version and their nodes."),
      page("Worker pools", "Groups of nodes of one size."),
      page("Registry", "Container images, with the tags of each."),
      page("Image scans", "Known weaknesses in your container images."),
    ],
  },
  {
    text: "Network",
    icon: Network_3,
    pages: [
      page("Virtual networks", "Private networks and their address ranges."),
      page("Subnets", "Parts of a network, one for each zone."),
      page("Load balancers", "What spreads requests over your instances."),
      page("Public addresses", "Addresses that the internet can reach."),
      page("Firewall rules", "Who may connect to what."),
      page("Domains", "Names, and the addresses they lead to."),
    ],
  },
  {
    text: "Storage and data",
    icon: DataBase,
    pages: [
      page("Databases", "Databases with their size and their load."),
      page("Backups", "The last backup of each database."),
      page("Object storage", "Buckets for files of any size."),
      page("File shares", "Folders that several instances share."),
      page("Streams", "Events on their way between services."),
    ],
  },
  {
    text: "Security",
    icon: Security,
    pages: [
      page("Users", "Who can sign in to this account."),
      page("Access groups", "What each group of users may do."),
      page("Keys and secrets", "Keys and passwords that services use."),
      page("Certificates", "Certificates, the next to end first."),
      page("Audit log", "Who changed what, and when."),
    ],
  },
  {
    text: "Observability",
    icon: Activity,
    pages: [
      page("Logs", "Lines from every service, newest first."),
      page("Metrics", "Charts of load, memory and traffic."),
      page("Alerts", "Alerts that are open, and the rules behind them."),
      page("Uptime checks", "Addresses that are called every minute."),
    ],
  },
  {
    text: "Integration",
    icon: Flow,
    pages: [
      page("Message queues", "Messages that wait for a service."),
      page("API gateways", "The public side of your services."),
      page("Workflows", "Steps that run one after the other."),
      page("Schedules", "Jobs that run at a set time."),
    ],
  },
  {
    text: "Machine learning",
    icon: MachineLearning,
    pages: [
      page("Models", "Models you can call or train further."),
      page("Training jobs", "Jobs that run now, and how long they take."),
      page("Notebooks", "Shared notebooks of this account."),
    ],
  },
  {
    text: "Billing",
    icon: Receipt,
    pages: [
      page("Invoices", "Invoices of the last three years."),
      page("Budgets", "Limits that send a message before they are reached."),
      page("Payment", "The card or account that pays."),
    ],
  },
];

const units = ["Finance", "Retail", "Logistics", "Research"];
const places = [
  "Europe",
  "Germany",
  "France",
  "Spain",
  "Italy",
  "Poland",
  "Japan",
  "Brazil",
  "Canada",
];
const roles = ["Administrator", "Editor", "Viewer"];

export const accounts = units.flatMap((unit, i) =>
  places.map((place, j) => {
    const id = String(2_041_177 + 7919 * (i * places.length + j));
    return {
      id,
      text: `${unit} ${place}`,
      description: `${id}, ${roles[j % 3]}`,
    };
  }),
);

export interface Instance {
  id: string;
  name: string;
  state: "Running" | "Starting" | "Stopped";
  region: string;
  size: string;
  address: string;
  created: string;
}

const small = "4 vCPU, 16 GiB";
const medium = "8 vCPU, 32 GiB";
const large = "16 vCPU, 64 GiB";

export const regions = ["Dallas", "Frankfurt", "Madrid"];

const instances: Instance[] = (
  [
    ["billing-api-01", "Running", "Frankfurt", medium, "Mar 4, 2026"],
    ["billing-api-02", "Running", "Frankfurt", medium, "Mar 4, 2026"],
    ["worker-fra-01", "Running", "Frankfurt", large, "May 18, 2026"],
    ["worker-fra-02", "Running", "Frankfurt", large, "May 18, 2026"],
    ["worker-fra-03", "Starting", "Frankfurt", large, "Nov 30, 2026"],
    ["accounts-api", "Running", "Frankfurt", medium, "Jan 12, 2026"],
    ["orders-eu-01", "Running", "Madrid", small, "Jun 2, 2026"],
    ["orders-eu-02", "Running", "Madrid", small, "Jun 2, 2026"],
    ["report-builder", "Running", "Dallas", medium, "Aug 21, 2026"],
    ["search-01", "Running", "Madrid", small, "Sep 9, 2026"],
    ["search-02", "Running", "Dallas", small, "Sep 9, 2026"],
    ["mail-relay", "Running", "Frankfurt", small, "Feb 27, 2026"],
    ["legacy-import", "Stopped", "Dallas", large, "Oct 15, 2025"],
    ["batch-night", "Stopped", "Frankfurt", medium, "Apr 7, 2026"],
  ] as const
).map(([name, state, region, size, created], i) => ({
  id: name,
  name,
  state,
  region,
  size,
  address: `10.${20 + (i % 3)}.4.${12 + i * 7}`,
  created,
}));

/** Your request for the instances of an account. */
export function instancesOf(accountId: string): Instance[] {
  const at = accounts.findIndex(({ id }) => id === accountId);
  return at > 0 ? instances.slice(at % 9, (at % 9) + 5) : instances;
}

export type Status = "Open" | "In progress" | "Waiting" | "Solved";
export type Priority = "High" | "Medium" | "Low";

export interface Request {
  id: string;
  title: string;
  kind: string;
  status: Status;
  priority: Priority;
  owner: string;
  from: string;
  date: string;
  text: string;
}

export const me = "Priya Raman";
export const nobody = "Nobody";

const requestRows: [
  string,
  string,
  Status,
  Priority,
  string,
  string,
  string,
  string,
][] = [
  [
    "Laptop does not start after the update",
    "Hardware",
    "Open",
    "High",
    me,
    "Elena Fischer",
    "Today",
    "It stops at a black screen. I have a customer meeting at 14:00, so a spare one would help too.",
  ],
  [
    "VPN disconnects every hour",
    "Network",
    "Open",
    "Medium",
    nobody,
    "Tomasz Nowak",
    "Today",
    "I have to sign in again each time, at home and in the office.",
  ],
  [
    "Access to the finance reports",
    "Access",
    "Waiting",
    "Medium",
    me,
    "David Chen",
    "Today",
    "I need it for the closing on Friday. My manager, Ines Duarte, agrees.",
  ],
  [
    "Printer on floor 3 prints blank pages",
    "Hardware",
    "Open",
    "Low",
    nobody,
    "Marta Silva",
    "Today",
    "The toner is new, and the one on floor 2 works.",
  ],
  [
    "Slow network in building 4",
    "Network",
    "In progress",
    "High",
    "Kenji Mori",
    "Noah Klein",
    "Today",
    "It started this morning, for all three of us in the office.",
  ],
  [
    "New monitor for the Munich office",
    "Hardware",
    "In progress",
    "Low",
    me,
    "Marta Silva",
    "Yesterday",
    "The one at desk 14 flickers. Is there a spare one in the store?",
  ],
  [
    "Invitations arrive twice",
    "Email",
    "Open",
    "Medium",
    me,
    "Aisha Khan",
    "Yesterday",
    "Only those from outside. I sent you two examples.",
  ],
  [
    "Reset the second factor for my new phone",
    "Access",
    "Open",
    "High",
    nobody,
    "Pierre Laurent",
    "Yesterday",
    "The old phone is gone, so I can't confirm the change myself.",
  ],
  [
    "License for the design tool",
    "Software",
    "Waiting",
    "Low",
    "Lena Vogt",
    "Elena Fischer",
    "Yesterday",
    "One for me and one for our new colleague, from January.",
  ],
  [
    "Docking station loses the second screen",
    "Hardware",
    "Waiting",
    "Medium",
    me,
    "Noah Klein",
    "Dec 30",
    "The second screen goes dark when I plug in the headset.",
  ],
  [
    "Spreadsheet macro is blocked",
    "Software",
    "In progress",
    "Medium",
    "Sofia Rossi",
    "David Chen",
    "Dec 30",
    "The message says that my administrator has blocked it. Can you allow it for our team?",
  ],
  [
    "Guest network for 40 visitors on January 14",
    "Network",
    "Waiting",
    "Medium",
    "Kenji Mori",
    "Aisha Khan",
    "Dec 29",
    "From 9:00 to 17:00 in the large hall on the ground floor.",
  ],
  [
    "Add Marek Nowak to the billing group",
    "Access",
    "Open",
    "Medium",
    me,
    "Ines Duarte",
    "Dec 29",
    "He starts on Monday and takes over the invoices from me.",
  ],
  [
    "Meeting room screen has no signal",
    "Hardware",
    "Solved",
    "Medium",
    "Jonas Weber",
    "Pierre Laurent",
    "Dec 29",
    "Room 5.02, with two different laptops.",
  ],
  [
    "Shared mailbox for supplier questions",
    "Email",
    "In progress",
    "Low",
    me,
    "Marta Silva",
    "Dec 28",
    "Four of us should read it and answer from it.",
  ],
  [
    "Port 22 to the build server is closed",
    "Network",
    "Waiting",
    "High",
    "Kenji Mori",
    "Tomasz Nowak",
    "Dec 28",
    "It was open until last week. Our nightly build needs it.",
  ],
  [
    "Headset for a new colleague",
    "Hardware",
    "Solved",
    "Low",
    me,
    "Aisha Khan",
    "Dec 28",
    "She sits in the open office, so one that blocks noise.",
  ],
  [
    "Calendar doesn't open since Monday",
    "Software",
    "Open",
    "Medium",
    "Sofia Rossi",
    "Elena Fischer",
    "Dec 28",
    "Only in the browser. On the phone it works.",
  ],
  [
    "Remove two accounts of people who left",
    "Access",
    "Waiting",
    "High",
    me,
    "Ines Duarte",
    "Dec 23",
    "Both left on December 18. Their manager wants to keep the files.",
  ],
  [
    "Mail to one customer comes back",
    "Email",
    "Solved",
    "High",
    "Lena Vogt",
    "Noah Klein",
    "Dec 23",
    "The answer says that our address is on a list.",
  ],
  [
    "Scanner sends files to the wrong folder",
    "Hardware",
    "In progress",
    "Medium",
    "Jonas Weber",
    "David Chen",
    "Dec 22",
    "They arrive in the folder of the team next door.",
  ],
  [
    "Certificate warning on the intranet",
    "Network",
    "Solved",
    "Medium",
    me,
    "Pierre Laurent",
    "Dec 22",
    "Since this morning, on every page.",
  ],
  [
    "Keyboard types the wrong letters",
    "Hardware",
    "Waiting",
    "Low",
    "Jonas Weber",
    "Tomasz Nowak",
    "Dec 21",
    "Y and Z are swapped, but only after I lock the screen.",
  ],
  [
    "License for the statistics package expires",
    "Software",
    "Waiting",
    "Medium",
    "Sofia Rossi",
    "Marta Silva",
    "Dec 21",
    "On January 31. Six people use it every day.",
  ],
];

export const requests: Request[] = requestRows.map(
  ([title, kind, status, priority, owner, from, date, text], i) => ({
    id: `REQ-${48_213 - i * 3}`,
    title,
    kind,
    status,
    priority,
    owner,
    from,
    date,
    text,
  }),
);
