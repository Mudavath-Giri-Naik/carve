import { useEffect, useState } from "react";
import {
  CalendarDays,
  CodeXml,
  TriangleAlert,
  ChevronRight,
  CheckCircle2,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { logged, entries } from "./time-data";
import { baseline, priorities, sum, week, categories, projects } from "./model";
import { Ring, Details, useHome } from "./shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Pick } from "@/components/shared/picker";
export function TimeEntry({ day }: { day: number }) {
  const { s, update, close } = useHome();
  const [project, set] = useState(s.project),
    [cat, choose] = useState(0);
  const total = logged(s, day);
  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        const hours = Number(new FormData(e.currentTarget).get("hours"));
        const resolved = day === 3 && total + hours >= 8 ? [priorities[0]] : [];
        update({
          logs: [...s.logs, { day, project, category: cat, hours }],
          done: [...s.done, ...resolved],
          read: [...s.read, ...resolved],
        });
        close();
      }}
    >
      <Details
        rows={[
          ["Logged", total + "h"],
          ["Daily target", "8h"],
          ...entries(s, day).map((x, i): [string, string] => [
            projects[x.project].name +
              " · " +
              categories[x.category] +
              " #" +
              (i + 1),
            x.hours + "h",
          ]),
        ]}
      />
      <Pick
        label="Log project"
        value={projects[project].name}
        options={projects.map((p) => p.name)}
        onChange={(v) => set(projects.findIndex((p) => p.name === v))}
      />
      <Pick
        label="Time category"
        value={categories[cat]}
        options={categories}
        onChange={(v) => choose(categories.indexOf(v))}
      />
      {total < 24 ? (
        <>
          <label>
            Additional hours
            <Input
              required
              name="hours"
              type="number"
              min=".25"
              max={24 - total}
              step=".25"
              defaultValue={Math.min(1, 24 - total)}
            />
          </label>
          <Button>Save time</Button>
        </>
      ) : (
        <p>Day fully logged</p>
      )}
    </form>
  );
}
export function Attendance({ full = false }: { full?: boolean }) {
  const { s, update, show, close } = useHome();
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    if (!s.start || s.end) return;
    const id = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(id);
  }, [s.start, s.end]);
  const seconds = s.start
    ? Math.max(0, Math.floor(((s.end ?? now) - s.start) / 1000))
    : 0;
  const duration = (v: number) =>
    [Math.floor(v / 3600), Math.floor(v / 60) % 60, v % 60]
      .map((x) => String(x).padStart(2, "0"))
      .join(":");
  const status =
    s.day !== "Working"
      ? s.day
      : s.end
        ? "Checked out"
        : s.start
          ? "Working"
          : "Not checked in";
  function report() {
    show(
      "Attendance report",
      <>
        <Details
          rows={[
            ["18 December", status],
            ["Attendance", duration(seconds)],
            ["Target", "08:00:00"],
            ["Remaining", duration(Math.max(0, 28800 - seconds))],
            ["Mon – Thu", "32h attended"],
          ]}
        />
        <p className="text-sm text-muted-foreground">
          Preview a different attendance state. This replaces only the demo
          timer.
        </p>
        {["Not checked in", "Working", "Holiday", "Approved leave"].map((x) => (
          <Button
            key={x}
            variant="outline"
            onClick={() => {
              update({
                checkIn: "9:15 AM",
                day: x === "Not checked in" ? "Working" : x,
                start: x === "Working" ? Date.now() - 22500000 : null,
                end: null,
              });
              close();
            }}
          >
            {x}
          </Button>
        ))}
      </>,
    );
  }
  return (
    <article>
      <h3>
        {full ? "Today" : "Attendance"} <span className="status">{status}</span>
        {full && s.start && <small className="location">Office</small>}
      </h3>
      <div className="clock">
        <Ring used={seconds} total={28800} />
        <div>
          <b role="timer">{duration(seconds)}</b>
          {full && s.start && <p>Checked in at {s.checkIn}</p>}
          <div>
            {s.start && !s.end
              ? Math.floor(Math.max(0, 28800 - seconds) / 3600) +
                "h " +
                Math.floor((Math.max(0, 28800 - seconds) % 3600) / 60) +
                "m left"
              : "8h target"}
          </div>
          <div className="clock-actions">
            {s.day === "Working" && !s.end && (
              <button
                className="primary"
                onClick={() =>
                  s.start
                    ? show(
                        "Check out?",
                        <>
                          <p>
                            Save {duration(seconds)} of attendance for Friday,
                            18 December?
                          </p>
                          <Button
                            onClick={() => {
                              update({ end: Date.now() });
                              close();
                            }}
                          >
                            Confirm check out
                          </Button>
                        </>,
                      )
                    : update({ start: Date.now(), checkIn: "3:30 PM" })
                }
              >
                {s.start ? "Check out" : "Check in"}
              </button>
            )}
            <button
              className={
                !full && s.day === "Working" && !s.end
                  ? "link sr-only focus:not-sr-only"
                  : "link"
              }
              onClick={report}
            >
              Attendance report
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
export function Today() {
  const { s, action, log } = useHome(),
    values = baseline.map(
      (n, i) =>
        (s.hiddenDays?.includes(i) ? 0 : n) +
        sum(s.logs.filter((x) => x.day === i).map((x) => x.hours)),
    ),
    max = Math.max(10, ...values),
    total = sum(values);
  return (
    <div className="today">
      <Attendance />
      <article>
        <h3 title={"Timesheet · " + Math.max(0, 40 - total) + "h remaining"}>
          Weekly activity <span className="push">{total}h / 40h</span>
        </h3>
        <div className="bars">
          <div>
            {[max, max * 0.5, 0].map((n) => (
              <span key={n}>{n}h</span>
            ))}
          </div>
          {values.map((v, i) => (
            <button
              key={i}
              title={
                week[i] +
                " · " +
                v +
                "h logged · 8h target · " +
                Math.max(0, 8 - v) +
                "h remaining"
              }
              onClick={() => log(i)}
            >
              <motion.i
                initial={{ height: 0 }}
                animate={{ height: (100 * v) / max + "%" }}
              >
                <b>{v}h</b>
              </motion.i>
              <span>{week[i]}</span>
            </button>
          ))}
        </div>
      </article>
      <article id="attention">
        <h3>
          Needs attention{" "}
          <small className="pending-count">
            {priorities.filter((t) => !s.done.includes(t)).length}
          </small>
        </h3>
        <AnimatePresence>
          {priorities.map((x, i) => {
            const Icon = [CalendarDays, CodeXml, TriangleAlert][i];
            return s.done.includes(x) ? null : (
              <motion.button
                layout
                exit={{ opacity: 0 }}
                className="priority"
                key={x}
                onClick={() => action(x)}
              >
                <Icon />
                {x}
                <span className="push">
                  {["Fill now", "Open", "Review"][i]}
                </span>
                <ChevronRight />
              </motion.button>
            );
          })}
        </AnimatePresence>
        {priorities.every((x) => s.done.includes(x)) && (
          <p className="m-auto flex items-center gap-2">
            <CheckCircle2 />
            All caught up
          </p>
        )}
      </article>
    </div>
  );
}
