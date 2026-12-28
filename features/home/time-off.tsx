import { useState } from "react";
import { format, parseISO } from "date-fns";
import {
  CalendarDays,
  Flower2,
  Umbrella,
  Layers,
  SquarePlus,
  Baby,
  Heart,
  Users,
  House,
  ChevronUp,
  ChevronDown,
} from "lucide-react";
import { useWork, Pick } from "@/components/shared/work";
import { confirmAction } from "@/components/shared/confirmation";
import { limits, LeaveForm } from "../leave";
import { days, work, type Entry } from "@/domain/model";
import { useHome, Details } from "./shared";
import { requests } from "./time-data";
import { Find, WorkTabs, Menu, Badge } from "./work-ui";
import { sum } from "./model";
const icons = [
  CalendarDays,
  Flower2,
  Umbrella,
  Layers,
  SquarePlus,
  Heart,
  Baby,
  Users,
];
const names = [
  "Annual leave",
  "Bereavement",
  "Casual leave",
  "Compensatory off",
  "Sick leave",
  "Maternity (1st & 2nd)",
  "Maternity (3rd+)",
  "Paternity",
];
const keys = Object.keys(limits);
export function TimeOff() {
  const { p, db, own, save } = useWork(),
    { s, update, show } = useHome();
  const [year, setYear] = useState("2026"),
    [expanded, expand] = useState(true),
    [month, setMonth] = useState("2026-12"),
    [status, filter] = useState("All statuses"),
    [q, search] = useState(""),
    [tab, setTab] = useState("All");
  const all = requests(
    db.requests.filter((x) => own(x) && x.category !== "Correction"),
    s,
  );
  const years = Array.from(
    new Set(["2026", "2027", ...all.map((x) => x.date.slice(0, 4))]),
  ).sort();
  const yearRows = all.filter(
    (x) => x.date.slice(0, 4) <= year && (x.end || x.date).slice(0, 4) >= year,
  );
  const duration = (x: Entry, scope = "") =>
    days(x.date, x.end ?? x.date).filter(
      (d) => d.startsWith(scope) && work(db, d),
    ).length * (x.amount ?? 1);
  const reserved = yearRows.filter(
    (x) => x.category !== "WFH" && ["Approved", "Pending"].includes(x.status),
  );
  const count = (state: string) =>
    sum(
      reserved.filter((x) => x.status === state).map((x) => duration(x, year)),
    );
  const options = Object.fromEntries(
    [
      "All months",
      ...Array.from(
        { length: 12 },
        (_, i) => year + "-" + String(i + 1).padStart(2, "0"),
      ),
    ].map((k) => [
      k,
      k === "All months" ? k : format(parseISO(k + "-01"), "MMMM yyyy"),
    ]),
  );
  const scoped = yearRows.filter(
    (x) =>
      month === "All months" ||
      (x.date.slice(0, 7) <= month && (x.end || x.date).slice(0, 7) >= month),
  );
  const wfh = scoped.filter((x) => x.category === "WFH");
  function range(x: Entry) {
    return (
      format(parseISO(x.date), "d MMM yyyy") +
      (x.end && x.end !== x.date
        ? " – " + format(parseISO(x.end), "d MMM yyyy")
        : "")
    );
  }
  const rows = scoped.filter(
    (x) =>
      (tab === "All" || (tab === "WFH") === (x.category === "WFH")) &&
      (status === "All statuses" || x.status === status) &&
      [x.title, x.date, x.end, range(x), x.category]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  async function cancel(x: Entry) {
    if (!(await confirmAction("Cancel request?"))) return;
    if (x.owner === "demo")
      update({ cancelledSamples: [...(s.cancelledSamples ?? []), x.id] });
    else
      await save((d) => {
        const item = d.requests.find((y) => y.id === x.id && y.owner === p.id);
        if (item && item.status === "Pending") item.status = "Cancelled";
      }, "Request cancelled");
  }
  function created(x: Entry) {
    setYear(x.date.slice(0, 4));
    setMonth(x.date.slice(0, 7));
    filter("All statuses");
    search("");
    setTab("All");
  }
  const extra = all.filter((x) => x.owner === "demo");
  return (
    <>
      <div className="work-heading">
        <h1>Leaves & WFH</h1>
        <div className="work-buttons">
          <LeaveForm w label="Request WFH" extra={extra} created={created} />
          <LeaveForm
            w={false}
            label="Apply leave"
            extra={extra}
            created={created}
          />
        </div>
      </div>
      <section className="time-panel balances">
        <div className="time-tools">
          <div>
            <h2>Leave balances</h2>
            <p>Available days</p>
          </div>
          <div className="push">
            <Pick
              label="Balance year"
              options={years}
              value={year}
              onChange={(v) => {
                setYear(v);
                setMonth("All months");
              }}
            />
          </div>
          <button onClick={() => expand(!expanded)} aria-expanded={expanded}>
            {expanded ? "Hide" : "Show"} details{" "}
            {expanded ? <ChevronUp /> : <ChevronDown />}
          </button>
        </div>
        <div className="balance-grid">
          {keys.slice(0, expanded ? 8 : 4).map((key, i) => {
            const Icon = icons[i],
              booked = sum(
                reserved
                  .filter((x) => x.category === key)
                  .map((x) => duration(x, year)),
              ),
              limit =
                limits[key] +
                (i
                  ? 0
                  : sum(
                      db.adjustments
                        .filter((x) => own(x) && x.date.startsWith(year))
                        .map((x) => x.amount ?? 0),
                    ));
            return (
              <button
                key={key}
                onClick={() =>
                  show(
                    names[i],
                    <Details
                      rows={[
                        ["Allowance", limit],
                        ["Approved or pending", booked],
                        ["Available", limit - booked],
                      ]}
                    />,
                  )
                }
              >
                <Icon />
                <span>
                  {names[i]}
                  <b>{limit - booked}</b>
                </span>
              </button>
            );
          })}
        </div>
        <div className="time-tools balance-foot">
          <span>
            {count("Approved")} days booked　·　{count("Pending")} pending
          </span>
          <span className="push">Christmas · 25 Dec</span>
        </div>
      </section>
      <h2>My requests</h2>
      <WorkTabs
        items={{
          All: scoped.length,
          Leaves: scoped.length - wfh.length,
          WFH: wfh.length,
        }}
        value={tab}
        set={setTab}
      />
      <div className="work-tools">
        <Find label="Search reason or date" value={q} set={search} />
        <Pick
          label="Request status"
          options={[
            "All statuses",
            "Pending",
            "Approved",
            "Declined",
            "Cancelled",
          ]}
          value={status}
          onChange={filter}
        />
        <Pick
          label="Request month"
          options={options}
          value={month}
          onChange={setMonth}
        />
      </div>
      <div className="work-table request-table">
        <div className="leave-row labels">
          {["Type", "Date", "Duration", "Reason", "Status"].map((k) => (
            <span key={k}>{k}</span>
          ))}
        </div>
        {rows.map((x) => {
          const i = keys.indexOf(x.category!),
            Icon = icons[i] ?? House,
            label = names[i] ?? "Work from home",
            n = duration(x);
          const details = () =>
            show(
              label,
              <Details
                rows={[
                  ["Date", range(x)],
                  ["Reason", x.title],
                  ["Status", x.status],
                  ["Duration", n + " days"],
                  ["Notes", x.notes || "—"],
                ]}
              />,
            );
          return (
            <div key={x.id} className="leave-row">
              <button onClick={details}>
                <Icon />
                {label}
              </button>
              <span>{range(x)}</span>
              <span>
                {n} day{n === 1 ? "" : "s"}
              </span>
              <span>{x.title}</span>
              <Badge value={x.status} />
              <Menu
                title={x.title}
                items={
                  x.status === "Pending"
                    ? {
                        "View details": details,
                        "Cancel request": () => cancel(x),
                      }
                    : { "View details": details }
                }
              />
            </div>
          );
        })}
        <p>Showing {rows.length} requests</p>
      </div>
    </>
  );
}
