import { scope } from "@/domain/model";
import { Pages } from "@/components/shared/pages";
import Link from "next/link";
import { format, parseISO, isWeekend } from "date-fns";
import {
  CalendarDays,
  ArrowUpRight,
  Clock3,
  ListChecks,
  CalendarRange,
  Wallet,
  ArrowRight,
  CircleCheck,
  Layers,
  Flag,
  ChevronRight,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  useWork,
  Panel,
  Go,
  Pick,
  choices,
  Button,
  Badge,
  row,
  between,
  muted,
} from "@/components/shared/work";
import { Entry, total, money } from "@/domain/model";
import { month } from "./personal";
import { Shift } from "./attendance/shift";

export function Employee() {
  const { p, db, own, today, q, param } = useWork();
  const { projects } = scope(db, p, "Employee");
  const hr = new Date(Date.now() + 19800000).getUTCHours();
  const m = month(db, p.id, today.slice(0, 7), today);
  const actions = db.actions.filter(own).filter((x) => x.status !== "Done");
  const pr = projects.find((x) => x.id === q("project")) ?? projects[0];
  const sprint = db.operations?.find(
    (x) =>
      x.category === "Sprint" && x.project === pr?.id && x.status === "Active",
  )?.title;
  const match = (x: Entry) =>
    !!pr && x.project === pr.id && x.sprint === sprint;
  const tasks = db.tasks.filter(match),
    goals = db.goals.filter(match),
    bugs = db.bugs.filter(match).filter((x) => x.status !== "Resolved");
  const personal = tasks.filter(own);
  const project = "/projects?project=" + encodeURIComponent(pr?.id ?? "");
  const queue = [
    ...actions,
    ...personal.filter((x) => x.status !== "Done"),
  ].sort((a, b) => a.date.localeCompare(b.date));
  const pending = db.requests.filter(
    (x) =>
      own(x) &&
      x.status === "Pending" &&
      !["Correction", "WFH"].includes(x.category!),
  );
  const logged = total(db.logs.filter((x) => own(x) && x.date === today));
  const stats = [
    {
      icon: Clock3,
      label: "Today’s timesheet",
      value: +(logged / 60).toFixed(2) + "h",
      detail: m.Missing ? m.Missing + " missing this month" : "All days logged",
      link: "/my-zone?date=" + today,
      tint: "bg-blue-500/10 text-blue-700 dark:text-blue-300",
    },
    {
      icon: ListChecks,
      label: "Open actions",
      value: actions.length,
      detail: actions.filter((x) => x.date <= today).length + " due by today",
      link: "/my-zone?tab=Action%20Items",
      tint: "bg-violet-500/10 text-violet-700 dark:text-violet-300",
    },
    {
      icon: CalendarRange,
      label: "Pending leave",
      value: pending.length,
      detail: pending.length ? "Awaiting approval" : "No requests pending",
      link: "/my-zone?tab=Leaves",
      tint: "bg-amber-500/15 text-amber-800 dark:text-amber-300",
    },
    {
      icon: Wallet,
      label: "Monthly credit",
      value: money(m.USD * 100),
      detail: m.Credit + "% allocation · " + m.Hours + "h saved",
      link: "/my-zone?tab=MRR%20Credit%20Allocation",
      tint: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    },
  ];
  return (
    <>
      <div className={between + " py-1"}>
        <div>
          <h1 className="text-[clamp(1.3rem,2vw,1.7rem)] font-semibold tracking-[-.04em]">
            Good {hr < 12 ? "morning" : hr < 17 ? "afternoon" : "evening"},{" "}
            {p.name.split(" ")[0]}
          </h1>
          <p className={muted + " mt-1"}>
            {p.job} · {p.id} · Rating {m.Rating} / 5
          </p>
        </div>
        <p className={row + " text-xs text-muted-foreground sm:text-sm"}>
          <CalendarDays className="size-4" />
          {format(parseISO(today), "EEEE, d MMMM yyyy")}
          {isWeekend(parseISO(today)) ? " · Weekend" : ""}
        </p>
      </div>
      <Shift />
      <div className={between}>
        <h2 className="text-lg font-semibold tracking-tight">My Zone</h2>
        <Button variant="link" className="px-0 text-xs sm:text-sm" asChild>
          <Link href="/my-zone?tab=Overview">
            April – March overview
            <ArrowRight />
          </Link>
        </Button>
      </div>
      <div
        data-stats=""
        className="grid grid-cols-2 gap-2 sm:gap-4 lg:grid-cols-4"
      >
        {stats.map(({ icon: Icon, label, value, detail, link, tint }) => (
          <Card
            key={label}
            className="group relative min-w-0 gap-1.5 rounded-2xl p-3 shadow-none transition-colors hover:border-blue-400 sm:p-4"
          >
            <div className={between}>
              <Icon className={"size-8 rounded-xl p-1.5 " + tint} />
              <Button
                variant="ghost"
                asChild
                className="static size-7 min-h-0! p-0 text-muted-foreground after:absolute after:inset-0 after:rounded-2xl hover:text-blue-500"
              >
                <Link href={link} aria-label={"View " + label}>
                  <ArrowUpRight className="transition-transform motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5" />
                </Link>
              </Button>
            </div>
            <p className="mt-1 text-xs font-medium sm:text-sm">{label}</p>
            <strong className="text-[clamp(1.25rem,1.95vw,1.75rem)] font-semibold leading-tight tracking-[-.035em]">
              {value}
            </strong>
            <p className={muted + " mt-auto pt-0.5"}>{detail}</p>
          </Card>
        ))}
      </div>
      <div data-priorities="" className="grid min-w-0 gap-4 lg:grid-cols-2">
        <Panel
          className="rounded-2xl sm:p-5"
          title="Today’s priorities"
          action={<Go href="/my-zone?tab=Action%20Items">Action items</Go>}
        >
          <div className="divide-y">
            <Pages items={queue} size={5} height={54} reserve={470}>
              {(x) => {
                const action = actions.includes(x),
                  Icon = action ? Flag : Layers;
                return (
                  <div
                    key={x.id}
                    className="relative flex items-center gap-3 py-3.5"
                  >
                    <Icon
                      className={
                        "size-9 shrink-0 rounded-xl p-2 " +
                        (action
                          ? "bg-violet-500/10 text-violet-500"
                          : "bg-blue-500/10 text-blue-500")
                      }
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{x.title}</p>
                      <p className={muted + " mt-1"}>
                        <span
                          className={
                            x.date < today
                              ? "text-rose-600 dark:text-rose-300"
                              : ""
                          }
                        >
                          {x.date < today ? "Overdue · " : ""}
                          {x.date === today
                            ? "Due today"
                            : format(parseISO(x.date), "d MMM")}
                        </span>{" "}
                        · {action ? "Action item" : x.amount + "h task"} ·{" "}
                        {x.status}
                      </p>
                    </div>
                    <Button
                      asChild
                      variant="ghost"
                      size="icon"
                      className="static after:absolute after:inset-0"
                    >
                      <Link
                        aria-label={"Review " + x.title}
                        href={
                          action ? stats[1].link : project + "&tab=Task%20board"
                        }
                      >
                        <ChevronRight />
                      </Link>
                    </Button>
                  </div>
                );
              }}
            </Pages>
            {!queue.length && (
              <p className={row + " py-4 text-muted-foreground"}>
                <CircleCheck className="size-5 text-emerald-500" />
                You’re caught up.
              </p>
            )}
          </div>
        </Panel>
        <Panel
          className="rounded-2xl sm:p-5"
          title="My Project Performance"
          action={pr && <Go href={project}>Open project</Go>}
        >
          {pr ? (
            <>
              <div className={between}>
                <Pick
                  label="Project"
                  value={pr.id}
                  options={choices(projects)}
                  onChange={(project) => param({ project })}
                />
                <Badge variant="secondary">
                  {sprint || "No active sprint"}
                </Badge>
              </div>
              <p className="font-medium">
                {goals.map((x) => x.title).join(", ") || "No goals assigned"}
              </p>
              {[personal, tasks].map((list, i) => {
                const done = total(list.filter((x) => x.status === "Done")),
                  hours = total(list),
                  label = i ? "Team" : "Personal";
                return (
                  <div key={label}>
                    <div className={between + " mb-2 text-xs"}>
                      <span>{label}</span>
                      <span className="text-muted-foreground">
                        {done} / {hours}h delivered
                      </span>
                    </div>
                    <Progress
                      aria-label={label + " delivery"}
                      value={hours ? (done * 100) / hours : 0}
                      className={
                        "h-2 bg-muted motion-reduce:[&>*]:transition-none " +
                        (i ? "[&>*]:bg-teal-500" : "[&>*]:bg-blue-500")
                      }
                    />
                  </div>
                );
              })}
              <div className={row}>
                <Go href={project + "&tab=Task%20board"}>Task board</Go>
                <Go href={project + "&tab=Bugs"}>
                  {bugs.length} open {bugs.length === 1 ? "bug" : "bugs"}
                </Go>
                <Go href={project + "&tab=Performance"}>Effort by category</Go>
              </div>
            </>
          ) : (
            "No active project"
          )}
        </Panel>
      </div>
    </>
  );
}
