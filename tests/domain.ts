import { test } from "node:test";
import assert from "node:assert/strict";
import {
  clock,
  elapsed,
  health,
  minutes,
  allocation,
  fiscal,
  leave,
  resolve,
  scope,
} from "../domain/model";
import { seed } from "../data/seed";
const db = seed("2026-04-01");
test("fiscal year and Kolkata midnight", () => {
  assert.equal(fiscal("2026-03-31")[0], "2025-04");
  assert.equal(fiscal("2026-04-01")[0], "2026-04");
  assert.equal(clock(new Date("2026-03-31T18:30Z")), "2026-04-01");
});
test("daily time and health", () => {
  assert.equal(elapsed(1000, 121000), 2);
  assert.equal(minutes("24:00"), 1440);
  assert.ok(isNaN(minutes("02:61")));
  assert.equal(health([], [], []), null);
  assert.equal(
    leave(db, {
      ...db.requests[0],
      date: "2026-04-01",
      end: "2026-04-01",
      amount: 0.5,
    }),
    0.5,
  );
});
test("identity and assignment scope", () => {
  assert.equal(resolve(db, " PRIYA@carve.example ")?.name, "Priya Raman");
  assert.equal(resolve(db, "unknown"), undefined);
  assert.equal(scope(db, db.people[1], "Team Lead").projects.length, 1);
  assert.equal(db.people.filter((p) => !p.freelance).length, 948);
});
test("over-allocation retained", () => {
  db.credits.push({ ...db.credits[0], amount: 55, project: "P2" });
  assert.equal(allocation(db, "C1001", "2026-04-01"), 135);
});

import { roles } from "../domain/model";
import { upgrade } from "../data/upgrade";
import {
  billing,
  landing,
  permitted,
  roster,
  personalAttendance,
  publish,
  validateAccess,
} from "../domain/ops";
test("all workspace identities and migration are stable", () => {
  const d = seed("2026-04-08");
  assert.equal(roles.length, 12);
  for (const role of roles)
    assert.ok(d.people.some((p) => p.roles.includes(role) && p.active));
  const snapshot = structuredClone(d);
  upgrade(d);
  assert.deepEqual(d, snapshot);
  const vp = d.people.find((p) => p.view === "Vice President")!;
  assert.ok(scope(d, vp, vp.view).projects.every((p) => p.dept === vp.dept));
  const manager = d.people.find((p) => p.view === "Manager")!;
  d.projects[0].manager = "other";
  assert.ok(!scope(d, manager, "Manager").projects.some((p) => p.id === "P1"));
});
test("billing is month-specific and does not change allocation", () => {
  const d = seed("2026-04-08"),
    fee = billing(d, "P1", "2026-03");
  d.operations!.unshift({
    id: "bill",
    category: "Billing",
    amount: 10000,
    owner: "C1015",
    date: "2026-03-01",
    title: "Example",
    status: "Open",
    project: "P1",
  });
  assert.notEqual(fee, 10000);
  assert.equal(billing(d, "P1", "2026-03"), 10000);
  assert.equal(billing(d, "P1", "2026-02"), fee);
  assert.equal(allocation(d, "C1001", "2026-03-01"), 80);
});
test("disabled landing views and approval actions are rejected", () => {
  const d = seed("2026-04-08");
  d.prefs["access/Manager"] = {
    landing: "planning",
    "planning/View": "Off",
    "approvals/Approve": "Off",
  };
  assert.equal(landing(d, "Manager"), "/settings");
  assert.equal(permitted(d, "Manager", "planning"), false);
  const updated = structuredClone(d);
  updated.requests[0].status = "Approved";
  assert.throws(() => validateAccess(d, updated, "Manager", "/approvals"));
});
test("published ratings notify exactly once, drafts remain private", () => {
  const d = seed("2026-04-08"),
    a = structuredClone(d);
  a.ratings.unshift({
    id: "draft",
    date: "2026-04-01",
    title: "GA2",
    owner: "C1008",
    status: "Draft",
    amount: 4,
  });
  publish(d, a);
  assert.equal(a.alerts.length, d.alerts.length);
  const next = structuredClone(a);
  next.ratings[0].status = "Submitted";
  publish(a, next);
  publish(next, next);
  assert.equal(next.alerts.length, d.alerts.length + 1);
  assert.equal(next.alerts[0].owner, "C1008");
});
test("individual and company records use the same attendance history", () => {
  const d = seed("2026-04-08");
  for (const id of ["C1001", "C1041", "C1050"]) {
    const days = personalAttendance(d, id);
    for (const x of days.slice(0, 4))
      assert.equal(roster(d, x.date).get(id)?.id, x.id);
  }
});

test("Kabir has linked project work and a populated personal workspace", () => {
  const d = seed("2026-12-27");
  const mine = (x: { owner: string }) => x.owner === "C1012";
  for (const project of ["P2", "P3"]) {
    const tasks = d.tasks.filter((t) => mine(t) && t.project === project);
    assert.equal(new Set(tasks.map((t) => t.status)).size, 3);
    assert.ok(
      d.logs.some((l) => mine(l) && tasks.some((t) => t.id === l.task)),
    );
  }
  for (const list of [d.actions, d.requests, d.attendance, d.ratings])
    assert.ok(list.some(mine));
});
