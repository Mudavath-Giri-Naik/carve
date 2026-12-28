import {
  addDays,
  format,
  parseISO,
  eachDayOfInterval,
  isWeekend,
} from "date-fns";
export const roles = [
  "Employee",
  "Team Lead",
  "Manager",
  "HR",
  "CEO",
  "Admin",
  "Developer",
  "QA Engineer",
  "Resource Manager",
  "Delivery Manager",
  "Finance Manager",
  "Vice President",
] as const;
export type Role = (typeof roles)[number];
export const home = (r: Role) =>
  "/dashboard/" + r.toLowerCase().replace(" ", "-");
export type Person = {
  id: string;
  name: string;
  email: string;
  dept: string;
  roles: Role[];
  view: Role;
  active: boolean;
  boss: string;
  city: string;
  job: string;
  freelance: boolean;
  joined?: string;
  skills?: string;
  probation?: boolean;
};
export type Team = {
  id: string;
  name: string;
  type: string;
  lead: string;
  manager: string;
  members: string[];
  effective?: string;
  projects: string[];
};
export type Project = {
  id: string;
  name: string;
  client: string;
  start?: string;
  end: string;
  cents: number;
  sow: number;
  testers: string[];
  manager?: string;
  dept?: string;
  stage?: string;
  description?: string;
};
export type Entry = {
  id: string;
  owner: string;
  date: string;
  title: string;
  status: string;
  project?: string;
  task?: string;
  goal?: string;
  sprint?: string;
  notes?: string;
  end?: string;
  amount?: number;
  by?: string;
  reason?: string;
  category?: string;
  planned?: number;
  endedAt?: number;
  tester?: string;
  priority?: string;
  verified?: boolean;
  blocker?: string;
  completed?: string;
  resolution?: string;
};
export const kinds = [
  "goals",
  "tasks",
  "bugs",
  "logs",
  "attendance",
  "requests",
  "actions",
  "ratings",
  "devices",
  "holidays",
  "credits",
  "alerts",
  "audit",
  "adjustments",
  "departments",
  "clients",
  "types",
] as const;
export type Kind = (typeof kinds)[number];
export type DB = {
  people: Person[];
  teams: Team[];
  projects: Project[];
  prefs: Record<string, Record<string, string>>;
  rev: number;
  epoch: string;
  edition?: number;
  operations?: Entry[];
} & Record<Kind, Entry[]>;
export const iso = (d: Date) => format(d, "yyyy-MM-dd"),
  shift = (day: string, n: number) => iso(addDays(parseISO(day), n)),
  days = (a: string, b: string) =>
    a > b
      ? []
      : eachDayOfInterval({ start: parseISO(a), end: parseISO(b) }).map(iso);
export function clock(d = new Date()) {
  return new Date(d.getTime() + 19800000).toISOString().slice(0, 10);
}
export function fiscal(d: string) {
  const y = +d.slice(0, 4) - Number(+d.slice(5, 7) < 4);
  return Array.from({ length: 12 }, (_, i) =>
    iso(new Date(y, i + 3, 1)).slice(0, 7),
  );
}
export const total = (a: Entry[]) => a.reduce((s, x) => s + (x.amount || 0), 0);
export const money = (n: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(n / 100);
export const elapsed = (start: number, end: number) =>
  Math.max(0, Math.floor((end - start) / 60000));
export const work = (db: DB, d: string) =>
  !isWeekend(parseISO(d)) && !db.holidays.some((x) => x.date === d);
export function leave(db: DB, x: Entry, m = "") {
  return x.category === "WFH"
    ? 0
    : days(x.date, x.end || x.date).filter(
        (d) => work(db, d) && d.startsWith(m),
      ).length * (x.amount ?? 1);
}
export function resolve(db: DB, email: string) {
  const p = db.people.filter(
    (x) => x.email.trim().toLowerCase() === email.trim().toLowerCase(),
  );
  return p.length === 1 && p[0].active && p[0].roles.includes(p[0].view)
    ? p[0]
    : undefined;
}
export function scope(db: DB, p: Person, r: Role) {
  const now = clock();
  const teams = db.teams
    .filter((t) => r === "Admin" || !t.effective || t.effective <= now)
    .filter((t) =>
      r === "Team Lead"
        ? t.lead === p.id
        : r === "Manager"
          ? t.manager === p.id
          : ["Employee", "Developer", "QA Engineer"].includes(r)
            ? t.members.includes(p.id) || t.lead === p.id
            : r === "Vice President"
              ? t.projects.some((id) =>
                  db.projects.some((x) => x.id === id && x.dept === p.dept),
                )
              : true,
    );
  const ids = new Set([
    p.id,
    ...teams.flatMap((t) => [...t.members, t.lead, t.manager]),
  ]);
  const projects = db.projects.filter(
    (x) =>
      (r === "Vice President"
        ? x.dept === p.dept
        : r === "Manager"
          ? x.manager === p.id ||
            (!x.manager && teams.some((t) => t.projects.includes(x.id)))
          : teams.some((t) => t.projects.includes(x.id)) ||
            db.credits.some(
              (c) =>
                c.project === x.id &&
                c.owner === p.id &&
                c.date <= now &&
                (!c.end || c.end >= now),
            )) ||
      [
        "CEO",
        "Admin",
        "HR",
        "Delivery Manager",
        "Resource Manager",
        "Finance Manager",
      ].includes(r),
  );
  for (const c of db.credits)
    if (
      c.date <= now &&
      c.end! >= now &&
      projects.some((y) => y.id === c.project)
    )
      ids.add(c.owner);
  return {
    teams,
    projects,
    people: db.people.filter((x) =>
      r === "Vice President"
        ? x.dept === p.dept
        : [
            "CEO",
            "HR",
            "Admin",
            "Resource Manager",
            "Delivery Manager",
            "Finance Manager",
          ].includes(r) || ids.has(x.id),
    ),
    own: (x: Entry) => x.owner === p.id,
    related: (x: Entry) => projects.some((y) => y.id === x.project),
  };
}
export function health(g: Entry[], t: Entry[], b: Entry[], penalty = 5) {
  const done = (x: Entry) => x.status === "Done";
  return !g.length || !total(t)
    ? null
    : Math.max(
        0,
        Math.min(
          100,
          Math.round(
            (60 * g.filter(done).length) / g.length +
              (40 * total(t.filter(done))) / total(t) -
              penalty * b.filter((x) => x.status !== "Resolved").length,
          ),
        ),
      );
}
export function minutes(s: string) {
  const [h, m] = s.split(":").map(Number);
  return /^\d{1,2}:[0-5]\d$/.test(s) && h * 60 + m <= 1440 ? h * 60 + m : NaN;
}
export const categories = [
  "Delivery",
  "QA",
  "Defect fixes",
  "Meetings",
  "Training",
  "Other",
];
export function allocation(db: DB, id: string, d: string) {
  return total(
    db.credits.filter(
      (x) => x.owner === id && x.date <= d && (!x.end || x.end >= d),
    ),
  );
}

export function recordId() {
  return (
    globalThis.crypto.randomUUID?.() ??
    Array.from(globalThis.crypto.getRandomValues(new Uint8Array(16)), (x) =>
      x.toString(16).padStart(2, "0"),
    ).join("")
  );
}
