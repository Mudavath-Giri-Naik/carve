import { useToday } from "./use-today";
import { work } from "@/domain/model";
import { useState, useEffect, useRef } from "react";
import {
  addMonths,
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameDay,
  isWeekend,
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
  House,
  CircleCheck,
} from "lucide-react";
import { useWork, Button } from "@/components/shared/work";
import { ViewTabs } from "@/components/shared/movement";
import { Details, useHome } from "./shared";
import { sum, week } from "./model";
import {
  entries,
  logged,
  description,
  dayDate,
  offset,
  keyOf,
  requests,
} from "./time-data";
import { TimeOff } from "./time-off";
import "./time.css";

const marks = {
  Worked: CircleCheck,
  "Weekend worked": CircleCheck,
  Leave: Umbrella,
  Pending: Clock3,
  Holiday: CalendarDays,
  WFH: House,
  Weekend: null,
  "Not filled": null,
};
type Kind = keyof typeof marks;
function Timesheet() {
  const { s, show, log } = useHome(),
    { db, own } = useWork();
  const today = useToday();
  const [chosen, select] = useState<Date | null>(null),
    [view, set] = useState("Calendar");
  const date = chosen ?? today,
    day = offset(date),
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
  const first = startOfWeek(date, { weekStartsOn: 1 });
  const weekTotal = sum(
    Array.from({ length: 7 }, (_, i) => logged(s, offset(first) + i)),
  );
  function status(d: Date) {
    const key = keyOf(d),
      h = logged(s, offset(d)),
      request = items.find(
        (x) =>
          x.date <= key &&
          (x.end || x.date) >= key &&
          ["Approved", "Pending"].includes(x.status),
      );
    const holiday =
      db.holidays.find((x) => x.date === key)?.title ||
      (key.endsWith("-12-25") ? "Christmas" : "");
    const approved =
      request?.status === "Approved" &&
      request.category !== "WFH" &&
      !isWeekend(d) &&
      !holiday;
    const kind: Kind = approved
      ? "Leave"
      : holiday
        ? "Holiday"
        : isWeekend(d)
          ? h
            ? "Weekend worked"
            : "Weekend"
          : request?.status === "Pending"
            ? "Pending"
            : request?.category === "WFH"
              ? "WFH"
              : h
                ? "Worked"
                : "Not filled";
    const text =
      kind === "Leave"
        ? request?.amount === 0.5
          ? "Half-day leave"
          : "Leave"
        : kind === "Holiday"
          ? holiday
          : kind;
    return { kind, h, text, amount: approved ? (request?.amount ?? 1) : 0 };
  }
  const list = useRef<HTMLDivElement>(null);
  function revealSelected() {
    const panel = list.current,
      row = panel?.querySelector<HTMLButtonElement>(
        "button[aria-pressed=true]",
      );
    if (!panel || !row) return;
    const top =
      row.getBoundingClientRect().top - panel.getBoundingClientRect().top;
    if (top < 0 || top + row.offsetHeight > panel.clientHeight)
      panel.scrollTop += top - (panel.clientHeight - row.offsetHeight) / 2;
  }
  useEffect(() => {
    if (view === "List") revealSelected();
  }, [view, date]);
  function openDay() {
    log(day, (saved) =>
      select(saved === offset(new Date()) ? null : dayDate(saved)),
    );
  }
  const selected = status(date);
  const missing = month.filter(
    (d) =>
      d < today &&
      work(db, keyOf(d)) &&
      status(d).amount !== 1 &&
      status(d).kind !== "Holiday" &&
      !logged(s, offset(d)),
  ).length;
  const leave = sum(month.map((d) => status(d).amount));
  const summary = [
    "Month logged",
    isSameDay(first, startOfWeek(today, { weekStartsOn: 1 }))
      ? "This week"
      : "Selected week",
    "Approved leave",
    "Missing timesheets",
  ].map((title, i): [string, string] => [
    title,
    [
      total + "h",
      weekTotal + "h / 40h",
      leave + (leave === 1 ? " day" : " days"),
      String(missing),
    ][i],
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
        <div>
          <h1>Timesheets</h1>
          <p>
            <time dateTime={keyOf(today)}>
              {format(today, "EEEE, d MMMM yyyy")}
            </time>
          </p>
        </div>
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
          <button className="primary" onClick={openDay}>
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
            <h2 aria-live="polite">{title}</h2>
            <button
              aria-label="Next month"
              onClick={() => select(addMonths(date, 1))}
            >
              <ChevronRight />
            </button>
            <button
              className="push"
              onClick={() => {
                select(null);
                if (view === "List" && isSameDay(today, date)) revealSelected();
              }}
            >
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
          <div
            key={title + view}
            ref={list}
            className={view === "Calendar" ? "month-days" : "month-list"}
          >
            {(view === "Calendar" ? cells : month).map((d) => {
              const { kind, text, h } = status(d),
                Icon = marks[kind],
                current = isSameDay(d, today);
              const label = [
                format(d, "d MMMM yyyy"),
                current ? "Today" : "",
                text,
                h ? h + "h" : "",
              ]
                .filter(Boolean)
                .join(" · ");
              return (
                <button
                  key={keyOf(d)}
                  data-kind={kind}
                  title={label}
                  aria-label={label}
                  aria-current={current ? "date" : undefined}
                  aria-pressed={isSameDay(d, date)}
                  data-out={d.getMonth() !== date.getMonth()}
                  onClick={() =>
                    isSameDay(d, date) ? openDay() : select(current ? null : d)
                  }
                >
                  <b>{format(d, view === "Calendar" ? "d" : "EEE, d MMM")}</b>
                  <span>
                    {Icon && <Icon aria-hidden />}
                    <small>
                      {view === "List" ? text : !h && Icon ? kind : ""}
                    </small>
                    {h ? h + "h" : ""}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="day-key">
            {(Object.keys(marks) as Kind[]).map((x) => {
              const Icon = marks[x];
              return (
                <span key={x} data-kind={x}>
                  {Icon ? <Icon aria-hidden /> : <i />}
                  {x}
                </span>
              );
            })}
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
        <section className="time-panel selected-day" key={keyOf(date)}>
          <h2 aria-live="polite">
            {isSameDay(date, today) ? "Today · " : ""}
            {format(date, "EEE, d MMM")}{" "}
            <small data-kind={selected.kind}>{selected.text}</small>
          </h2>
          <div className="log-rows">
            {rows.map((x, i) => (
              <div key={i} className="time-line">
                <NotebookText />
                {description(x)}
                <b>{x.hours}h</b>
              </div>
            ))}
            {!rows.length && <p>No time logged</p>}
          </div>
          <div className="time-line">
            Total<b>{logged(s, day)}h</b>
          </div>
          <button className="link" onClick={openDay}>
            Edit entries <ArrowRight />
          </button>
        </section>
      </div>
    </>
  );
}
export function TimePages({ page }: { page: string }) {
  return (
    <div className="employee-work time-page">
      {page === "Timesheets" ? <Timesheet /> : <TimeOff />}
    </div>
  );
}
