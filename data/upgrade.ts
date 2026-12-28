import { DB, Role, shift, fiscal, work } from "@/domain/model";
export const previews: Partial<Record<Role, string>> = {
  Developer: "C1008",
  "QA Engineer": "C1007",
  "Resource Manager": "C1013",
  "Delivery Manager": "C1014",
  "Finance Manager": "C1015",
  "Vice President": "C1016",
};
export function upgrade(db: DB, today = db.epoch) {
  if ((db.edition ?? 0) >= 5) return db;
  previousEdition(db);
  db.edition = 5;
  const owner = "C1012";
  if (!db.people.some((p) => p.id === owner && p.active)) return db;
  const day = (offset: number) => shift(today, offset);
  const own = (x: { owner: string }) => x.owner === owner;
  const past: string[] = [];
  for (let i = 1; i <= 35; i++) {
    const date = day(-i);
    if (
      !work(db, date) ||
      db.logs.some((x) => own(x) && x.date === date) ||
      db.requests.some(
        (x) =>
          own(x) &&
          x.status === "Approved" &&
          x.date <= date &&
          (x.end || x.date) >= date,
      )
    )
      continue;
    past.push(date);
    if (!db.attendance.some((x) => own(x) && x.date === date))
      db.attendance.push({
        owner,
        date,
        id: "kp-office-" + date,
        title: "Office",
        status: "Closed",
        amount: 480,
      });
  }
  const plans = [
    [
      "P2",
      "Simplify mobile sign-in",
      "Map sign-in errors",
      "Build recovery screen",
      "Test one-time codes",
      "Confirm recovery copy with design",
      "Retry link disappears after timeout",
    ],
    [
      "P3",
      "Improve reporting accuracy",
      "Audit source metrics",
      "Reconcile dashboard totals",
      "Publish metric glossary",
      "Review weekly totals with analytics",
      "Date filter omits the final day",
    ],
  ];
  for (const [project, title, done, current, next, action, issue] of plans) {
    if (
      !db.projects.some((p) => p.id === project) ||
      !db.credits.some((x) => own(x) && x.project === project)
    )
      continue;
    const sprint =
      db.operations?.find(
        (x) =>
          x.project === project &&
          x.category === "Sprint" &&
          x.status === "Active",
      )?.title || "Sprint 12";
    const base = { owner, project, sprint };
    const goal = "kp-" + project;
    db.goals.push({
      ...base,
      id: goal,
      title,
      date: day(5),
      status: "In Progress",
    });
    const history = "Sprint 11";
    db.goals.push({
      ...base,
      id: goal + "-prior",
      title:
        project === "P2"
          ? "Review mobile onboarding"
          : "Establish reporting baseline",
      date: day(-14),
      status: "Done",
      sprint: history,
    });
    const prior =
      project === "P2"
        ? "Document onboarding journeys"
        : "Prepare baseline report";
    [done, current, next, prior].forEach((task, i) =>
      db.tasks.push({
        ...base,
        id: goal + i,
        title: task,
        goal: i === 3 ? goal + "-prior" : goal,
        sprint: i === 3 ? history : sprint,
        status: ["Done", "In Progress", "To Do", "Done"][i],
        amount: [24, 32, 8, 72][i],
        priority: i === 1 ? "High" : "Normal",
        date: day([-5, 2, 5, -14][i]),
      }),
    );
    past.forEach((date, i) => {
      const index = date < day(-14) ? 3 : date < day(-5) ? 0 : 1;
      db.logs.push({
        ...base,
        id: goal + "-log-" + date,
        date,
        status: "Saved",
        sprint: index === 3 ? history : sprint,
        task: goal + index,
        title: index === 3 ? prior : index === 0 ? done : current,
        category: "Delivery",
        amount: 210,
      });
    });
    db.actions.push({
      owner,
      project,
      id: goal + "-action",
      date: day(project === "P2" ? 0 : 1),
      title: action,
      category: "Follow-up",
      status: "Open",
      by: "C1010",
    });
    db.bugs.push({
      ...base,
      id: goal + "-issue",
      task: goal + "0",
      date: day(-3),
      title: issue,
      status: project === "P2" ? "Open" : "Resolved",
      category: "Medium",
      by: "C1010",
    });
  }
  const upcoming = Array.from({ length: 28 }, (_, i) => day(i + 3)).filter(
    (date) =>
      work(db, date) &&
      !db.requests.some(
        (x) => own(x) && x.date <= date && (x.end || x.date) >= date,
      ),
  );
  for (const [i, category] of ["Annual", "WFH"].entries()) {
    const date = upcoming[i * 4];
    if (date)
      db.requests.push({
        owner,
        id: "kp-" + category,
        date,
        end: date,
        category,
        title: i ? "Home maintenance" : "Family celebration",
        status: i ? "Approved" : "Pending",
      });
  }
  fiscal(today)
    .filter((m) => m <= today.slice(0, 7))
    .slice(-3)
    .forEach((m, i) => {
      if (!db.ratings.some((x) => own(x) && x.date.startsWith(m)))
        db.ratings.push({
          owner,
          id: "kp-score-" + m,
          date: m + "-01",
          title: "GA2",
          by: "C1010",
          amount: 4 + i * 0.25,
          status: "Submitted",
          notes: [
            "Clear documentation of onboarding flows.",
            "Found reporting discrepancies before release.",
            "Strong recovery flow analysis. Share test cases with QA.",
          ][i],
        });
    });
  return db;
}

function previousEdition(db: DB) {
  if (db.edition === 4) return db;
  if (db.edition === 3) return historySeed(db);
  if (db.edition === 2) return staff(db);
  const day = db.epoch;
  db.operations ??= [];
  for (const [role, id] of Object.entries(previews)) {
    const p = db.people.find((x) => x.id === id);
    if (!p || !p.active) continue;
    p.roles = Array.from(new Set([...p.roles, role as Role]));
    if (p.view === "Employee") p.view = role as Role;
    if (["Associate", "QA Analyst"].includes(p.job)) p.job = role;
    if (role === "Vice President" && p.dept === "Design")
      p.dept = "Engineering";
  }
  for (const p of db.people) {
    p.joined ??= shift(day, -(Number(p.id.slice(-2)) || 5) * 12);
    p.probation ??= p.joined > shift(day, -90);
    p.skills ??= p.job + " · " + p.dept;
  }
  for (const [i, name] of [
    "Northstar Portal",
    "Harbor CRM",
    "Signal Search",
    "Juniper Cloud",
    "Orbit Studio",
    "Summit Data",
    "Cobalt Console",
  ].entries()) {
    const id = "EXT" + i;
    db.projects.push({
      id,
      name,
      client: db.clients[i % db.clients.length]?.title || "Atlas Retail",
      start: shift(day, -144),
      end: shift(day, 15 * i - 9),
      cents: 1600000 + i * 145000,
      sow: 240 + i * 40,
      testers: [],
      dept: i % 2 ? "Delivery" : "Engineering",
      stage: i === 6 ? "Completed" : "Development",
    });
    const owner = "C" + (1021 + i);
    db.credits.push({
      id: "staff-" + id,
      owner,
      project: id,
      title: "Allocation",
      date: shift(day, -65),
      end: shift(day, i === 6 ? -2 : 90),
      amount: [100, 50, 110, 75, 100, 60, 80][i],
      status: "Assigned",
    });
  }
  for (const pr of db.projects) {
    pr.dept ??= "Engineering";
    pr.manager ??= "C1003";
    pr.stage ??= "Development";
    for (const [i, title] of ["Sprint 11", "Sprint 12"].entries()) {
      if (pr.stage === "Completed" && i) continue;
      db.operations.push({
        id: pr.id + "-" + title,
        category: "Sprint",
        project: pr.id,
        owner: pr.manager,
        date: shift(day, i ? -10 : -24),
        end: shift(day, i ? 3 : -11),
        title,
        status: i ? "Active" : "Completed",
      });
    }
  }
  for (const x of db.tasks.filter((t) => t.project === "P1"))
    x.tester ??= "C1007";
  if (db.projects.some((x) => x.id === "P1")) {
    const goal = {
      id: "atlas-access",
      project: "P1",
      sprint: "Sprint 12",
      date: shift(day, 3),
      title: "Accessible checkout",
      owner: "C1008",
      status: "In Progress",
    };
    db.goals.push(goal);
    for (const [i, title] of [
      "Keyboard navigation",
      "Announce payment status",
      "Validate focus order",
      "Restore basket",
      "Update receipt labels",
    ].entries())
      db.tasks.push({
        ...goal,
        id: "access-" + i,
        title,
        goal: goal.id,
        amount: i + 2,
        tester: "C1007",
        status: i === 0 ? "Done" : i === 1 ? "In Progress" : "To Do",
        priority: i < 2 ? "High" : "Normal",
        date: shift(day, i - 1),
      });
  }
  return staff(db);
}
function staff(db: DB) {
  const active = db.projects.filter(
    (x) => x.id.startsWith("EXT") && x.stage !== "Completed",
  );
  const assigned = new Set(db.credits.map((x) => x.owner));
  db.people.forEach((p, i) => {
    if (
      i < 32 ||
      i % 9 === 0 ||
      !p.active ||
      assigned.has(p.id) ||
      !active.length ||
      !/^C1[0-9]{3}$|^C2[0-1][0-9]{2}$/.test(p.id)
    )
      return;
    const pr = active[i % active.length];
    db.credits.push({
      id: "base-" + p.id,
      project: pr.id,
      owner: p.id,
      date: shift(db.epoch, -42),
      end: shift(db.epoch, 30 + (i % 90)),
      amount: i % 37 === 0 ? 110 : i % 4 === 0 ? 60 : 100,
      status: "Assigned",
      title: "Allocation",
    });
  });
  return historySeed(db);
}

function historySeed(db: DB) {
  for (const [i, pr] of db.projects.entries()) {
    if (!pr.id.startsWith("EXT") || pr.stage === "Completed") continue;
    const people = db.credits.filter(
      (x) => x.project === pr.id && x.end! >= db.epoch,
    );
    if (!people.length) continue;
    const owner = people[0].owner;
    const base = {
      owner,
      project: pr.id,
      sprint: "Sprint 12",
      date: shift(db.epoch, 3),
    };
    db.goals.push({
      ...base,
      id: "goal-" + pr.id,
      status: "In Progress",
      title: "Launch " + pr.name,
    });
    db.operations!.push({
      ...base,
      id: "release-" + pr.id,
      status: "Open",
      category: "Milestone",
      date: pr.end,
      title: "Release review · " + pr.name,
    });
    for (const [j, t] of [
      "Integration checks",
      "Account linking",
      "Write release notes",
      "Validate exports",
      "Review access",
    ].entries()) {
      const task = {
        ...base,
        id: "task-" + pr.id + j,
        goal: "goal-" + pr.id,
        owner: people[j % people.length].owner,
        title: t,
        status: j < 2 ? "Done" : j === 2 ? "In Progress" : "To Do",
        amount: 8 + j,
      };
      db.tasks.push(task);
      if (j < 3)
        db.logs.push({
          ...task,
          id: "time-" + task.id,
          task: task.id,
          title: t,
          date: shift(db.epoch, -j - 1),
          category: "Delivery",
          amount: 360,
          status: "Saved",
        });
      if (!j)
        db.bugs.push({
          ...task,
          id: "issue-" + pr.id,
          task: task.id,
          title: "Missing " + pr.name + " confirmation",
          category: i === 4 ? "Critical" : "Medium",
          status: i % 2 ? "Resolved" : "Open",
        });
    }
  }
  db.edition = 4;
  return db;
}
