import { leave as leaveDays } from "@/domain/model";
import { useState, useEffect } from "react";
import {
  parse,
  addMonths,
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  parseISO,
  isWeekend,
  addMinutes,
} from "date-fns";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  ChartNoAxesColumn,
  Clock3,
  Umbrella,
  CircleAlert,
  Plus,
  NotebookText,
  Building2,
  House,
  CircleCheck,
  Trash2,
} from "lucide-react";
import { useWork, Export, Button, Pick } from "@/components/shared/work";
import { ViewTabs } from "@/components/shared/movement";
import { Details, useHome } from "./shared";
import {
  sum,
  projects,
  categories,
  demoDate,
  week,
  priorities,
  type Log,
} from "./model";
import { Attendance, TimeEntry } from "./today";
import {
  entries,
  logged,
  description,
  dayDate,
  offset,
  keyOf,
  requests,
  tag,
} from "./time-data";
import { TimeOff } from "./time-off";
import "./time.css";

function EntryEditor({ day }: { day: number }) {
  const { s, update, close } = useHome();
  const [rows, set] = useState(() => entries(s, day));
  const total = sum(rows.map((l) => l.hours));
  function patch(i: number, v: Partial<Log>) {
    set(rows.map((l, k) => (k === i ? { ...l, ...v } : l)));
  }
  return (
    <form
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (total > 24) return;
        const done =
          day === 3
            ? [
                ...s.done.filter((t) => t !== priorities[0]),
                ...(total >= 8 ? [priorities[0]] : []),
              ]
            : s.done;
        update({
          hiddenDays: [...new Set([...(s.hiddenDays ?? []), day])],
          logs: [...s.logs.filter((l) => l.day !== day), ...rows],
          done,
        });
        close();
      }}
    >
      {rows.map((l, i) => (
        <div key={i} className="grid gap-2 border rounded-lg p-3">
          <div className="flex gap-2">
            <input
              aria-label="Description"
              className="border rounded-md min-w-0 flex-1 px-2"
              placeholder="Description"
              maxLength={70}
              value={l.title ?? ""}
              onChange={(e) => patch(i, { title: e.target.value })}
            />
            <Button
              type="button"
              variant="ghost"
              aria-label="Remove entry"
              onClick={() => set(rows.filter((_, j) => i !== j))}
            >
              <Trash2 />
            </Button>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Pick
              label="Project"
              options={projects.map((p) => p.name)}
              value={projects[l.project].name}
              onChange={(v) =>
                patch(i, { project: projects.findIndex((p) => p.name === v) })
              }
            />
            <Pick
              label="Category"
              options={categories}
              value={categories[l.category]}
              onChange={(v) => patch(i, { category: categories.indexOf(v) })}
            />
            <input
              type="number"
              required
              aria-label="Hours"
              min=".25"
              step=".25"
              max="24"
              className="w-20 border rounded-md px-2 h-9"
              value={l.hours || ""}
              onChange={(e) => patch(i, { hours: Number(e.target.value) })}
            />
          </div>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        onClick={() =>
          set([...rows, { day, category: 0, hours: 1, project: s.project }])
        }
      >
        Add entry
      </Button>
      <span>
        {total}h total {total > 24 && "· Maximum 24h per day"}
      </span>
      <Button disabled={total > 24}>Save entries</Button>
    </form>
  );
}

function Timesheet() {
  const { s, show } = useHome(),
    { db, own } = useWork();
  const [date, select] = useState(() => parseISO(demoDate)),
    [view, set] = useState("Calendar");
  const day = offset(date),
    rows = entries(s, day),
    start = startOfMonth(date),
    end = endOfMonth(date);
  const items = requests(
    db.requests.filter((x) => own(x) && x.category !== "Correction"),
    s,
  );
  const cells = eachDayOfInterval({
    start: startOfWeek(start, { weekStartsOn: 1 }),
    end: endOfWeek(end, { weekStartsOn: 1 }),
  });
  const month = eachDayOfInterval({ start, end }),
    logs = month.flatMap((d) => entries(s, offset(d))),
    total = sum(logs.map((l) => l.hours));
  const weekTotal = sum(week.map((_, i) => logged(s, i)));
  const missing = month.filter(
    (d) =>
      offset(d) >= -13 &&
      offset(d) < 4 &&
      !["Christmas", "Weekend", "Leave"].includes(tag(d, items)) &&
      !logged(s, offset(d)),
  ).length;
  const leave = sum(
    items
      .filter((x) => x.status === "Approved")
      .map((x) => leaveDays(db, x, format(date, "yyyy-MM"))),
  );
  const summary = [
    "Month logged",
    "This week",
    "Approved leave",
    "Missing timesheets",
  ].map((title, i): [string, string] => [
    title,
    [total + "h", weekTotal + "h / 40h", leave + " days", String(missing)][i],
  ]);
  const breakdown = ["Development", "Testing", "Meetings", "Other"].map(
    (title, i) => ({
      title,
      color: ["#079bfd", "#17cd91", "#ffba22", "#a77afa"][i],
      hours: sum(
        logs
          .filter(
            (l) =>
              ([0, 2, 3].indexOf(l.category === 1 ? 2 : l.category) === -1
                ? 3
                : [0, 2, 3].indexOf(l.category === 1 ? 2 : l.category)) === i,
          )
          .map((l) => l.hours),
      ),
    }),
  );
  let cursor = 0;
  const gradient = breakdown
    .map((x) => {
      const from = cursor;
      cursor += (x.hours / (total || 1)) * 100;
      return x.color + " " + from + "% " + cursor + "%";
    })
    .join(",");
  const title = format(date, "MMMM yyyy");
  return (
    <>
      <div className="work-heading">
        <h1>Timesheets</h1>
        <div className="work-buttons">
          <Button
            variant="outline"
            onClick={() =>
              show(
                title + " · Summary",
                <Details
                  rows={[
                    ...summary,
                    ...breakdown.map((x): [string, string] => [
                      x.title,
                      x.hours + "h",
                    ]),
                  ]}
                />,
              )
            }
          >
            <ChartNoAxesColumn />
            Timesheet summary
          </Button>
          <button
            className="primary"
            onClick={() =>
              show(
                "Log time · " + format(date, "d MMM"),
                <TimeEntry day={day} />,
              )
            }
          >
            <Plus />
            Log time
          </button>
        </div>
      </div>
      <div className="action-summary">
        {[CalendarDays, Clock3, Umbrella, CircleAlert].map((Icon, i) => (
          <div key={i}>
            <Icon />
            <span>
              {summary[i][0]}
              <b>
                {i === 1 ? (
                  <>
                    <span>{weekTotal}h</span> / 40h
                  </>
                ) : (
                  summary[i][1]
                )}
              </b>
            </span>
          </div>
        ))}
      </div>
      <div className="time-grid">
        <section className="time-panel month-panel">
          <div className="time-tools">
            <button
              aria-label="Previous month"
              onClick={() => select(addMonths(date, -1))}
            >
              <ChevronLeft />
            </button>
            <h2>{title}</h2>
            <button
              aria-label="Next month"
              onClick={() => select(addMonths(date, 1))}
            >
              <ChevronRight />
            </button>
            <button className="push" onClick={() => select(parseISO(demoDate))}>
              Today
            </button>
            <ViewTabs
              options={["Calendar", "List"]}
              value={view}
              onChange={set}
            />
          </div>
          {view === "Calendar" && (
            <div className="daynames">
              {[...week, "Sat", "Sun"].map((x) => (
                <span key={x}>{x}</span>
              ))}
            </div>
          )}
          <div className={view === "Calendar" ? "month-days" : "month-list"}>
            {(view === "Calendar" ? cells : month).map((d) => {
              const h = logged(s, offset(d)),
                kind = tag(d, items),
                label = h ? h + "h" : kind === "Weekend" ? "" : kind;
              return (
                <button
                  key={keyOf(d)}
                  aria-label={format(d, "d MMMM yyyy") + " " + label}
                  aria-pressed={keyOf(d) === keyOf(date)}
                  data-out={d.getMonth() !== date.getMonth()}
                  data-kind={
                    h ? (isWeekend(d) ? "Weekend worked" : "Worked") : kind
                  }
                  onClick={() => select(d)}
                >
                  <b>{format(d, view === "Calendar" ? "d" : "EEE, d MMM")}</b>
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
          <div className="day-key">
            {[
              "Worked",
              "Weekend worked",
              "Leave",
              "Pending",
              "Holiday",
              "Weekend",
              "Not filled",
            ].map((x) => (
              <span key={x}>
                <i data-kind={x === "Holiday" ? "Christmas" : x} />
                {x}
              </span>
            ))}
          </div>
        </section>
        <section className="time-panel">
          <h2>Task breakdown</h2>
          <div className="donut-flex">
            <div
              className="time-donut"
              style={{
                background: total
                  ? "conic-gradient(" + gradient + ")"
                  : "var(--track)",
              }}
            >
              <b>{total}h</b>
            </div>
            <div>
              {breakdown.map((x) => (
                <div className="time-line" key={x.title}>
                  <i style={{ background: x.color }} />
                  {x.title}
                  <b>{x.hours}h</b>
                </div>
              ))}
            </div>
          </div>
        </section>
        <section className="time-panel">
          <h2>{format(date, "EEE, d MMM")}</h2>
          <div className="log-rows">
            {rows.map((x, i) => (
              <div key={i} className="time-line">
                <NotebookText />
                {description(x)}
                <b>{x.hours}h</b>
              </div>
            ))}
            {!rows.length && <p>{tag(date, items) || "No time logged"}</p>}
          </div>
          <div className="time-line">
            Total<b>{logged(s, day)}h</b>
          </div>
          <button
            className="link"
            onClick={() =>
              show(
                "Edit entries · " + format(date, "d MMM"),
                <EntryEditor day={day} />,
              )
            }
          >
            Edit entries <ArrowRight />
          </button>
        </section>
      </div>
    </>
  );
}
const duration = (m: number) =>
  Math.floor(m / 60) + "h" + (m % 60 ? " " + (m % 60) + "m" : "");
function AttendancePage({ go }: { go: (page: string) => void }) {
  const { s } = useHome(),
    { db, own } = useWork();
  const [weekIndex, shift] = useState(0),
    [filter, choose] = useState("All statuses"),
    [now, tick] = useState(Date.now);
  useEffect(() => {
    if (!s.start || s.end) return;
    const id = setInterval(() => tick(Date.now()), 10000);
    return () => clearInterval(id);
  }, [s.start, s.end]);
  const items = requests(
    db.requests.filter((x) => own(x) && x.category !== "Correction"),
    s,
  );
  const rows = week.map((label, i) => {
    const d = dayDate(i + weekIndex * 7),
      today = keyOf(d) === demoDate,
      kind = tag(d, items),
      off =
        today && s.day !== "Working"
          ? s.day
          : ["Leave", "Christmas"].includes(kind)
            ? kind
            : "";
    const mins = off
      ? 0
      : today
        ? s.start
          ? Math.max(0, Math.floor(((s.end ?? now) - s.start) / 60000))
          : 0
        : [480, 540, 480, 420, 480][i];
    const start = today
      ? s.checkIn
      : ["9:15 AM", "9:00 AM", "9:00 AM", "9:30 AM", "9:15 AM"][i];
    const checked = !(today && !s.start) && !off;
    const status =
      off ||
      (today && !s.start
        ? "Not checked in"
        : today && !s.end
          ? "Working"
          : mins < 480
            ? "Short day"
            : "Complete");
    return {
      day: format(d, "EEE d MMM"),
      label,
      location: checked ? (kind === "WFH" ? "WFH" : "Office") : "—",
      in: checked ? start : "—",
      out:
        checked && (!today || s.end)
          ? format(addMinutes(parse(start, "h:mm a", d), mins), "h:mm a")
          : "—",
      minutes: mins,
      status,
    };
  });
  const history = rows
    .filter((x) => filter === "All statuses" || filter === x.status)
    .reverse();
  const max = Math.max(600, ...rows.map((x) => x.minutes)),
    title =
      format(dayDate(weekIndex * 7), "d MMM") +
      " – " +
      format(dayDate(weekIndex * 7 + 6), "d MMM yyyy");
  return (
    <>
      <div className="work-heading">
        <div>
          <h1>Attendance</h1>
          <p>Friday, 18 December 2026</p>
        </div>
        <Export
          label="Export Excel"
          title="Attendance"
          data={history.map((x) => ({
            Day: x.day,
            Location: x.location,
            CheckIn: x.in,
            CheckOut: x.out,
            Duration: duration(x.minutes),
            Status: x.status,
          }))}
        />
      </div>
      <div className="att-pair">
        <Attendance full />
        <section className="time-panel">
          <h2>
            {weekIndex ? title : "This week"}
            <span className="push">
              {duration(sum(rows.map((x) => x.minutes)))} / 40h
            </span>
          </h2>
          <div className="att-bars">
            <i style={{ bottom: (480 / max) * 100 + "%" }} />
            {rows.map((x) => (
              <div
                key={x.label}
                style={{ height: (x.minutes / max) * 100 + "%" }}
              >
                <b>{duration(x.minutes)}</b>
                <span>{x.label}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
      <section className="time-panel attendance-history">
        <div className="time-tools">
          <h2>Attendance history</h2>
          <button
            className="push"
            aria-label="Previous week"
            onClick={() => shift(weekIndex - 1)}
          >
            <ChevronLeft />
          </button>
          {title}
          <button
            disabled={!weekIndex}
            aria-label="Next week"
            onClick={() => shift(weekIndex + 1)}
          >
            <ChevronRight />
          </button>
          <button onClick={() => shift(0)}>This week</button>
          <Pick
            label="Attendance status"
            value={filter}
            options={[
              "All statuses",
              "Working",
              "Short day",
              "Complete",
              "Not checked in",
              "Leave",
              "Christmas",
              "Approved leave",
              "Holiday",
            ]}
            onChange={choose}
          />
        </div>
        <div className="history-lines">
          <div className="att-row labels">
            {[
              "Day",
              "Location",
              "Check-in",
              "Check-out",
              "Duration",
              "Status",
            ].map((t) => (
              <span key={t}>{t}</span>
            ))}
          </div>
          {history.map((x) => (
            <div
              className="att-row"
              key={x.day}
              data-current={x.status === "Working"}
            >
              <b>{x.day}</b>
              <span>
                {x.location === "Office" ? <Building2 /> : <House />}
                {x.location}
              </span>
              <span>{x.in}</span>
              <span>{x.out}</span>
              <span>{duration(x.minutes)}</span>
              <span className="work-badge" data-status={x.status}>
                {x.status}
              </span>
            </div>
          ))}
          {!history.length && <p>No matching days</p>}
        </div>
        <div className="time-tools">
          <CircleCheck />
          {rows.some((x) => x.status === "Not checked in")
            ? "Missing check-in"
            : "No missing check-ins · No missing check-outs"}
          <button className="link push" onClick={() => go("Timesheets")}>
            View timesheets <ArrowRight />
          </button>
        </div>
      </section>
    </>
  );
}
export function TimePages({
  page,
  go,
}: {
  page: string;
  go: (x: string) => void;
}) {
  return (
    <div className="employee-work time-page">
      {page === "Timesheets" ? (
        <Timesheet />
      ) : page === "Attendance" ? (
        <AttendancePage go={go} />
      ) : (
        <TimeOff />
      )}
    </div>
  );
}
