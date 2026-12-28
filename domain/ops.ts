import {
  DB,
  Entry,
  Role,
  recordId,
  clock,
  shift,
  home,
  kinds,
  work,
  days,
} from "./model";
export const roleName = (r: Role) =>
  (
    ({
      Manager: "Project Manager",
      HR: "HR Manager",
      Admin: "System Administrator",
    }) as Partial<Record<Role, string>>
  )[r] || r;
export const permitted = (db: DB, r: Role, key: string, action = "View") =>
  db.prefs["access/" + r]?.[key + "/" + action] !== "Off";
export function records(db: DB, kind: string) {
  return (db.operations || []).filter((x) => x.category === kind);
}
export const activeAt = (x: Entry, day: string) =>
  x.date <= day && (!x.end || x.end >= day);
export const available = (db: DB, id: string, day: string) =>
  !db.requests.some(
    (x) =>
      x.owner === id &&
      x.status === "Approved" &&
      x.category !== "WFH" &&
      x.end &&
      activeAt(x, day),
  );
export function billing(db: DB, id: string, m: string) {
  const pr = db.projects.find((x) => x.id === id);
  if (!pr || m > clock().slice(0, 7)) return 0;
  return (
    records(db, "Billing").find((x) => x.project === id && x.date.startsWith(m))
      ?.amount ??
    ((pr.start || "").slice(0, 7) <= m && pr.end.slice(0, 7) >= m
      ? pr.cents
      : 0)
  );
}
export const inr = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
export const salary = (db: DB, id: string) =>
  records(db, "Salary")
    .filter((x) => x.owner === id && x.date <= clock())
    .sort((a, b) => b.date.localeCompare(a.date))[0] || {
    amount: 1500000,
    planned: 300000,
    date: shift(db.epoch, -365),
    title: "100 options",
  };
export function notify(db: DB, owner: string, title: string, project: string) {
  if (owner)
    db.alerts.unshift({
      id: recordId(),
      date: clock(),
      title,
      owner,
      status: "Open",
      project,
    });
}
export function publish(before: DB, db: DB) {
  for (const k of [
    "tasks",
    "bugs",
    "requests",
    "ratings",
    "actions",
  ] as const) {
    const prior = new Map(before[k].map((x) => [x.id, x]));
    for (const x of db[k]) {
      const prev = prior.get(x.id);
      if (
        prev &&
        prev.owner === x.owner &&
        prev.status === x.status &&
        prev.tester === x.tester
      )
        continue;
      if (k === "requests") {
        if (!prev)
          for (const p of db.people.filter(
            (p) =>
              p.active &&
              (p.roles.includes("HR") ||
                (x.category !== "Correction" &&
                  db.teams.some(
                    (t) =>
                      t.members.includes(x.owner) &&
                      [t.lead, t.manager].includes(p.id),
                  ))),
          ))
            notify(
              db,
              p.id,
              x.category + " request · " + x.title,
              "/approvals",
            );
        continue;
      }
      if (k === "ratings") {
        if (x.status === "Submitted")
          notify(
            db,
            x.owner,
            "Evaluation submitted · " + x.date.slice(0, 7),
            "/my-zone?tab=Resource%20Rating",
          );
        continue;
      }
      const href =
        k === "actions"
          ? "/my-zone?tab=Action%20Items"
          : "/projects?project=" +
            x.project +
            "&tab=" +
            (k === "bugs" ? "Bugs" : "Task%20board") +
            "&sprint=" +
            encodeURIComponent(x.sprint || "Sprint 12");
      if (k === "tasks") {
        x.completed = x.status === "Done" ? clock() : undefined;
        x.verified = false;
      }
      notify(db, x.owner, x.title + " · " + x.status, href);
      if (x.tester && ["Done", "Verification"].includes(x.status))
        notify(
          db,
          x.tester,
          "Verify · " + x.title,
          k === "tasks" ? "/verification" : href,
        );
    }
  }
}

export const moduleKey = (url: string) =>
  url.startsWith("/dashboard/") ? "dashboard" : url.slice(1);
export function landing(db: DB, r: Role) {
  const choice = db.prefs["access/" + r]?.landing || "dashboard";
  return permitted(db, r, choice)
    ? choice === "dashboard"
      ? home(r)
      : "/" + choice
    : "/settings";
}
export function validateAccess(db: DB, next: DB, r: Role, url: string) {
  const key = moduleKey(url);
  for (const action of ["Create", "Edit", "Delete", "Approve"]) {
    if (permitted(db, r, key, action)) continue;
    for (const k of [
      ...kinds,
      "operations",
      "people",
      "teams",
      "projects",
    ] as const) {
      if (k === "alerts") continue;
      const before = db[k] || [],
        after = next[k] || [];
      if (
        (action === "Create" && after.length > before.length) ||
        (action === "Delete" && before.length > after.length) ||
        (action === "Edit" &&
          before.length === after.length &&
          JSON.stringify(before) !== JSON.stringify(after)) ||
        (action === "Approve" &&
          k === "requests" &&
          after.some(
            (x) =>
              "status" in x &&
              ["Approved", "Declined"].includes(x.status) &&
              db.requests.some((y) => y.id === x.id && y.status === "Pending"),
          ))
      )
        throw Error(action + " is disabled for this workspace");
    }
  }
}

// The historical demo roster is stored as a deterministic 60-day pattern.
// Actual check-ins always take precedence. The current day is never fabricated.
export function roster(db: DB, day: string) {
  const rows = new Map(
    db.attendance.filter((x) => x.date === day).map((x) => [x.owner, x]),
  );
  if (day >= db.epoch || day < shift(db.epoch, -60) || !work(db, day))
    return rows;
  const index = Math.round(Date.parse(day) / 86400000);
  for (const [i, p] of db.people.entries()) {
    if (
      i < 12 ||
      i >= 1198 ||
      (p.joined && day < p.joined) ||
      rows.has(p.id) ||
      (index + i) % 19 === 0
    )
      continue;
    rows.set(p.id, {
      id: "roster-" + p.id + day,
      title: (index + i) % 7 ? "Office" : "Remote",
      owner: p.id,
      date: day,
      amount: 480,
      status: "Closed",
    });
  }
  return rows;
}
export function personalAttendance(db: DB, id: string) {
  const person = db.people.find((x) => x.id === id),
    data = db.attendance.filter((x) => x.owner === id);
  if (
    !person ||
    db.people.indexOf(person) < 12 ||
    db.people.indexOf(person) >= 1198
  )
    return data;
  const seen = new Set(data.map((x) => x.date)),
    i = db.people.indexOf(person);
  for (const day of days(shift(db.epoch, -60), shift(db.epoch, -1))) {
    const index = Math.round(Date.parse(day) / 86400000);
    if (
      seen.has(day) ||
      (person.joined && day < person.joined) ||
      !work(db, day) ||
      (index + i) % 19 === 0 ||
      !available(db, id, day)
    )
      continue;
    data.push({
      id: "roster-" + id + day,
      title: (index + i) % 7 ? "Office" : "Remote",
      owner: id,
      date: day,
      amount: 480,
      status: "Closed",
    });
  }
  return data.sort((a, b) => b.date.localeCompare(a.date));
}
