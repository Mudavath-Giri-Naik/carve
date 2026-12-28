import { upgrade } from "./upgrade";
import {
  DB,
  Entry,
  Person,
  Role,
  roles,
  kinds,
  shift,
  work,
  fiscal,
} from "@/domain/model";
export function seed(day: string) {
  const names = [
    "Priya Raman",
    "Dev Shah",
    "Meera Nair",
    "Ananya Rao",
    "Vikram Bhat",
    "Ishan Sen",
    "Kavya Das",
    "Arjun Bose",
    "Neha Roy",
    "Rohan Jain",
    "Sara Khan",
    "Kabir Paul",
  ];
  const deps = [
    "Engineering",
    "Delivery",
    "Operations",
    "People",
    "Strategy",
    "IT",
    "QA",
    "Design",
  ];
  const people: Person[] = Array.from({ length: 1198 }, (_, i) => {
    const name =
      names[i] ||
      [
        "Aditi",
        "Rahul",
        "Tara",
        "Sahil",
        "Ira",
        "Manu",
        "Ravi",
        "Sana",
        "Deepa",
        "Aman",
        "Asha",
      ][i % 11] +
        " " +
        [
          "Kumar",
          "Patel",
          "Verma",
          "Kapoor",
          "Ghosh",
          "Pillai",
          "Gupta",
          "Joshi",
          "Singh",
        ][Math.floor(i / 11) % 9];
    const view: Role =
      roles.slice(0, 6)[i] || (i === 9 ? "Team Lead" : "Employee");
    return {
      name,
      id: "C" + (1001 + i),
      email:
        name.split(" ")[0].toLowerCase() +
        (names[i] ? "" : i) +
        "@carve.example",
      dept: deps[i === 7 ? 6 : i % 8],
      roles: view === "Team Lead" ? [view, "Employee"] : [view],
      view,
      active: true,
      boss:
        i === 4
          ? ""
          : i === 1 || i === 9
            ? "C1003"
            : i >= 2 && i <= 5
              ? "C1005"
              : i >= 10
                ? "C1010"
                : "C1002",
      city: "Bengaluru",
      job:
        [
          "Software Engineer",
          "Delivery Lead",
          "Portfolio Manager",
          "HR Partner",
          "CEO",
          "Administrator",
          "QA Analyst",
          "QA Analyst",
          "Designer",
          "Engineering Lead",
        ][i] || "Associate",
      freelance: i >= 948,
    };
  });
  const db = {
    ...Object.fromEntries(kinds.map((k) => [k, []])),
    people,
    rev: 0,
    epoch: day,
    prefs: {},
    teams: [
      {
        id: "T1",
        name: "Atlas Delivery",
        type: "Delivery",
        lead: "C1002",
        manager: "C1003",
        members: ["C1001", "C1007", "C1008"],
        projects: ["P1"],
      },
      {
        id: "T2",
        name: "Orbit Engineering",
        type: "Engineering",
        lead: "C1010",
        manager: "C1003",
        members: ["C1011", "C1012"],
        projects: ["P2", "P3"],
      },
      {
        id: "T3",
        name: "People Operations",
        type: "HR",
        lead: "",
        manager: "",
        members: ["C1004"],
        projects: [],
      },
    ],
    projects: ["Atlas Checkout", "Orbit Mobile", "Lumen Insights"].map(
      (name, i) => ({
        name,
        id: "P" + (i + 1),
        client: ["Atlas Retail", "Orbit Labs", "Lumen Health"][i],
        end: shift(day, i * 12 - 2),
        start: shift(day, [-430, -190, -36][i]),
        cents: [3200000, 2400000, 1800000][i],
        sow: 320,
        testers: i ? [] : ["C1007", "C1008"],
      }),
    ),
  } as unknown as DB;
  let seq = 0;
  function add(
    title: string,
    owner = 0,
    offset = 0,
    extra: Partial<Entry> = {},
  ): Entry {
    return {
      title,
      owner: people[owner].id,
      date: shift(day, offset),
      id: "S" + ++seq,
      status: "Open",
      ...extra,
    };
  }
  db.departments = deps.map((x) => add(x));
  db.clients = db.projects.map((x) => add(x.client));
  db.types = ["Delivery", "Engineering", "QA", "HR", "Operations"].map((x) =>
    add(x),
  );
  db.holidays = [add("Company holiday", 0, 14), add("Founders Day", 0, -17)];
  db.people.forEach((p, i) => {
    db.devices.push(
      add(
        ["Laptop", "Desktop", "Tablet"][i % 7 < 5 ? 0 : (i % 7) - 4] +
          " • " +
          (3201 + i),
        i,
        0,
        { status: "Assigned" },
      ),
    );
  });
  db.projects.forEach(({ id: project }, i) => {
    const owner = i ? 10 : 0;
    for (const sprint of ["Sprint 12", "Sprint 11"]) {
      const g = add(i ? "Release readiness" : "Streamline checkout", owner, 3, {
        project,
        sprint,
        status: sprint === "Sprint 11" ? "Done" : "In Progress",
      });
      db.goals.push(g);
      [
        "Payment confirmation",
        "Review error states",
        "Regression coverage",
        "Publish release notes",
      ].forEach((title, j) =>
        db.tasks.push(
          add(title, j === 2 && !i ? 6 : owner, j - 2, {
            project,
            sprint,
            goal: g.id,
            amount: 4 + j,
            status:
              j === 0 || sprint === "Sprint 11"
                ? "Done"
                : j === 1
                  ? "In Progress"
                  : "To Do",
          }),
        ),
      );
    }
    for (const n of i ? [10, 11] : [0, 6, 7])
      db.credits.push(
        add("Allocation", n, -365, {
          project,
          amount: i ? 45 : 80,
          end: shift(day, 365),
        }),
      );
  });
  db.bugs = [
    add("Receipt repeats on refresh", 0, -1, {
      by: "C1007",
      task: db.tasks[0].id,
      project: "P1",
      sprint: "Sprint 12",
      category: "High",
    }),
  ];
  db.actions = [
    add("Confirm checkout acceptance criteria", 0, 0, {
      project: "P1",
      category: "Follow-up",
    }),
    add("Review Atlas release risk", 2, -1, { project: "P1" }),
  ];
  db.requests = [
    add("Family visit", 0, 5, {
      end: shift(day, 7),
      category: "Annual",
      status: "Pending",
    }),
    add("Update home city", 0, 0, {
      category: "Correction",
      notes: "Pune",
      status: "Pending",
    }),
    add("Home appointment", 6, 2, {
      end: shift(day, 2),
      category: "WFH",
      status: "Pending",
    }),
  ];
  db.alerts = [add("Complete your missing timesheet")];
  for (let i = 1; i <= 90; i++) {
    const d = shift(day, -i);
    if (!work(db, d)) continue;
    for (const n of [0, 6, 7, 10]) {
      if (i % 13 !== 0)
        db.attendance.push(
          add("Office", n, -i, { status: "Closed", amount: 480 }),
        );
      if (i > 3 && i % 11)
        db.logs.push(
          add("Release preparation", n, -i, {
            project: n === 10 ? "P2" : "P1",
            category: i % 4 ? "Delivery" : "Meetings",
            sprint: i > 14 ? "Sprint 11" : "Sprint 12",
            amount: 420,
            status: "Saved",
          }),
        );
    }
  }
  db.ratings = fiscal(day)
    .filter((m) => m < day.slice(0, 7))
    .map((m, i) =>
      add("GA2", 0, 0, {
        date: m + "-01",
        amount: 4 + (i % 3) * 0.25,
        status: "Submitted",
        notes: "Delivered checkout improvements. Share learnings with QA.",
      }),
    );
  for (let i = 0; i < 56; i++) {
    const d = shift(day, -i);
    db.ratings.push(
      add("GA2", 20 + i, -i, {
        status: "Submitted",
        amount: 3.5 + (i % 6) * 0.25,
      }),
    );
    if (work(db, d) && i % 3 !== 0)
      db.requests.push(
        add("Planned break", 20 + i, -i, {
          category: "Annual",
          end: d,
          status: "Approved",
          by: "C1004",
        }),
      );
  }
  return upgrade(db);
}
