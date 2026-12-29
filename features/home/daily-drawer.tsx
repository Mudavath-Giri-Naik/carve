import { useRef, useState } from "react";
import { format, parseISO, startOfWeek, isWeekend } from "date-fns";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import {
  ArrowUpRight,
  CalendarDays,
  ChartNoAxesColumn,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Copy,
  LockKeyhole,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Pick } from "@/components/shared/picker";
import { useWork } from "@/components/shared/work";
import { confirmAction } from "@/components/shared/confirmation";
import { useHome } from "./shared";
import {
  projects,
  goals,
  taskData,
  categories,
  priorities,
  sum,
  type Log,
} from "./model";
import {
  entries,
  logged,
  dayDate,
  offset,
  keyOf,
  requests,
  tag,
} from "./time-data";
import { useToday } from "./use-today";
import "./daily-drawer.css";

export type DayRequest = { day: number; onSaved?: (day: number) => void };
type Draft = Log & { key: string; duration: string; dirty?: boolean };
const pad = (v: number) => String(v).padStart(2, "0");
function clock(hours: number) {
  const mins = Math.round(hours * 60);
  return pad(Math.floor(mins / 60)) + ":" + pad(mins % 60);
}
function hours(text: string) {
  const input = text.trim();
  if (/^\d{1,2}:[0-5]\d$/.test(input)) {
    const [h, m] = input.split(":").map(Number);
    return h + m / 60;
  }
  return /^\d{1,2}(\.\d{1,2})?$/.test(input) ? Number(input) : 0;
}
function valid(row: Draft) {
  const n = hours(row.duration);
  return n > 0 && n <= 24 && Number.isInteger(n * 4);
}
const iterations = (project: number) =>
  projects[project].sprints.map(
    (_, i) => "Sprint " + (projects[project].first + i),
  );
function draft(log: Log, key: string): Draft {
  const task = taskData.find((t) => t[2] === log.project && t[1] === log.title);
  return {
    ...log,
    key,
    duration: clock(log.hours),
    iteration: log.iteration ?? iterations(log.project).at(-1),
    goal: log.goal ?? task?.[3] ?? goals[log.project][0],
  };
}
function Fields({
  row,
  patch,
}: {
  row: Draft;
  patch: (data: Partial<Draft>) => void;
}) {
  const options = taskData.filter((t) => t[2] === row.project);
  const tasks = options.filter((t) => t[3] === row.goal);
  const task = tasks.find((t) => t[1] === row.title);
  const labels: Record<string, string> = Object.fromEntries(
    tasks.map((t) => [t[1], t[0] + " · " + t[1]]),
  );
  if (row.title && !task) labels[row.title] = row.title;
  labels[""] = "General work";
  function chooseProject(project: number) {
    const goal = goals[project][0];
    patch({
      project,
      iteration: iterations(project).at(-1),
      goal,
      title: taskData.find((t) => t[2] === project && t[3] === goal)?.[1] ?? "",
    });
  }
  return (
    <div className="dt-fields">
      <div className="dt-three">
        <div>
          Project
          <Pick
            label="Project"
            options={projects.map((p) => p.name)}
            value={projects[row.project].name}
            onChange={(v) =>
              chooseProject(projects.findIndex((p) => p.name === v))
            }
          />
        </div>
        <div>
          Iteration
          <Pick
            label="Iteration"
            options={iterations(row.project)}
            value={row.iteration!}
            onChange={(iteration) => patch({ iteration })}
          />
        </div>
        <div>
          Goal
          <Pick
            label="Goal"
            options={[...goals[row.project], ...options.map((t) => t[3])]}
            value={row.goal!}
            onChange={(goal) =>
              patch({
                goal,
                title: options.find((t) => t[3] === goal)?.[1] ?? "",
              })
            }
          />
        </div>
      </div>
      <div className="dt-two">
        <div>
          Task
          <Pick
            label="Task"
            options={Object.fromEntries(
              Object.entries(labels).map(([key, label]) => [
                key || "general",
                label,
              ]),
            )}
            value={row.title || "general"}
            onChange={(title) =>
              patch({ title: title === "general" ? "" : title })
            }
          />
        </div>
        <div>
          Task type
          <Pick
            label="Task type"
            value={categories[row.category]}
            options={categories}
            onChange={(v) => patch({ category: categories.indexOf(v) })}
          />
        </div>
      </div>
      <label>
        Description
        <textarea
          value={row.description ?? ""}
          placeholder="Describe your work"
          maxLength={800}
          rows={2}
          onChange={(e) => patch({ description: e.target.value })}
        />
      </label>
      <div className="dt-two">
        <label>
          Planned hours
          <span>
            <LockKeyhole />
            <input readOnly value={task ? clock(task[5]) : "—"} />
          </span>
        </label>
        <label>
          Hours spent
          <span>
            <Clock3 />
            <input
              aria-label="Hours spent"
              aria-invalid={row.dirty && !valid(row)}
              value={row.duration}
              maxLength={5}
              placeholder="HH:MM"
              onFocus={(e) => e.target.select()}
              onChange={(e) => patch({ duration: e.target.value })}
              onBlur={() => {
                if (valid(row)) patch({ duration: clock(hours(row.duration)) });
              }}
            />
          </span>
        </label>
      </div>
      {row.dirty && !valid(row) && (
        <p role="alert">Use 15-minute increments, such as 01:30 or 1.5.</p>
      )}
    </div>
  );
}

export function DailyDrawer({
  request,
  close,
}: {
  request: DayRequest | null;
  close: () => void;
}) {
  const changed = useRef(false);
  async function dismiss() {
    if (
      !changed.current ||
      (await confirmAction("Discard unsaved timesheet changes?"))
    ) {
      changed.current = false;
      close();
    }
  }
  return (
    <Sheet
      open={!!request}
      onOpenChange={(v) => {
        if (!v) void dismiss();
      }}
    >
      <SheetContent
        className="daily-sheet w-full sm:max-w-none"
        showCloseButton={false}
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          document
            .querySelector<HTMLElement>(".daily-sheet [data-slot=sheet-title]")
            ?.focus();
        }}
      >
        <MotionConfig reducedMotion="user">
          <DailyForm
            request={request}
            mark={() => {
              changed.current = true;
            }}
            close={() => {
              changed.current = false;
              close();
            }}
            dismiss={dismiss}
          />
        </MotionConfig>
      </SheetContent>
    </Sheet>
  );
}
function DailyForm({
  request,
  mark,
  close,
  dismiss,
}: {
  request: DayRequest | null;
  mark: () => void;
  close: () => void;
  dismiss: () => void;
}) {
  const { s, update } = useHome(),
    { db, own } = useWork();
  const today = useToday(),
    initial = request?.day ?? offset(today);
  const serial = useRef(0);
  const [day, setDay] = useState(initial),
    [summary, toggle] = useState(false);
  const [drafts, setDrafts] = useState<Record<number, Draft[]>>({});
  const [opened, expand] = useState<string | null>("0");

  const date = dayDate(day),
    first = offset(startOfWeek(date, { weekStartsOn: 1 }));
  const days = Array.from({ length: 7 }, (_, i) => first + i);
  const items = requests(
    db.requests.filter((x) => own(x) && x.category !== "Correction"),
    s,
  );
  function blank(d: number, key: string) {
    return draft(
      {
        day: d,
        project: s.project,
        category: 0,
        hours: 1,
        title: taskData.find((t) => t[2] === s.project)?.[1],
      },
      key,
    );
  }
  const saved = entries(s, day);
  const rows =
    drafts[day] ??
    (saved.length
      ? saved.map((l, i) => draft(l, String(i)))
      : [{ ...blank(day, "0"), duration: "" }]);
  const total = (list: Draft[]) => sum(list.map((r) => hours(r.duration)));
  const daily = total(rows);
  const weekHours = (d: number) =>
    d === day ? daily : drafts[d] ? total(drafts[d]) : logged(s, d);
  const weekly = sum(days.map(weekHours));
  const changes = { ...drafts };

  const changedDays = Object.keys(changes).map(Number);
  const invalid = changedDays.find(
    (d) => total(changes[d]) > 24 || changes[d].some((r) => !valid(r)),
  );
  function switchDay(next: number) {
    if (next !== day) {
      setDay(next);
      expand(drafts[next]?.[0]?.key ?? "0");
    }
  }
  function replace(next: Draft[]) {
    mark();
    setDrafts((old) => ({ ...old, [day]: next }));
  }
  function add(source?: Draft) {
    const key = "new" + ++serial.current;
    replace([
      ...(saved.length || drafts[day] ? rows : []),
      { ...(source ?? blank(day, key)), key, dirty: true },
    ]);
    expand(key);
  }
  function save() {
    if (invalid !== undefined || !changedDays.length) return;
    const logs: Log[] = changedDays.flatMap((d) =>
      changes[d].map((r) => ({
        day: d,
        project: r.project,
        category: r.category,
        hours: hours(r.duration),
        title: r.title,
        description: r.description,
        goal: r.goal,
        iteration: r.iteration,
      })),
    );
    const yesterday = offset(today) - 1;
    const done = changes[yesterday]
      ? [
          ...s.done.filter((x) => x !== priorities[0]),
          ...(total(changes[yesterday]) >= 8 ? [priorities[0]] : []),
        ]
      : s.done;
    update({
      logs: [...s.logs.filter((x) => !changes[x.day]), ...logs],
      hiddenDays: [...new Set([...(s.hiddenDays ?? []), ...changedDays])],
      done,
      read: done.includes(priorities[0])
        ? [...new Set([...s.read, priorities[0]])]
        : s.read,
    });
    request?.onSaved?.(day);
    close();
  }
  return (
    <>
      <div className="dt-heading dt-flex">
        <Clock3 />
        <SheetTitle tabIndex={-1}>Daily timesheet</SheetTitle>
        <button
          className="dt-outline dt-push"
          aria-expanded={summary}
          aria-label="Timesheet summary"
          onClick={() => toggle(!summary)}
        >
          <ChartNoAxesColumn />
          <span>Timesheet summary</span>
          <ArrowUpRight />
        </button>
        <button aria-label="Close timesheet" onClick={dismiss}>
          <X />
        </button>
      </div>
      <SheetDescription className="sr-only">
        Log project time and review your weekly hours. Save applies all changed
        days.
      </SheetDescription>
      <div className="dt-body">
        <div className="dt-date dt-flex">
          <button
            className="dt-outline"
            aria-label="Previous day"
            onClick={() => switchDay(day - 1)}
          >
            <ChevronLeft />
          </button>
          <label className="dt-outline">
            <CalendarDays />
            {format(date, "EEEE, d MMM yyyy")}
            <input
              aria-label="Timesheet date"
              type="date"
              value={keyOf(date)}
              onClick={(e) => {
                if (e.currentTarget.showPicker) {
                  e.preventDefault();
                  e.currentTarget.showPicker();
                }
              }}
              onChange={(e) => {
                if (e.target.value) switchDay(offset(parseISO(e.target.value)));
              }}
            />
          </label>
          <button
            className="dt-outline"
            aria-label="Next day"
            onClick={() => switchDay(day + 1)}
          >
            <ChevronRight />
          </button>
          <button
            className="dt-outline"
            onClick={() => switchDay(offset(today))}
          >
            Today
          </button>
        </div>
        <section className="dt-week">
          <div className="dt-flex">
            <h3>Weekly overview</h3>
            <strong className="dt-push">
              {weekly}h / 40h · {Math.round(weekly * 2.5)}%
            </strong>
          </div>
          <div className="dt-progress">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: Math.min(100, weekly * 2.5) + "%" }}
              transition={{ duration: 0.32 }}
            />
          </div>
          <div className="dt-days">
            {days.map((d) => {
              const n = weekHours(d),
                when = dayDate(d),
                kind = tag(when, items);
              return (
                <button
                  key={d}
                  aria-pressed={d === day}
                  aria-current={d === offset(today) ? "date" : undefined}
                  aria-label={
                    format(when, "EEEE, d MMMM yyyy") + ", " + n + " hours"
                  }
                  data-kind={
                    kind === "Leave"
                      ? "leave"
                      : n
                        ? "worked"
                        : isWeekend(when)
                          ? "weekend"
                          : ""
                  }
                  onClick={() => switchDay(d)}
                >
                  {format(when, "EEE")}
                  <b>{format(when, "d")}</b>
                  <span>{n ? n + "h" : kind === "Leave" ? "Leave" : "—"}</span>
                </button>
              );
            })}
          </div>
          {summary && (
            <motion.div
              className="dt-summary"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <h3>Weekly hours by project</h3>
              {projects.map((p, i) => (
                <div className="dt-flex" key={p.name}>
                  {p.name}
                  <strong className="dt-push">
                    {clock(
                      sum(
                        days.flatMap((d) =>
                          (d === day ? rows : (drafts[d] ?? entries(s, d)))
                            .filter((r) => r.project === i)
                            .map((r: Log) =>
                              "duration" in r
                                ? hours(String(r.duration))
                                : r.hours,
                            ),
                        ),
                      ),
                    )}
                  </strong>
                </div>
              ))}
            </motion.div>
          )}
        </section>
        <div className="dt-flex dt-subhead">
          <h3>Time entries ({rows.length})</h3>
          <button className="dt-push dt-outline" onClick={() => add()}>
            <Plus />
            Add entry
          </button>
        </div>
        <div key={day} className="dt-cards">
          {!rows.length && <p>No time entries for this day.</p>}
          <AnimatePresence initial={false}>
            {rows.map((row, i) => {
              const active = opened === row.key;
              return (
                <motion.section
                  layout="position"
                  key={row.key}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                  onAnimationComplete={(def) => {
                    if (
                      typeof def === "object" &&
                      "opacity" in def &&
                      def.opacity === 1 &&
                      active
                    )
                      document
                        .getElementById("daily-active")
                        ?.scrollIntoView({ block: "nearest" });
                  }}
                  id={active ? "daily-active" : undefined}
                >
                  <div className="dt-flex dt-row">
                    <button
                      aria-expanded={active}
                      onClick={() => expand(active ? null : row.key)}
                    >
                      <ChevronDown />
                      <span>{pad(i + 1)}</span>
                      <strong>{row.title || categories[row.category]}</strong>
                      {row.dirty && <em>Unsaved</em>}
                      {!active && (
                        <small data-time={row.duration}>
                          · {projects[row.project].name} · {row.duration}
                        </small>
                      )}
                    </button>
                    {active ? (
                      <button
                        aria-label={"Duplicate entry " + (i + 1)}
                        onClick={() => add(row)}
                      >
                        <Copy />
                      </button>
                    ) : (
                      <button
                        aria-label={"Edit entry " + (i + 1)}
                        onClick={() => expand(row.key)}
                      >
                        <Pencil />
                      </button>
                    )}
                    <button
                      aria-label={"Delete entry " + (i + 1)}
                      onClick={() => {
                        replace(rows.filter((r) => r.key !== row.key));
                        if (active) expand(null);
                      }}
                    >
                      <Trash2 />
                    </button>
                  </div>
                  <AnimatePresence initial={false}>
                    {active && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.22 }}
                        style={{ overflow: "hidden" }}
                      >
                        <Fields
                          row={row}
                          patch={(patch) => {
                            if (
                              Object.entries(patch).every(
                                ([k, v]) => row[k as keyof Draft] === v,
                              )
                            )
                              return;
                            replace(
                              rows.map((r) =>
                                r === row
                                  ? { ...row, ...patch, dirty: true }
                                  : r,
                              ),
                            );
                          }}
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.section>
              );
            })}
          </AnimatePresence>
        </div>
      </div>
      <footer className="dt-flex">
        <div className="dt-total" aria-live="polite">
          Daily total　{clock(daily)} / 08:00{" "}
          <small>
            {daily > 8
              ? clock(daily - 8) + " over target"
              : clock(8 - daily) + " remaining"}
          </small>
        </div>
        {invalid !== undefined && (
          <button className="dt-error" onClick={() => switchDay(invalid)}>
            Check {format(dayDate(invalid), "d MMM")} ·{" "}
            {total(changes[invalid]) > 24 ? "24h maximum" : "Invalid hours"}
          </button>
        )}
        <button className="dt-outline dt-push" onClick={close}>
          Cancel
        </button>
        <button
          className="dt-save"
          disabled={invalid !== undefined || !changedDays.length}
          onClick={save}
        >
          {changedDays.length > 1
            ? "Save " + changedDays.length + " days"
            : "Save timesheet"}
        </button>
      </footer>
    </>
  );
}
