import { useState } from "react";
import {
  eachDayOfInterval,
  format,
  startOfWeek,
  startOfMonth,
  endOfMonth,
  subMonths,
  parseISO,
  differenceInCalendarDays,
} from "date-fns";
import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Target,
  ShieldCheck,
  House,
  Building2,
} from "lucide-react";
import { Popover } from "radix-ui";
import { Button, Export, Pick, useWork } from "@/components/shared/work";
import { Menu } from "./work-ui";
import { Details, useHome } from "./shared";
import { duration, useAttendance } from "./attendance-data";
import { keyOf, offset } from "./time-data";
import { sum } from "./model";
import "./attendance-report.css";

function range(a: Date, b: Date) {
  if (keyOf(a) === keyOf(b)) return format(a, "d MMM yyyy");
  const first = format(
    a,
    a.getFullYear() !== b.getFullYear()
      ? "d MMM yyyy"
      : a.getMonth() !== b.getMonth()
        ? "d MMM"
        : "d",
  );
  return first + " – " + format(b, "d MMM yyyy");
}
export function AttendanceReport() {
  const { p } = useWork(),
    { show, log } = useHome(),
    { localToday: today, record } = useAttendance();
  const [dates, setDates] = useState<[Date, Date] | null>(null),
    [open, setOpen] = useState(false);
  const [location, place] = useState("All locations"),
    [status, filter] = useState("All statuses"),
    [missing, only] = useState(false),
    [page, jump] = useState(0);
  const [start, end] = dates ?? [startOfMonth(today), today];
  const [error, setError] = useState("");
  function choose(value: [Date, Date] | null) {
    setDates(value);
    place("All locations");
    filter("All statuses");
    only(false);
    jump(0);
    setOpen(false);
  }
  const records = eachDayOfInterval({ start, end })
    .map(record)
    .filter((x) => x.include);
  const present = records.filter((x) => x.present),
    home = present.filter((x) => x.location === "WFH").length;
  const office = present.length - home,
    percent = present.length ? Math.round((office * 100) / present.length) : 0;
  const weeks = new Map<string, typeof records>();
  for (const row of records) {
    const id = keyOf(startOfWeek(row.date, { weekStartsOn: 1 }));
    if (!weeks.has(id)) weeks.set(id, []);
    weeks.get(id)!.push(row);
  }
  const rows = records
    .filter(
      (x) =>
        (location === "All locations" || x.location === location) &&
        (status === "All statuses" || x.status === status) &&
        (!missing || x.missing),
    )
    .reverse();
  const last = Math.max(0, Math.ceil(rows.length / 5) - 1),
    current = Math.min(page, last),
    first = current * 5;
  const previous = subMonths(today, 1);
  const totals = [
    present.length +
      " / " +
      records.filter((x) => x.expected > 0 || x.present).length,
    duration(sum(records.map((x) => x.minutes))),
    duration(sum(records.map((x) => x.expected))),
    records.filter((x) => x.missing).length,
  ];
  return (
    <div className="employee-work time-page attendance-report">
      <div className="work-heading">
        <div className="work-buttons">
          <div>
            <h1>Attendance report</h1>
            <p>
              {p.id === "C1001" ? "Giri Naik · S1884" : p.name + " · " + p.id}
            </p>
          </div>
        </div>
        <div className="work-buttons">
          <Popover.Root
            open={open}
            onOpenChange={(v) => {
              setOpen(v);
              setError("");
            }}
          >
            <Popover.Trigger asChild>
              <button className="ar-range" aria-label="Report date range">
                <CalendarDays />
                {range(start, end)}
                <ChevronDown />
              </button>
            </Popover.Trigger>
            <Popover.Portal>
              <Popover.Content
                align="end"
                sideOffset={6}
                collisionPadding={10}
                className="ar-picker z-50 rounded-xl border bg-popover text-popover-foreground p-4 shadow-xl"
              >
                <form
                  className="grid gap-3 text-sm"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const data = new FormData(e.currentTarget),
                      from = parseISO(String(data.get("from"))),
                      to = parseISO(String(data.get("to")));
                    if (
                      to < from ||
                      to > today ||
                      differenceInCalendarDays(to, from) > 92
                    ) {
                      setError("Choose up to 93 days ending today or earlier.");
                      return;
                    }
                    choose([from, to]);
                  }}
                >
                  <strong>Report dates</strong>
                  <div className="flex flex-wrap gap-1">
                    {["This month", "Last month", "This week"].map(
                      (title, i) => (
                        <Button
                          key={title}
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            choose(
                              i === 0
                                ? null
                                : i === 1
                                  ? [
                                      startOfMonth(previous),
                                      endOfMonth(previous),
                                    ]
                                  : [
                                      startOfWeek(today, { weekStartsOn: 1 }),
                                      today,
                                    ],
                            )
                          }
                        >
                          {title}
                        </Button>
                      ),
                    )}
                  </div>
                  {[start, end].map((d, i) => (
                    <label
                      key={i}
                      className="flex items-center justify-between"
                    >
                      {i ? "To" : "From"}
                      <input
                        className="rounded-md border px-2 py-1"
                        type="date"
                        required
                        name={i ? "to" : "from"}
                        defaultValue={keyOf(d)}
                        max={keyOf(today)}
                      />
                    </label>
                  ))}
                  {error && <p role="alert">{error}</p>}
                  <Button>Apply dates</Button>
                </form>
              </Popover.Content>
            </Popover.Portal>
          </Popover.Root>
          <Export
            title="Attendance report"
            label="Export Excel"
            data={rows.map((x) => ({
              Date: x.key,
              Location: x.location,
              "Check-in": x.in,
              "Check-out": x.out,
              Duration: duration(x.minutes),
              Expected: duration(x.expected),
              Status: x.status,
              "Missing punch": x.missing ? "Yes" : "No",
            }))}
          />
        </div>
      </div>
      <div className="action-summary">
        {[CalendarDays, Clock3, Target, ShieldCheck].map((Icon, i) => (
          <div key={i}>
            <Icon />
            <span>
              {
                [
                  "Days present",
                  "Attendance hours",
                  "Expected hours",
                  "Missing punches",
                ][i]
              }
              <b>{totals[i]}</b>
            </span>
          </div>
        ))}
      </div>
      <div className="ar-charts">
        <section className="time-panel">
          <h2>Weekly hours</h2>
          <div className="ar-weeks" key={range(start, end)}>
            {Array.from(weeks, ([key, list]) => {
              const actual = sum(list.map((x) => x.minutes)),
                target = sum(list.map((x) => x.expected));
              return (
                <div key={key}>
                  <span>
                    {range(list[0].date, list[list.length - 1].date).slice(
                      0,
                      -5,
                    )}
                  </span>
                  <div>
                    <i
                      style={{
                        width:
                          Math.min(100, (actual * 100) / (target || 1)) + "%",
                      }}
                    />
                  </div>
                  <span>
                    <b>{duration(actual)}</b> / {duration(target)}
                  </span>
                </div>
              );
            })}
            {!weeks.size && <p>No workdays in this range.</p>}
          </div>
        </section>
        <section className="time-panel">
          <h2>Work location</h2>
          <div className="ar-locations">
            <div
              className="ar-ring"
              key={percent}
              style={{
                background: present.length
                  ? "conic-gradient(#078aff " + percent + "%,#63dfb6 0)"
                  : "var(--track)",
              }}
            >
              <div>
                <b>{present.length}</b>days
              </div>
            </div>
            <div>
              {[office, home].map((n, i) => (
                <div key={i}>
                  <i />
                  {i ? "WFH" : "Office"}
                  <small>
                    {present.length ? (i ? 100 - percent : percent) : 0}%
                  </small>
                  <b>
                    {n} {n === 1 ? "day" : "days"}
                  </b>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
      <section className="time-panel ar-table">
        <div className="time-tools">
          <h2>Daily records</h2>
          <Pick
            label="Work location"
            value={location}
            options={["All locations", "Office", "WFH"]}
            onChange={(v) => {
              place(v);
              jump(0);
            }}
          />
          <Pick
            label="Record status"
            value={status}
            options={["All statuses", ...new Set(records.map((x) => x.status))]}
            onChange={(v) => {
              filter(v);
              jump(0);
            }}
          />
          <button
            className="ar-switch"
            role="switch"
            aria-checked={missing}
            onClick={() => {
              only(!missing);
              jump(0);
            }}
          >
            <i />
            Missing punches only
          </button>
        </div>
        <div className="att-row labels">
          {[
            "Date",
            "Location",
            "Check-in",
            "Check-out",
            "Duration",
            "Status",
          ].map((x) => (
            <span key={x}>{x}</span>
          ))}
        </div>
        {rows.slice(first, first + 5).map((x) => (
          <div
            className="att-row"
            key={x.key}
            data-current={x.key === keyOf(today)}
          >
            <b>{x.day}</b>
            <span>
              {x.location === "Office" ? (
                <Building2 />
              ) : x.location === "WFH" ? (
                <House />
              ) : null}
              {x.location}
            </span>
            <span>{x.in}</span>
            <span>{x.out}</span>
            <span>{duration(x.minutes)}</span>
            <span className="work-badge" data-status={x.status}>
              {x.status}
            </span>
            <Menu
              title={x.day}
              items={{
                "View details": () =>
                  show(
                    format(x.date, "EEEE, d MMMM yyyy"),
                    <Details
                      rows={[
                        ["Location", x.location],
                        ["Check-in", x.in],
                        ["Check-out", x.out],
                        ["Duration", duration(x.minutes)],
                        ["Expected", duration(x.expected)],
                        ["Status", x.status],
                      ]}
                    />,
                  ),
                "Daily timesheet": () => log(offset(x.date)),
              }}
            />
          </div>
        ))}
        {!rows.length && <p className="m-auto p-4">No matching records</p>}
        <div className="ar-pages">
          <span>
            {rows.length ? first + 1 : 0}–{Math.min(first + 5, rows.length)} of{" "}
            {rows.length} days
          </span>
          <button
            aria-label="Previous page"
            disabled={!current}
            onClick={() => jump(current - 1)}
          >
            <ChevronLeft />
          </button>
          {Array.from({ length: last + 1 }, (_, i) => i)
            .filter(
              (i) =>
                last <= 4 || Math.abs(current - i) <= 1 || !i || i === last,
            )
            .map((i) => (
              <button
                key={i}
                aria-current={i === current ? "page" : undefined}
                onClick={() => jump(i)}
              >
                {i + 1}
              </button>
            ))}
          <button
            aria-label="Next page"
            disabled={current >= last}
            onClick={() => jump(current + 1)}
          >
            <ChevronRight />
          </button>
        </div>
      </section>
    </div>
  );
}
