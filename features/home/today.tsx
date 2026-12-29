import { useEffect, useState } from "react";
import {
  CalendarDays,
  ChartNoAxesColumn,
  Settings2,
  CodeXml,
  TriangleAlert,
  ChevronRight,
  CheckCircle2,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useToday } from "./use-today";
import { format, startOfWeek } from "date-fns";
import { logged, offset } from "./time-data";
import { priorities, sum, week } from "./model";
import { Ring, Details, useHome } from "./shared";
import { Button } from "@/components/ui/button";
function Attendance() {
  const { s, update, show, close, go } = useHome();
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
  function preview() {
    show(
      "Demo attendance",
      <>
        <Details
          rows={[
            [format(new Date(), "d MMMM"), status],
            ["Attendance", duration(seconds)],
            ["Target", "08:00:00"],
            ["Remaining", duration(Math.max(0, 28800 - seconds))],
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
        Attendance <span className="status">{status}</span>
        <button
          className="push"
          aria-label="Demo attendance"
          title="Demo attendance"
          onClick={preview}
        >
          <Settings2 />
        </button>
        <button
          className="link report-shortcut"
          aria-label="Attendance report"
          title="Attendance report"
          onClick={() => go("Attendance")}
        >
          <ChartNoAxesColumn /> Attendance report
        </button>
      </h3>
      <div className="clock">
        <Ring used={seconds} total={28800} />
        <div>
          <b role="timer">{duration(seconds)}</b>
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
                            Save {duration(seconds)} of attendance for{" "}
                            {format(new Date(), "EEEE, d MMMM")}?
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
                    : update({
                        start: Date.now(),
                        checkIn: format(new Date(), "h:mm a"),
                      })
                }
              >
                {s.start ? "Check out" : "Check in"}
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
export function Today() {
  const { s, action, log } = useHome(),
    first = offset(startOfWeek(useToday(), { weekStartsOn: 1 })),
    values = week.map((_, i) => logged(s, first + i)),
    max = Math.max(10, ...values),
    total = sum(values) + logged(s, first + 5) + logged(s, first + 6);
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
              onClick={() => log(first + i)}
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
