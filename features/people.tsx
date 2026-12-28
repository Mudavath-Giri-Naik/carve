import { roster, personalAttendance } from "@/domain/ops";
import { TeamFaces, ManagementBar } from "@/components/shared/movement";
import { ViewTabs } from "@/components/shared/movement";
import { clock as reportingDay } from "@/domain/model";
import { Pages } from "@/components/shared/pages";
import { confirmAction } from "@/components/shared/confirmation";
import { useCapacity } from "@/components/shared/pages";
import { useState, useEffect } from "react";
import {
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  SortingState,
} from "@tanstack/react-table";
import {
  Table,
  TableBody,
  TableCell,
  TableRow,
  TableHead,
  TableHeader,
} from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Calendar } from "@/components/ui/calendar";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { format, parseISO } from "date-fns";
import {
  Users,
  CalendarCheck,
  ClipboardList,
  ChartNoAxesColumn,
  CalendarDays,
} from "lucide-react";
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
} from "@/components/shared/work";
import { days, shift, iso, work, DB, total } from "@/domain/model";
import { Org } from "./account";
export function Directory({ overview = false }: { overview?: boolean } = {}) {
  const pageSize = useCapacity(
    overview ? 64 : 48,
    overview ? 670 : 370,
    overview ? 5 : 22,
  );
  const { db, q, param, name } = useWork(),
    [selected, select] = useState<string[]>([]),
    [sorting, onSortingChange] = useState<SortingState>([]);
  const data = db.people
    .filter(
      (x) =>
        x.active &&
        (!q("dept") || x.dept === q("dept")) &&
        [x.name, x.email, x.id, x.job]
          .join(" ")
          .toLowerCase()
          .includes(q("find").toLowerCase()),
    )
    .map((x) => ({
      ID: x.id,
      Name: x.name,
      Email: x.email,
      Role: x.job,
      Department: x.dept,
      Status: x.freelance ? "Freelance" : "Full-time",
    }));
  const keys = Object.keys(data[0] || {}) as (keyof (typeof data)[number])[];
  const table = useReactTable({
    initialState: { pagination: { pageIndex: 0, pageSize } },
    data,
    columns: keys.map((accessorKey) => ({ accessorKey })),
    state: { sorting },
    onSortingChange,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    autoResetPageIndex: false,
  });
  useEffect(() => {
    table.setPageSize(pageSize);
  }, [table, pageSize]);
  return (
    <Panel
      className="directory"
      title={"All Employees · " + data.length}
      action={
        <ManagementBar count={selected.length} clear={() => select([])}>
          <Export
            title="Employees"
            data={data.filter(
              (x) => !selected.length || selected.includes(x.ID),
            )}
          />
        </ManagementBar>
      }
    >
      <div className={row}>
        <Input
          placeholder="Search employees"
          aria-label="Search employees"
          className="max-w-64"
          value={q("find")}
          onChange={(e) => {
            table.firstPage();
            param({ find: e.target.value });
          }}
        />
        <Pick
          label="Department"
          options={{
            "": "All departments",
            ...Object.fromEntries(db.people.map((x) => [x.dept, x.dept])),
          }}
          value={q("dept")}
          onChange={(dept) => {
            table.firstPage();
            param({ dept });
          }}
        />
      </div>
      <Table className="max-sm:block text-[13px]">
        <TableHeader className="max-sm:hidden">
          <TableRow>
            <TableHead />
            {keys.map((k) => (
              <TableHead key={k}>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={table.getColumn(k)?.getToggleSortingHandler()}
                >
                  {overview && k === "Department" ? "Dept." : k} ↕
                </Button>
              </TableHead>
            ))}
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody className="max-sm:block">
          {table.getRowModel().rows.map(({ original: x }) => {
            const p = db.people.find((p) => p.id === x.ID)!;
            return (
              <TableRow key={x.ID} className="max-sm:grid max-sm:py-2">
                <TableCell>
                  <Checkbox
                    aria-label={"Select " + x.Name}
                    checked={selected.includes(x.ID)}
                    onCheckedChange={(yes) =>
                      select(
                        yes
                          ? [...selected, x.ID]
                          : selected.filter((id) => id !== x.ID),
                      )
                    }
                  />
                </TableCell>
                {keys.map((k) => (
                  <TableCell key={k} className="max-sm:whitespace-normal">
                    <span className="sm:hidden">{k} · </span>
                    {k === "Name" ? (
                      <span className={row}>
                        <Face name={x.Name} />
                        {x.Name}
                      </span>
                    ) : (
                      x[k]
                    )}
                  </TableCell>
                ))}
                <TableCell>
                  <Drawer title={x.Name} trigger="Details">
                    {Object.entries(x).map(([k, v]) => (
                      <p key={k}>
                        {k} · {v}
                      </p>
                    ))}
                    <p>
                      Reports to {name(p.boss)} · {p.city}
                    </p>
                    <p>
                      {p.freelance
                        ? "Contract"
                        : p.probation
                          ? "Probation"
                          : "Confirmed"}{" "}
                      · ID •••• 3402
                    </p>
                  </Drawer>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      {!data.length && "No matches. Clear the search or department."}
      <div className={row}>
        <Button
          variant="outline"
          disabled={!table.getCanPreviousPage()}
          onClick={() => table.previousPage()}
        >
          Previous
        </Button>
        {table.getState().pagination.pageIndex + 1} /{" "}
        {table.getPageCount() || 1}
        <Button
          variant="outline"
          disabled={!table.getCanNextPage()}
          onClick={() => table.nextPage()}
        >
          Next
        </Button>
      </div>
    </Panel>
  );
}
export function People() {
  const { db, p, q, param, save, today, name } = useWork(),
    tab = q("tab", "Directory"),
    people = db.people.filter((x) => x.active);
  return (
    <>
      <ViewTabs
        options={["Directory", "Hierarchy", "Assets", "Holidays", "Balances"]}
        value={tab}
        base="/people"
      />
      {tab === "Directory" ? (
        <Directory />
      ) : tab === "Hierarchy" ? (
        <Org />
      ) : tab === "Assets" ? (
        <Panel
          title="Equipment"
          action={
            <Edit
              title="Assign device"
              fields={{ Device: "text", Person: choices(people) }}
              submit={(v) =>
                save((d) => {
                  d.devices.unshift(
                    newEntry(p, today, v.Device, {
                      owner: v.Person,
                      status: "Assigned",
                    }),
                  );
                }, "Device assigned")
              }
            />
          }
        >
          <Input
            placeholder="Device or employee"
            value={q("search")}
            onChange={(e) => param({ search: e.target.value })}
          />
          <List
            items={db.devices.filter((x) =>
              (x.title + name(x.owner))
                .toLowerCase()
                .includes(q("search").toLowerCase()),
            )}
            render={(x) =>
              x.status === "Assigned" && (
                <Button
                  onClick={() =>
                    save((d) => {
                      d.devices.find((y) => y.id === x.id)!.status = "Returned";
                    })
                  }
                >
                  Return
                </Button>
              )
            }
          />
        </Panel>
      ) : tab === "Holidays" ? (
        <Panel
          title="Holidays"
          action={
            <Edit
              title="Add holiday"
              fields={{ Name: "text", Date: "date" }}
              submit={(v) =>
                save((d) => {
                  d.holidays.push(
                    newEntry(p, v.Date, v.Name, { status: "Holiday" }),
                  );
                })
              }
            />
          }
        >
          <List
            items={db.holidays}
            render={(x) => (
              <Button
                variant="outline"
                onClick={async () =>
                  (await confirmAction("Remove holiday?")) &&
                  save((d) => {
                    d.holidays = d.holidays.filter((h) => h.id !== x.id);
                  })
                }
              >
                Remove
              </Button>
            )}
          />
        </Panel>
      ) : (
        <Panel
          title="Annual leave adjustments"
          action={
            <Edit
              title="Adjust leave"
              fields={{
                Employee: choices(people),
                Days: "number",
                Reason: "text",
              }}
              submit={(v) =>
                save((d) => {
                  d.adjustments.push(
                    newEntry(p, today, v.Reason, {
                      owner: v.Employee,
                      amount: +v.Days,
                      status: v.Days + " days",
                    }),
                  );
                })
              }
            />
          }
        >
          <List items={db.adjustments} />
        </Panel>
      )}
    </>
  );
}
const colors = [
  "var(--foreground)",
  "#9199a3",
  "#8cd9bb",
  "#e6bc73",
  "#7996c4",
  "#a99aca",
];
export function Ring({
  data,
  half = false,
}: {
  data: { name: string; value: number }[];
  half?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center justify-around gap-2">
      <ChartContainer
        config={{}}
        className={
          half ? "h-32 w-40 shrink-0 device-ring" : "h-32 w-40 shrink-0"
        }
      >
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            innerRadius={half ? "79%" : 38}
            outerRadius={half ? "111%" : 57}
            cy={half ? "80%" : "50%"}
            startAngle={180}
            endAngle={half ? 0 : -180}
            paddingAngle={2}
            isAnimationActive={false}
          >
            {data.map((x, i) => (
              <Cell key={x.name} fill={colors[i % 6]} />
            ))}
          </Pie>
          <ChartTooltip content={<ChartTooltipContent />} />
          {half && (
            <text
              x="50%"
              y="77%"
              textAnchor="middle"
              fill="currentColor"
              fontSize={16}
            >
              {data.reduce((s, x) => s + x.value, 0)}
            </text>
          )}
        </PieChart>
      </ChartContainer>
      <div>
        {data.map((x, i) => (
          <p className="text-xs leading-6" key={x.name}>
            <span style={{ color: colors[i] }}>●</span> {x.name} · {x.value}
          </p>
        ))}
      </div>
    </div>
  );
}
function stats(db: DB, a: string, b: string) {
  const n = db.people.filter((x) => x.active).length,
    requests = db.requests.filter(
      (x) =>
        x.category !== "Correction" &&
        x.category !== "WFH" &&
        x.date <= b &&
        x.end! >= a,
    );
  const history = days(a, b).map((date) => {
    const row = { date, Office: 0, Remote: 0, Leave: 0, Absent: 0 };
    if (!work(db, date) || date > reportingDay()) return row;
    const shifts = roster(db, date);
    const approved = new Map(
      db.requests
        .filter(
          (x) =>
            x.status === "Approved" && x.date <= date && x.end && x.end >= date,
        )
        .map((x) => [x.owner, x]),
    );
    for (const person of db.people) {
      if (!person.active || (person.joined && person.joined > date)) continue;
      const request = approved.get(person.id);
      const timeOff =
        request && request.category !== "WFH" ? (request.amount ?? 1) : 0;
      row.Leave += timeOff;
      const shift = shifts.get(person.id);
      if (shift)
        row[
          request?.category === "WFH" || shift.title === "Remote"
            ? "Remote"
            : "Office"
        ] += 1 - timeOff;
      else row.Absent += 1 - timeOff;
    }
    return row;
  });
  const mix = ["Office", "Remote", "Absent", "Leave"].map((k) => ({
    name: k,
    value: history.reduce((s, x) => s + Number(x[k as keyof typeof x]), 0),
  }));
  const sum = mix.reduce((s, x) => s + x.value, 0),
    scores = db.ratings.filter(
      (x) => x.status === "Submitted" && x.date >= a && x.date <= b,
    );
  return {
    history,
    mix,
    values: [
      n,
      sum ? +(((mix[0].value + mix[1].value) * 100) / sum).toFixed(1) : null,
      requests.length,
      scores.length ? +((total(scores) * 2) / scores.length).toFixed(1) : null,
    ],
  };
}
export function HR() {
  const { db, q, param, today } = useWork(),
    a = q("from", shift(today, -27)),
    b = q("to", today),
    active = db.people.filter((x) => x.active),
    count = active.filter((x) => x.freelance).length,
    day = q("day", today);
  const { history, mix, values } = stats(db, a, b),
    prior = stats(db, shift(a, -history.length), shift(a, -1)).values;
  const devices = ["Laptop", "Desktop", "Tablet"].map((name) => ({
    name,
    value: db.devices.filter(
      (x) => x.status === "Assigned" && x.title.startsWith(name),
    ).length,
  }));
  return (
    <>
      <div className={between}>
        <h1 className="text-xl font-semibold">HR Dashboard</h1>
        <div className={row}>
          <Drawer
            title="Reporting period"
            trigger={
              <>
                <CalendarDays />
                {a} – {b}
              </>
            }
          >
            <Calendar
              mode="range"
              selected={{
                from: parseISO(a),
                to: a === b ? undefined : parseISO(b),
              }}
              disabled={{ after: parseISO(today) }}
              onSelect={(v) => {
                if (v?.from)
                  param({ from: iso(v.from), to: iso(v.to || v.from) });
              }}
            />
            <Button onClick={() => param({ from: "", to: "" })}>
              Trailing 28 days
            </Button>
          </Drawer>
          <Export data={history} title="Attendance" />
        </div>
      </div>
      <div className={cols}>
        {[
          "Total Employees",
          "Attendance Rate",
          "Leave Requests",
          "Average KPI",
        ].map((k, i) => {
          const Icon = [Users, CalendarCheck, ClipboardList, ChartNoAxesColumn][
              i
            ],
            delta =
              values[i] != null && prior[i] != null
                ? +(values[i]! - prior[i]!).toFixed(1)
                : null;
          return (
            <Panel key={k} className="hr-metric gap-1">
              <div className={between}>
                {k}
                <Icon className="size-8 rounded-full bg-muted p-2" />
              </div>
              <strong className="text-[26px] font-semibold">
                {values[i]?.toLocaleString() ?? "—"}
                {["", "%", "", " / 10"][i]}
              </strong>
              <div className={between}>
                <span className={muted}>
                  {delta === null
                    ? "No comparison"
                    : (delta >= 0 ? "+" : "") + delta + " vs prior period"}
                </span>
                <Go
                  href={
                    [
                      "/people",
                      "/reports?from=" + a + "&to=" + b,
                      "/approvals?from=" + a + "&to=" + b,
                      "/reports?tab=KPI&from=" + a + "&to=" + b,
                    ][i]
                  }
                >
                  View details
                </Go>
              </div>
            </Panel>
          );
        })}
      </div>
      <div data-summary="" className={grid + " lg:grid-cols-3"}>
        <Panel title="Total Employees">
          <div className="rounded-lg bg-emerald-400/15 p-3">
            Full-time{" "}
            <strong className="float-right">{active.length - count}</strong>
          </div>
          <div className="rounded-lg bg-amber-400/15 p-3">
            Freelance <strong className="float-right">{count}</strong>
          </div>
        </Panel>
        <Panel title="Attendance Mix">
          <ChartContainer config={{}} className="h-10 w-full">
            <BarChart
              layout="vertical"
              data={[Object.fromEntries(mix.map((x) => [x.name, x.value]))]}
            >
              <XAxis type="number" hide />
              <YAxis type="category" hide />
              {mix.map((x, i) => (
                <Bar
                  key={x.name}
                  dataKey={x.name}
                  stackId="a"
                  fill={colors[i]}
                  isAnimationActive={false}
                />
              ))}
              <ChartTooltip content={<ChartTooltipContent />} />
            </BarChart>
          </ChartContainer>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {mix.map((x, i) => (
              <span key={x.name}>
                <span style={{ color: colors[i] }}>●</span> {x.name} ·{" "}
                {x.value.toLocaleString()}
              </span>
            ))}
          </div>
        </Panel>
        <Panel title="Today Used Devices">
          <Ring half data={devices} />
        </Panel>
      </div>
      <div data-hr="" className={grid + " xl:grid-cols-[2fr_1fr] items-start"}>
        <div className={grid}>
          <Panel
            title="Attendance Overview"
            action={
              <Go href={"/reports?from=" + a + "&to=" + b}>See detail</Go>
            }
          >
            <div className={row}>
              {mix.map((x, i) => (
                <span key={x.name}>
                  <span style={{ color: colors[i] }}>●</span> {x.name}{" "}
                  {x.value.toLocaleString()}
                </span>
              ))}
            </div>
            <ChartContainer config={{}} className="h-48 w-full">
              <BarChart data={history.slice(-7)}>
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="date"
                  tickFormatter={(v) => format(parseISO(v), "dd MMM")}
                  axisLine={false}
                  tickLine={false}
                />
                {mix.map((x, i) => (
                  <Bar
                    key={x.name}
                    dataKey={x.name}
                    stackId="a"
                    radius={i === 2 ? [6, 6, 0, 0] : 0}
                    fill={colors[i]}
                    maxBarSize={56}
                    isAnimationActive={false}
                  />
                ))}
                <ChartTooltip content={<ChartTooltipContent />} />
              </BarChart>
            </ChartContainer>
          </Panel>
          <Directory overview />
        </div>
        <div className={grid}>
          <Panel
            title="Work Calendar"
            action={<Go href="/people?tab=Holidays">Holidays</Go>}
          >
            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: 7 }, (_, i) => shift(today, i - 2)).map(
                (d) => (
                  <Button
                    key={d}
                    className="h-14 flex-col gap-1 px-0"
                    variant={day === d ? "default" : "ghost"}
                    onClick={() => param({ day: d })}
                  >
                    {format(parseISO(d), "EEEEE")}
                    <strong>{d.slice(-2)}</strong>
                  </Button>
                ),
              )}
            </div>
            {[
              "10:30 · Hiring sync",
              "14:00 · People check-in",
              "16:15 · Equipment review",
            ].map((x) => (
              <Drawer key={x} title={x}>
                <p>{day} · Asia/Kolkata</p>
                <p>Review onboarding priorities with the People team.</p>
              </Drawer>
            ))}
          </Panel>
          <Panel title="Your Next Agenda" className="agenda">
            <strong>People team stand-up</strong>
            <p className={muted}>{day} · 10:30 – 11:00 IST</p>
            <div className={row}>
              <TeamFaces people={active.slice(1, 5)} />
            </div>
            <Drawer title="Meeting preview" trigger="Join meeting">
              Simulation · Camera and microphone off. No external connection.
            </Drawer>
          </Panel>
          <Panel title="Attendance Report">
            {values[1] ?? "—"}% attended
            <Go href={"/reports?from=" + a + "&to=" + b}>View report</Go>
          </Panel>
        </div>
      </div>
    </>
  );
}
export function Reports() {
  const { r, db, own, today, q, p } = useWork(),
    a = q("from", shift(today, -27)),
    b = q("to", today);
  if (r !== "HR")
    return (
      <Panel title="Attendance report">
        <List
          items={personalAttendance(db, p.id).map((x) => ({
            ...x,
            notes: (x.amount || 0) + " minutes",
          }))}
        />
      </Panel>
    );
  const s = stats(db, a, b),
    data =
      q("tab") === "KPI"
        ? db.ratings
            .filter(
              (x) => x.status === "Submitted" && x.date >= a && x.date <= b,
            )
            .map((x) => ({ Date: x.date, KPI: x.amount! * 2 }))
        : s.history;
  return (
    <Panel
      title={
        q("tab") === "KPI"
          ? "KPI / 10 · twice the resource rating"
          : "Attendance · employee days"
      }
      action={<Export data={data} />}
    >
      <Pages
        items={data as Record<string, string | number>[]}
        size={30}
        height={30}
        reserve={228}
      >
        {(x, i) => (
          <p key={i}>
            {Object.entries(x)
              .map(([k, v]) => k + " " + v)
              .join(" · ")}
          </p>
        )}
      </Pages>
      {!data.length && "No evaluations this period"}
    </Panel>
  );
}
