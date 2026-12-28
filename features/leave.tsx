import { permitted } from "@/domain/ops";
import { confirmAction } from "@/components/shared/confirmation";
import {
  useWork,
  Panel,
  Export,
  Edit,
  Input,
  Button,
  Face,
  Drawer,
  Go,
  Pick,
  choices,
  grid,
  row,
  between,
  muted,
  cols,
  List,
  newEntry,
  Metrics,
  Badge,
  Values,
} from "@/components/shared/work";
import {
  days,
  shift,
  iso,
  work,
  DB,
  total,
  Entry,
  allocation,
  health,
  categories,
  leave,
  minutes,
  elapsed,
  fiscal,
  money,
  roles,
  Role,
  Person,
} from "@/domain/model";
import { useState, useEffect } from "react";
export const limits: Record<string, number> = {
  Annual: 18,
  Bereavement: 5,
  Casual: 7,
  Compensatory: 3,
  Sick: 10,
  "Maternity first/second": 182,
  "Maternity third or later": 84,
  Paternity: 14,
};
export function balance(db: DB, id: string, k: string) {
  const booked = db.requests
    .filter(
      (x) =>
        x.owner === id &&
        x.category === k &&
        ["Pending", "Approved"].includes(x.status),
    )
    .reduce((n, x) => n + leave(db, x), 0);
  return {
    booked,
    available:
      limits[k] +
      (k === "Annual"
        ? total(db.adjustments.filter((x) => x.owner === id))
        : 0) -
      booked,
  };
}
export function LeaveForm({
  w,
  label,
  extra,
  created,
}: {
  w: boolean;
  label?: string;
  extra?: Entry[];
  created?: (x: Entry) => void;
}) {
  const { db, p, own, save } = useWork();
  return (
    <Edit
      title={label ?? (w ? "Apply for WFH" : "Apply for leave")}
      fields={{
        Type: w ? ["WFH"] : Object.keys(limits),
        From: "date",
        To: "date",
        Duration: ["Full day", "Half day"],
        Reason: "text",
      }}
      submit={async (v) => {
        const x = newEntry(p, v.From, v.Reason, {
          end: v.To,
          status: "Pending",
          category: v.Type,
          amount: v.Duration === "Half day" ? 0.5 : 1,
        });
        if (
          v.From > v.To ||
          v.To > shift(v.From, 365) ||
          (x.amount === 0.5 && v.From !== v.To) ||
          !work(db, v.From) ||
          !work(db, v.To)
        )
          throw Error(
            "Choose ordered working days. Half days require one date.",
          );
        if (
          db.requests.some(
            (y) =>
              own(y) &&
              y.end &&
              y.date <= v.To &&
              y.end >= v.From &&
              ["Approved", "Pending"].includes(y.status),
          )
        )
          throw Error("Overlapping request");
        if (
          extra?.some(
            (y) =>
              y.date <= v.To &&
              (y.end || y.date) >= v.From &&
              ["Pending", "Approved"].includes(y.status),
          )
        )
          throw Error("Overlapping request");
        if (extra && days(v.From, v.To).some((d) => d.endsWith("-12-25")))
          throw Error("Christmas is a holiday");

        if (!w && extra) {
          const booked = [...db.requests.filter(own), ...extra].filter(
            (y) =>
              y.category === v.Type &&
              ["Pending", "Approved"].includes(y.status),
          );
          for (const year of new Set([v.From.slice(0, 4), v.To.slice(0, 4)])) {
            const adjustment =
              v.Type === "Annual"
                ? total(
                    db.adjustments.filter(
                      (y) => own(y) && y.date.startsWith(year),
                    ),
                  )
                : 0;
            const used = booked.reduce((n, y) => n + leave(db, y, year), 0);
            if (used + leave(db, x, year) > limits[v.Type] + adjustment)
              throw Error("Insufficient balance");
          }
        } else if (!w && leave(db, x) > balance(db, p.id, v.Type).available)
          throw Error("Insufficient balance");
        const ok = await save((d) => {
          d.requests.unshift(x);
        }, "Application submitted");
        if (ok) created?.(x);
        return ok;
      }}
    />
  );
}
export function Leaves() {
  const { db, p, own, q, param, save } = useWork(),
    w = q("kind") === "WFH",
    items = db.requests
      .filter(own)
      .filter(
        (x) => x.category !== "Correction" && (x.category === "WFH") === w,
      );
  return (
    <>
      <div className={row}>
        {["Leaves", "WFH"].map((x) => (
          <Button
            key={x}
            variant={w === (x === "WFH") ? "default" : "outline"}
            onClick={() => param({ kind: x })}
          >
            {x}
          </Button>
        ))}
      </div>
      {!w && (
        <div className={cols}>
          {Object.keys(limits).map((k) => {
            const b = balance(db, p.id, k);
            return (
              <Panel title={k} key={k}>
                {b.available} available · {b.booked} booked
              </Panel>
            );
          })}
        </div>
      )}
      <Panel title="Application history" action={<LeaveForm w={w} />}>
        <div className={row}>
          <Input
            className="max-w-xs"
            placeholder="Search date or reason"
            value={q("reason")}
            onChange={(e) => param({ reason: e.target.value })}
          />
          <Pick
            label="Status"
            options={["All", "Approved", "Pending", "Declined", "Cancelled"]}
            value={q("status", "All")}
            onChange={(status) => param({ status })}
          />
        </div>
        <List
          items={items.filter(
            (x) =>
              (x.title + x.date + x.end)
                .toLowerCase()
                .includes(q("reason").toLowerCase()) &&
              ["All", x.status].includes(q("status", "All")),
          )}
          render={(x) =>
            x.status === "Pending" && (
              <Button
                variant="outline"
                onClick={async () =>
                  (await confirmAction("Cancel request?")) &&
                  save((d) => {
                    d.requests.find((y) => y.id === x.id)!.status = "Cancelled";
                  })
                }
              >
                Cancel
              </Button>
            )
          }
        />
      </Panel>
    </>
  );
}
export function Approvals() {
  const { db, p, r, people, save, today, name, q, param } = useWork();
  const items = db.requests.filter(
    (x) =>
      (!q("decision") || q("decision") === x.status) &&
      (!q("person") ||
        (x.title + " " + name(x.owner))
          .toLowerCase()
          .includes(q("person").toLowerCase())) &&
      p.id !== x.owner &&
      (!q("from") ||
        (!["Correction", "WFH"].includes(x.category!) &&
          x.date <= q("to") &&
          x.end! >= q("from"))) &&
      people.some((y) => y.id === x.owner) &&
      (r === "HR" ||
        db.teams.some(
          (t) =>
            t.members.includes(x.owner) && [t.manager, t.lead].includes(p.id),
        )) &&
      (r === "HR" || x.category !== "Correction"),
  );
  function decide(x: Entry, reason = "") {
    return save((d) => {
      const y = d.requests.find((a) => a.id === x.id)!;
      if (y.status !== "Pending" || y.owner === p.id)
        throw Error("Decision unavailable");
      y.status = reason ? "Declined" : "Approved";
      y.reason = reason;
      y.by = p.id;
      const correction = x.category === "Correction";
      if (correction && !reason)
        d.people.find((z) => z.id === x.owner)!.city = x.notes!;
      d.alerts.unshift(
        newEntry(p, today, x.category + " · " + y.status, {
          owner: x.owner,
          project: correction
            ? "/profile"
            : "/my-zone?tab=Leaves&kind=" + x.category,
        }),
      );
    }, "Decision recorded");
  }
  return (
    <Panel
      title="Leave, WFH and employee requests"
      action={
        <div className={row}>
          <Input
            className="w-44"
            placeholder="Person or request"
            value={q("person")}
            onChange={(e) => param({ person: e.target.value })}
          />
          <Pick
            label="Decision"
            options={{
              "": "All decisions",
              Pending: "Pending",
              Approved: "Approved",
              Declined: "Declined",
              Cancelled: "Cancelled",
            }}
            value={q("decision")}
            onChange={(decision) => param({ decision })}
          />
        </div>
      }
    >
      <List
        items={items}
        render={(x) => (
          <>
            {x.category === "Correction" ? (
              <p>
                {db.people.find((y) => y.id === x.owner)?.city} → {x.notes}
              </p>
            ) : (
              <p>
                {x.category === "WFH"
                  ? "No deduction"
                  : leave(db, x) +
                    " days · " +
                    balance(db, x.owner, x.category!).available +
                    " remaining"}{" "}
                ·{" "}
                {
                  items.filter(
                    (y) =>
                      y.owner !== x.owner &&
                      y.date <= x.end! &&
                      y.end! >= x.date &&
                      ["Pending", "Approved"].includes(y.status),
                  ).length
                }{" "}
                overlapping
              </p>
            )}
            {x.status === "Pending" &&
            permitted(db, r, "approvals", "Approve") ? (
              <>
                <Button onClick={() => decide(x)}>Approve</Button>
                <Edit
                  title="Decline"
                  fields={{ Reason: "text" }}
                  submit={(v) => decide(x, v.Reason)}
                />
              </>
            ) : (
              x.by && name(x.by)
            )}
          </>
        )}
      />
    </Panel>
  );
}
