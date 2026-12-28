import { scope as personalScope } from "@/domain/model";
import { billing, personalAttendance } from "@/domain/ops";
import { ViewTabs } from "@/components/shared/movement";
import { Pages } from "@/components/shared/pages";
import { useRouter } from "next/navigation";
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
import { endOfMonth, parseISO, format, addMonths, isWeekend } from "date-fns";
import { Table, TableBody, TableRow, TableCell } from "@/components/ui/table";
import { Leaves } from "./leave";
import { Ring } from "./people";
export const tabs = [
  "Timesheet",
  "Leaves",
  "Action Items",
  "Resource Rating",
  "MRR Credit Allocation",
  "Overview",
];
export function Zone() {
  const { q, param, today } = useWork(),
    tab = q("tab", tabs[0]),
    m = q("month", today.slice(0, 7));
  return (
    <>
      <ViewTabs options={tabs} value={tab} base="/my-zone" />
      {tab === "Leaves" ? (
        <Leaves />
      ) : tab === tabs[2] ? (
        <Actions />
      ) : q("date") ? (
        <Day key={q("date")} date={q("date")} />
      ) : (
        <>
          <div className={row}>
            <Button
              variant="outline"
              onClick={() =>
                param({
                  month: iso(addMonths(parseISO(m + "-01"), -1)).slice(0, 7),
                })
              }
            >
              Previous
            </Button>
            <Input
              className="w-48"
              aria-label="Month"
              type="month"
              value={m}
              onChange={(e) => param({ month: e.target.value })}
            />
            <Button
              variant="outline"
              onClick={() =>
                param({
                  month: iso(addMonths(parseISO(m + "-01"), 1)).slice(0, 7),
                })
              }
            >
              Next
            </Button>
          </div>
          {tab === tabs[0] ? <Timesheet m={m} /> : <Matrix m={m} tab={tab} />}
        </>
      )}
    </>
  );
}
export function month(db: DB, id: string, m: string, today: string) {
  const dates = days(m + "-01", iso(endOfMonth(parseISO(m + "-01")))),
    mine = (x: Entry) => x.owner === id,
    logs = db.logs.filter(mine).filter((x) => x.date.startsWith(m)),
    a = personalAttendance(db, id),
    l = db.requests
      .filter(mine)
      .filter(
        (x) =>
          x.status === "Approved" &&
          !["Correction", "WFH"].includes(x.category!),
      );
  const expected = dates.filter(
      (d) =>
        d < today &&
        work(db, d) &&
        !l.some((x) => x.date <= d && x.end! >= d && x.amount !== 0.5),
    ),
    credits = db.credits
      .filter(mine)
      .filter((x) => x.date <= dates.at(-1)! && x.end! >= dates[0]);
  return {
    Month: m,
    Hours: +(total(logs) / 60).toFixed(2),
    Leave: l.reduce((s, x) => s + leave(db, x, m), 0),
    USD: credits.reduce(
      (s, x) => s + (billing(db, x.project!, m) * x.amount!) / 10000,
      0,
    ),
    Credit: total(credits),
    Rating:
      db.ratings.find(
        (x) => mine(x) && x.status === "Submitted" && x.date.startsWith(m),
      )?.amount ?? "—",
    Missing: expected.filter((d) => !logs.some((x) => x.date === d)).length,
    MissedIn: expected.filter((d) => !a.some((x) => x.date === d)).length,
    MissedOut: expected.filter((d) =>
      a.some((x) => x.date === d && x.status === "Open"),
    ).length,
  };
}
function Matrix({ m, tab }: { m: string; tab: string }) {
  const { db, p, today, own } = useWork(),
    rows = fiscal(m).map((x) => month(db, p.id, x, today)),
    a = rows.find((x) => x.Month === m)!,
    ratings = db.ratings
      .filter((x) => own(x) && x.status === "Submitted")
      .filter((x) => rows.some((y) => x.date.startsWith(y.Month)))
      .sort((a, b) => a.date.localeCompare(b.date)),
    sum = rows.reduce((s, x) => s + x.USD, 0),
    active = rows.filter((x) => x.USD).length;
  return (
    <>
      <Metrics
        items={[
          [m + " hours", a.Hours],
          ["Leave days", a.Leave],
          ["MRR · " + a.Credit + "%", money(a.USD * 100)],
          ["Rating / 5", a.Rating],
        ]}
      />
      {tab === tabs[3] && (
        <Panel title="Resource Rating">
          <p>
            Yearly average{" "}
            {ratings.length
              ? (total(ratings) / ratings.length).toFixed(2)
              : "—"}{" "}
            · Latest {ratings.at(-1)?.amount ?? "Not evaluated"} · Illustrative
            GA1 ≥ 4.5, GA2 ≥ 4, GA3 below 4
          </p>
          <List
            items={ratings
              .filter((x) => x.date.startsWith(m))
              .map((x) => ({ ...x, title: x.amount + " / 5 · " + x.title }))}
            empty={
              p.freelance
                ? "Ineligible"
                : m === today.slice(0, 7)
                  ? "Pending"
                  : "Not evaluated"
            }
          />
        </Panel>
      )}
      {tab === tabs[4] && (
        <Panel title="Annual allocation">
          <p>
            {money(sum * 100)} · {active} active months · average{" "}
            {money((sum * 100) / (active || 1))} · 100% = 1 FTE
          </p>
          {db.credits
            .filter(own)
            .filter((x) => x.date.slice(0, 7) <= m && x.end!.slice(0, 7) >= m)
            .map((x) => {
              const pr = db.projects.find((y) => y.id === x.project)!;
              return (
                <p key={x.id}>
                  {pr.name} · {x.amount}% of {money(billing(db, pr.id, m))} ·
                  SOW {pr.sow}h
                </p>
              );
            })}
        </Panel>
      )}
      <Panel
        title="April – March · Work & non-compliance"
        action={
          <Export data={rows.filter((x) => x.Month <= today.slice(0, 7))} />
        }
      >
        <Table>
          <TableBody>
            {Object.keys(a).map((k) => (
              <TableRow key={k}>
                <TableCell className="sticky left-0 bg-card font-semibold">
                  {k}
                </TableCell>
                {(() => {
                  const last = iso(addMonths(parseISO(m + "-01"), -1)).slice(
                      0,
                      7,
                    ),
                    values = rows
                      .filter((x) => x.Month <= today.slice(0, 7))
                      .map((x) => x[k as keyof typeof a])
                      .filter((x): x is number => typeof x === "number"),
                    sum = values.reduce((s, x) => s + x, 0);
                  return k === "Month" ? (
                    <>
                      <TableCell>Previous</TableCell>
                      <TableCell>Average</TableCell>
                      <TableCell>Total</TableCell>
                    </>
                  ) : (
                    <>
                      <TableCell>
                        {month(db, p.id, last, today)[k as keyof typeof a]}
                      </TableCell>
                      <TableCell>
                        {values.length ? (sum / values.length).toFixed(2) : "-"}
                      </TableCell>
                      <TableCell>
                        {["Credit", "Rating"].includes(k)
                          ? "-"
                          : sum.toFixed(2)}
                      </TableCell>
                    </>
                  );
                })()}
                {rows.map((x) => (
                  <TableCell key={x.Month}>
                    {k !== "Month" && x.Month > today.slice(0, 7)
                      ? "—"
                      : x[k as keyof typeof a]}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <p>
          Missing counts past scheduled days without a timesheet. MissedIn and
          MissedOut track attendance exceptions.
        </p>
      </Panel>
    </>
  );
}
function Timesheet({ m }: { m: string }) {
  const { db, p, today, own, param } = useWork(),
    a = month(db, p.id, m, today),
    logs = db.logs.filter(own).filter((x) => x.date.startsWith(m)),
    dates = days(m + "-01", iso(endOfMonth(parseISO(m + "-01"))));
  return (
    <>
      <Metrics
        items={[
          ["Saved hours", a.Hours],
          ["Approved leave", a.Leave],
          ["Missing entries", a.Missing],
          [
            "Non-compliance",
            a.MissedIn + " missed check-ins",
            "/my-zone?tab=Overview",
          ],
        ]}
      />
      <Panel
        className="month-grid"
        title="Choose a date to log time"
        action={<Button onClick={() => param({ date: today })}>Today</Button>}
      >
        <div className="grid grid-cols-2 gap-1 md:grid-cols-4 xl:grid-cols-7">
          {dates.map((d) => {
            const t = total(logs.filter((x) => x.date === d)),
              l = db.requests.find(
                (x) =>
                  own(x) &&
                  x.date <= d &&
                  x.end! >= d &&
                  ["Approved", "Pending"].includes(x.status),
              ),
              weekend = isWeekend(parseISO(d)),
              label = t
                ? (weekend ? "Weekend worked " : "Worked ") +
                  (t / 60).toFixed(1) +
                  "h"
                : db.holidays.find((x) => x.date === d)?.title ||
                  (l
                    ? l.status + " " + (l.category === "WFH" ? "WFH" : "leave")
                    : weekend
                      ? "Weekend"
                      : "Unfilled");
            return (
              <Button
                className="h-auto flex-col whitespace-normal py-3 text-xs"
                variant={d === today ? "default" : t ? "secondary" : "outline"}
                key={d}
                onClick={() => param({ date: d })}
              >
                {format(parseISO(d), "EEE dd")}
                <span>{label}</span>
              </Button>
            );
          })}
        </div>
      </Panel>
      <div data-week="" className={grid + " md:grid-cols-2"}>
        <Panel title="Task types · hours">
          <Ring
            data={categories.map((name) => ({
              name,
              value: +(
                total(logs.filter((x) => x.category === name)) / 60
              ).toFixed(2),
            }))}
          />
        </Panel>
        <Panel title="Weekly hours">
          {dates
            .filter((_, i) => i % 7 === 0)
            .map((d) => {
              const week = dates.filter((x) => x >= d && x < shift(d, 7));
              return (
                <p key={d}>
                  {d} · {total(logs.filter((x) => week.includes(x.date))) / 60}{" "}
                  saved / {week.filter((x) => work(db, x)).length * 8} expected
                </p>
              );
            })}
        </Panel>
      </div>
    </>
  );
}
function Day({ date }: { date: string }) {
  const router = useRouter();
  const { db, p, own, save, param } = useWork(),
    projects = personalScope(db, p, "Employee").projects,
    saved = db.logs.filter((x) => own(x) && x.date === date);
  const blank = () => ({
    ...newEntry(p, date, "", { category: "Training", status: "Saved" }),
    spent: "01:00",
  });
  const [rows, set] = useState<(Entry & { spent: string })[]>(
      saved.length
        ? saved.map((x) => ({
            ...x,
            spent:
              String(Math.floor(x.amount! / 60)).padStart(2, "0") +
              ":" +
              String(x.amount! % 60).padStart(2, "0"),
          }))
        : [blank()],
    ),
    [dirty, mark] = useState(false),
    [error, err] = useState("");
  useEffect(() => {
    function warn(e: BeforeUnloadEvent) {
      if (dirty) e.preventDefault();
    }
    function guard(e: MouseEvent) {
      const link = (e.target as Element)?.closest("a");
      if (!dirty || !link || e.metaKey || e.ctrlKey) return;
      e.preventDefault();
      e.stopPropagation();
      void confirmAction("Discard unsaved changes?").then((yes) => {
        if (yes) {
          window.removeEventListener("beforeunload", warn);
          router.push(link.pathname + link.search);
        }
      });
    }
    document.addEventListener("click", guard, true);
    window.addEventListener("beforeunload", warn);
    return () => {
      document.removeEventListener("click", guard, true);
      window.removeEventListener("beforeunload", warn);
    };
  }, [dirty, router]);
  const sum = rows.reduce((s, x) => s + minutes(x.spent), 0);
  async function go(d: string) {
    if (!dirty || (await confirmAction("Discard unsaved changes?")))
      param({ date: d, month: (d || date).slice(0, 7) });
  }
  return (
    <Panel
      title="Daily timesheet"
      action={
        <Button variant="outline" onClick={() => go("")}>
          Back to calendar
        </Button>
      }
    >
      <div className={row}>
        <Button variant="outline" onClick={() => go(shift(date, -1))}>
          Previous
        </Button>
        <Input
          className="w-44"
          type="date"
          aria-label="Day"
          value={date}
          onChange={(e) => go(e.target.value)}
        />
        <Button variant="outline" onClick={() => go(shift(date, 1))}>
          Next
        </Button>
      </div>
      <Pages items={rows} height={112} reserve={300} size={6} follow>
        {(x) => {
          function patch(v: Partial<Entry> & { spent?: string }) {
            mark(true);
            set(rows.map((y) => (x === y ? { ...x, ...v } : y)));
          }
          return (
            <div key={x.id} className={row + " border-b pb-4"}>
              <Pick
                label="Project"
                value={x.project || ""}
                options={{ "": "Non-project", ...choices(projects) }}
                onChange={(project) =>
                  patch({
                    project,
                    sprint:
                      db.operations?.find(
                        (o) =>
                          o.category === "Sprint" &&
                          o.project === project &&
                          o.status === "Active",
                      )?.title || "Sprint 12",
                    goal: "",
                    task: "",
                  })
                }
              />
              {x.project && (
                <>
                  <Pick
                    label="Iteration"
                    options={Array.from(
                      new Set([
                        "Sprint 12",
                        "Sprint 11",
                        ...(db.operations || [])
                          .filter(
                            (y) =>
                              y.category === "Sprint" &&
                              y.project === x.project,
                          )
                          .map((y) => y.title),
                      ]),
                    )}
                    value={x.sprint!}
                    onChange={(sprint) => patch({ sprint, goal: "", task: "" })}
                  />
                  <Pick
                    label="Goal"
                    value={x.goal || ""}
                    options={{
                      "": "Goal",
                      ...Object.fromEntries(
                        db.goals
                          .filter(
                            (y) =>
                              y.project === x.project && y.sprint === x.sprint,
                          )
                          .map((y) => [y.id, y.title]),
                      ),
                    }}
                    onChange={(goal) => patch({ goal, task: "" })}
                  />
                  <Pick
                    label="Task"
                    value={x.task || ""}
                    options={{
                      "": "Task",
                      ...Object.fromEntries(
                        db.tasks
                          .filter((y) => y.goal === x.goal)
                          .map((y) => [y.id, y.title]),
                      ),
                    }}
                    onChange={(task) => patch({ task })}
                  />
                </>
              )}
              <Pick
                label="Type"
                value={x.category!}
                options={categories}
                onChange={(category) => patch({ category })}
              />
              <Input
                className="max-w-xs"
                placeholder="Description"
                value={x.title}
                onChange={(e) => patch({ title: e.target.value })}
              />
              <Input
                className="w-28"
                placeholder="Planned h"
                type="number"
                value={x.planned ?? ""}
                onChange={(e) => patch({ planned: +e.target.value })}
              />
              <Input
                className="w-24"
                aria-label="Spent HH:MM"
                value={x.spent}
                onChange={(e) => patch({ spent: e.target.value })}
              />
              <Button
                variant="outline"
                onClick={async () => {
                  if (await confirmAction("Delete row?")) {
                    mark(true);
                    set(rows.filter((y) => y !== x));
                  }
                }}
              >
                Delete
              </Button>
            </div>
          );
        }}
      </Pages>
      <div className={row}>
        <Button
          variant="outline"
          onClick={() => {
            mark(true);
            set([...rows, blank()]);
          }}
        >
          Add row
        </Button>
        <Button
          onClick={async () => {
            if (
              !Number.isFinite(sum) ||
              sum > 1440 ||
              rows.some(
                (x) =>
                  !x.title.trim() || !minutes(x.spent) || (x.planned || 0) < 0,
              )
            )
              return err(
                "Enter descriptions and positive HH:MM up to 24 hours total.",
              );
            if (
              await save((d) => {
                d.logs = [
                  ...d.logs.filter((x) => !own(x) || x.date !== date),
                  ...rows.map((x) => ({ ...x, amount: minutes(x.spent) })),
                ];
              }, "Timesheet saved")
            ) {
              mark(false);
              err("");
            }
          }}
        >
          Save timesheet
        </Button>
        {sum} minutes {error}
      </div>
    </Panel>
  );
}
export function Actions() {
  const { db, p, own, r, people, projects, save, today, q, param, name } =
      useWork(),
    all = db.actions.filter(own),
    open = all.filter((x) => x.status !== "Done"),
    items = all.filter(
      (x) =>
        [
          x.title,
          x.task,
          name(x.owner),
          projects.find((y) => y.id === x.project)?.name,
        ]
          .join(" ")
          .toLowerCase()
          .includes(q("search").toLowerCase()) &&
        ["All", x.status, x.category].includes(q("filter", "All")),
    );
  function edit(x?: Entry) {
    return (
      <Edit
        title={x ? "Edit action" : "Add action"}
        fields={{
          Title: "text",
          Owner: choices(
            ["Employee", "Developer", "QA Engineer"].includes(r) ? [p] : people,
          ),
          Project: { none: "Personal", ...choices(projects) },
          "Task?": "text",
          Category: ["Follow-up", "QA verification"],
          Due: "date",
        }}
        initial={
          x
            ? {
                Title: x.title,
                Owner: x.owner,
                Project: x.project || "none",
                Due: x.date,
                Category: x.category || "Follow-up",
                "Task?": x.task || "",
              }
            : { Owner: p.id, Due: today }
        }
        submit={(v) =>
          save((d) => {
            const y = newEntry(p, v.Due, v.Title, {
              owner: v.Owner,
              project: v.Project,
              category: v.Category,
              task: v["Task?"],
            });
            if (x)
              Object.assign(
                d.actions.find((z) => z.id === x.id)!,
                { ...y, id: x.id, status: x.status },
              );
            else d.actions.unshift(y);
          })
        }
      />
    );
  }
  return (
    <>
      <Metrics
        items={[
          ["Open", open.length],
          [
            "Due soon",
            open.filter((x) => x.date >= today && x.date <= shift(today, 3))
              .length,
          ],
          ["Overdue", open.filter((x) => x.date < today).length],
          ["Completed", all.length - open.length],
        ]}
      />
      <Panel title="Action items" action={edit()}>
        <div className={row}>
          <Input
            className="max-w-xs"
            placeholder="Search actions"
            value={q("search")}
            onChange={(e) => param({ search: e.target.value })}
          />
          <Pick
            label="Filter"
            options={["All", "Open", "Done", "Follow-up", "QA verification"]}
            value={q("filter", "All")}
            onChange={(filter) => param({ filter })}
          />
          <Export
            data={items.map((x) => ({
              Title: x.title,
              Due: x.date,
              Status: x.status,
            }))}
          />
        </div>
        <List
          items={items}
          render={(x) => (
            <>
              {edit(x)}
              {x.status !== "Done" && (
                <Button
                  onClick={() =>
                    save((d) => {
                      d.actions.find((y) => y.id === x.id)!.status = "Done";
                    })
                  }
                >
                  Complete
                </Button>
              )}
            </>
          )}
        />
      </Panel>
    </>
  );
}
