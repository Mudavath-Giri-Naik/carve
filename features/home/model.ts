export const demoDate = "2026-12-18";
export const categories = [
  "Development",
  "Review",
  "Testing",
  "Meetings",
  "Bugs",
  "Other",
];
export const colors = [
  "#0666ff",
  "#04b981",
  "#f4b400",
  "#ff861d",
  "#f15469",
  "#9962ef",
];
export const people = [
  "Asha",
  "Ravi",
  "Neha",
  "You",
  "Dev",
  "Sai",
  "Priya",
  "Arun",
];
export const projects = [
  {
    name: "Atlas Portal",
    sow: 1000,
    mine: [40, 12, 10, 8, 6, 4],
    team: [320, 96, 80, 64, 60, 20],
    hours: [100, 90, 90, 80, 80, 70, 70, 60],
    goals: 120,
    first: 4,
    sprints: [
      [4, 4, 10, 10, 16, 18, 45, 50, 40, 40, 270, 300, 0, 0],
      [3, 3, 11, 12, 19, 20, 54, 60, 44, 48, 324, 360, 0, 1],
      [3, 4, 9, 12, 18, 24, 42, 60, 36, 48, 252, 360, 1, 3],
    ],
  },
  {
    name: "Nova Commerce",
    sow: 600,
    mine: [24, 8, 6, 4, 4, 2],
    team: [160, 48, 40, 32, 30, 10],
    hours: [60, 50, 46, 48, 36, 30, 30, 20],
    goals: 70,
    first: 1,
    sprints: [
      [2, 2, 6, 6, 10, 12, 30, 32, 24, 24, 120, 128, 0, 1],
      [1, 3, 4, 7, 8, 15, 21, 36, 16, 28, 84, 144, 2, 5],
    ],
  },
  {
    name: "Beacon Analytics",
    sow: 400,
    mine: [10, 4, 2, 2, 1, 1],
    team: [70, 20, 16, 14, 12, 8],
    hours: [24, 22, 21, 20, 16, 15, 12, 10],
    goals: 35,
    first: 2,
    sprints: [
      [1, 1, 3, 3, 6, 6, 18, 18, 12, 12, 72, 72, 0, 0],
      [1, 2, 2, 4, 5, 8, 12, 20, 8, 16, 48, 80, 0, 2],
    ],
  },
];
export const goals = [
  [
    "Authentication flow",
    "Profile settings",
    "Dashboard layout",
    "API integration",
  ],
  ["Checkout experience", "Payment methods", "Cart summary"],
  ["Report delivery", "Dashboard filters"],
];
export const taskData = [
  [
    "AP-121",
    "Login API",
    0,
    "Authentication flow",
    18,
    5,
    "High",
    "In progress",
  ],
  [
    "AP-123",
    "Session timeout",
    0,
    "Authentication flow",
    21,
    3,
    "Medium",
    "In progress",
  ],
  [
    "AP-124",
    "Password reset",
    0,
    "Authentication flow",
    21,
    4,
    "High",
    "To do",
  ],
  [
    "NC-036",
    "Checkout form",
    1,
    "Checkout experience",
    18,
    4,
    "Medium",
    "In progress",
  ],
  [
    "NC-038",
    "Cart validation",
    1,
    "Checkout experience",
    22,
    3,
    "Medium",
    "To do",
  ],
  ["BA-021", "Export report", 2, "Report delivery", 23, 2, "Low", "To do"],
  [
    "AP-119",
    "Token validation",
    0,
    "Authentication flow",
    17,
    3,
    "High",
    "Done",
  ],
  ["AP-118", "Login screen", 0, "Authentication flow", 16, 4, "Medium", "Done"],
  ["AP-102", "Account setup", 0, "Onboarding", 8, 4, "Medium", "Done"],
  ["NC-022", "Catalogue search", 1, "Discovery", 7, 3, "Low", "Done"],
  ["BA-010", "Event tracking", 2, "Data collection", 6, 2, "High", "Done"],
] as const;
export type Task = (typeof taskData)[number];
export const tasks: string[] = taskData.slice(0, 6).map((t) => t[1]);
export const taskProjects = taskData.map((t) => t[2]);
export const allocations = [60, 25, 15];
export type FollowUp = {
  id: string;
  title: string;
  project: number;
  group: string;
  date: string;
  task: string;
};
export const seedActions: FollowUp[] = [
  {
    id: "qa",
    title: "QA follow-up",
    project: 0,
    group: "QA testing",
    date: "2026-12-17",
    task: "Session timeout",
  },
  {
    id: "login",
    title: "Review login changes",
    project: 0,
    group: "Code review",
    date: demoDate,
    task: "Login API",
  },
  {
    id: "release",
    title: "Confirm release notes",
    project: 1,
    group: "Delivery",
    date: "2026-12-24",
    task: "Checkout form",
  },
  {
    id: "api",
    title: "Share API checklist",
    project: 0,
    group: "Follow-up",
    date: "2026-12-16",
    task: "Token validation",
  },
  {
    id: "totals",
    title: "Verify export totals",
    project: 2,
    group: "QA testing",
    date: "2026-12-15",
    task: "Export report",
  },
  {
    id: "recap",
    title: "Send sprint recap",
    project: 1,
    group: "Delivery",
    date: "2026-12-14",
    task: "Cart validation",
  },
];
export function actionRows(s: HomeState) {
  return [...(s.followUps ?? seedActions)].map((item) => {
    const link =
      item.id === "qa"
        ? "QA follow-up"
        : item.id === "login"
          ? "Login API"
          : null;
    const status =
      s.actionStates?.[item.id] ??
      (link && s.done.includes(link)
        ? "Completed"
        : ["api", "totals", "recap"].includes(item.id)
          ? "Completed"
          : item.id === "login"
            ? "In progress"
            : "Open");
    return { ...item, status };
  });
}
export const priorities = [
  "Yesterday’s timesheet",
  "Login API",
  "QA follow-up",
];
export const week = ["Mon", "Tue", "Wed", "Thu", "Fri"];
export const baseline = [8, 9, 8, 7, 6];
export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
export const pct = (a: number, b: number) =>
  b > 0 ? Math.round((a / b) * 100) : 0;
export const months = "Apr May Jun Jul Aug Sep Oct Nov Dec Jan Feb Mar".split(
  " ",
);
export const metrics = [
  "Hours logged",
  "MRR (₹)",
  "Allocation",
  "Rating",
  "Client kudos",
  "Work / Rework",
  "Actual / Planned",
  "Compliance flags",
];
export const rules = { grade: Math.round, bugPenalty: 2 };
export function fiscal(previous: boolean, delta: number) {
  const allocations = [
    310, 320, 300, 320, 320, 330, 320, 340, 320, 315, 325, 330,
  ].map((fee, i) => ({
    rupees: (fee - (previous ? 30 : 0)) * 1000,
    share: i === 2 ? 95 : 100,
  }));
  return months.slice(0, previous ? 12 : 9).map((_, i) => {
    const hours =
      [160, 168, 152, 160, 168, 160, 156, 164, 152, 160, 152, 168][i] +
      (previous ? -8 : i === 8 ? delta : 0);
    return [
      [hours],
      [allocations[i].rupees],
      [allocations[i].share],
      [i === 2 || previous ? 4 : 5],
      [[4, 5, 3, 4, 6, 4, 5, 4, 3, 4, 3, 5][i]],
      [
        [120, 128, 116, 124, 130, 126, 122, 128, 120, 122, 118, 130][i] +
          (i === 8 && !previous ? delta : 0),
        [10, 8, 12, 8, 6, 8, 10, 8, 8, 8, 10, 6][i],
      ],
      [hours, i === 2 ? 160 : 168],
      [i === 2 ? 1 : 0],
    ];
  });
}
export type Log = {
  iteration?: string;
  goal?: string;
  description?: string;
  title?: string;
  day: number;
  project: number;
  category: number;
  hours: number;
};
export type Punch = {
  start: number | null;
  end: number | null;
  day: string;
  checkIn: string;
};
export type HomeState = Punch & {
  attendanceDate?: string;
  punches?: Record<string, Punch>;
  hiddenDays?: number[];
  cancelledSamples?: string[];
  followUps?: FollowUp[];
  actionStates?: Record<string, string>;
  taskStates?: Record<string, string>;
  comments?: Record<string, string[]>;

  logs: Log[];
  done: string[];
  read: string[];
  project: number;
  sprint: number;
  rail: boolean;
  info?: Record<string, string>;
  unpinned?: string[];
};
export const initial = (): HomeState => ({
  checkIn: "9:15 AM",
  start: Date.now() - 22500000,
  end: null,
  logs: [],
  done: [],
  read: [],
  project: 0,
  sprint: 2,
  rail: false,
  day: "Working",
});
export function basic(day: number): Log[] {
  if (day < -13 || day > 4 || [5, 6].includes((day + 14) % 7)) return [];
  if (day === 4)
    return [
      {
        day,
        project: 0,
        category: 0,
        hours: 4,
        title: "Login API",
        description: "Added token validation and tested expired sessions.",
      },
      { day, project: 1, category: 0, hours: 2, title: "Checkout form" },
    ];
  const hours = baseline[day] ?? 8;
  const index = [-13, -12, -11, -10, -7, -6, -5, -4, -3, 0, 1, 2, 3].indexOf(
    day,
  );
  const project = index < 7 || index === 11 ? 0 : index < 12 ? 1 : 2;
  const base = { day, project };
  return [
    {
      ...base,
      category: 0,
      hours: hours - (index < 9 ? 4 : 2),
      title: ["Authentication flow", "Cart validation", "Export report"][
        project
      ],
    },
    {
      ...base,
      category: index === 5 || index === 6 ? 1 : 2,
      project: index < 7 ? 0 : index < 11 ? 1 : 2,
      hours: index < 9 ? 2 : 1,
      title: index === 5 || index === 6 ? "Test review" : "Regression testing",
    },
    {
      ...base,
      category: index % 2 === 0 ? 3 : 5,
      project: index < 4 ? 0 : index < 6 ? 1 : index < 8 ? 2 : 0,
      hours: 1,
      title: index % 2 === 0 ? "Sprint planning" : "Documentation",
    },
    ...(index < 9
      ? [
          {
            ...base,
            category: index % 2 === 0 ? 5 : 3,
            project: index < 4 ? 0 : index < 6 ? 1 : index < 8 ? 2 : 1,
            hours: 1,
            title: index % 2 === 0 ? "Documentation" : "Sprint planning",
          },
        ]
      : []),
  ];
}
export function timeChanges(s: HomeState) {
  return [
    ...s.logs,
    ...(s.hiddenDays ?? [])
      .flatMap(basic)
      .map((x) => ({ ...x, hours: -x.hours })),
  ];
}
export function monthDelta(s: HomeState) {
  return sum(
    timeChanges(s)
      .filter((l) => l.day >= -13 && l.day <= 17)
      .map((l) => l.hours),
  );
}
export function stats(s: HomeState) {
  const p = projects[s.project],
    logs = timeChanges(s).filter((x) => x.project === s.project);
  const adjust = (values: number[]) =>
    values.map(
      (n, i) =>
        n + sum(logs.filter((x) => x.category === i).map((x) => x.hours)),
    );
  const mine = adjust(p.mine),
    team = adjust(p.team),
    hours = p.hours.map((n, i) => (i === 3 ? sum(mine) : n));
  const sprints = p.sprints.map((row, i) => {
    const a = [...row];
    if (i === p.sprints.length - 1) {
      const count = tasks.filter(
        (t, k) => s.done.includes(t) && taskProjects[k] === s.project,
      ).length;
      a[2] += count;
      a[6] += count;
      const extra = taskData
        .slice(0, 6)
        .filter((t) => s.done.includes(t[1]) && t[2] === s.project)
        .reduce((n, t) => n + t[5], 0);
      a[8] += extra;
      a[10] += extra;
      if (count && a[2] === a[3]) {
        a[0] = a[1];
        a[4] += row[1] - row[0];
      }
    }
    return a;
  });
  const row = sprints[s.sprint],
    completion = Math.round((40 * row[4]) / row[5] + (60 * row[6]) / row[7]);
  const health = Math.max(
    0,
    Math.round(
      (60 * row[4]) / row[5] +
        (40 * row[6]) / row[7] -
        rules.bugPenalty * row[13],
    ),
  );
  return {
    p,
    mine,
    team,
    hours,
    sprints,
    row,
    completion,
    health,
    spent: sum(team),
  };
}
