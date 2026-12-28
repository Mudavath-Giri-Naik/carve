import { useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Layers,
  CalendarDays,
  Users,
  ChevronRight,
} from "lucide-react";
import { Pick } from "@/components/shared/picker";
import { ViewTabs } from "@/components/shared/movement";
import { useHome, Meter, Details } from "./shared";
import { projects, people, stats, pct, allocations } from "./model";
import { TaskBoard } from "./task-board";
import { ActionPage } from "./action-page";
import { Mark, Find, Badge, WorkTabs } from "./work-ui";
import "./work-pages.css";
const goals = [
  [
    "Authentication flow",
    "Profile settings",
    "Dashboard layout",
    "API integration",
  ],
  ["Checkout experience", "Payment methods", "Cart summary"],
  ["Report delivery", "Dashboard filters"],
];
const shared = [
  "Release checks",
  "Accessibility audit",
  "Navigation",
  "User research",
  "Integration tests",
  "Error handling",
  "API contracts",
  "Load testing",
  "Release notes",
  "Mobile QA",
  "Telemetry",
  "Design review",
  "Search results",
  "Permissions",
  "Performance",
  "Empty states",
  "Onboarding",
  "Data export",
  "Test fixtures",
  "Regression checks",
];
function distribute(n: number, k: number, i: number) {
  return Math.floor(n / k) + (i < n % k ? 1 : 0);
}
function ProjectData({ tab }: { tab: string }) {
  const { s, show } = useHome(),
    { p, row: r, hours } = stats(s);
  const [q, search] = useState(""),
    [owner, choose] = useState("All teammates"),
    [mode, select] = useState("My goals");
  const members = people.filter((x) => x !== "You");
  const records = Array.from({ length: r[5] }, (_, i) => {
    const mine = i < r[1],
      index = mine ? i : i - r[1],
      count = mine ? r[1] : r[5] - r[1],
      finished = mine ? r[0] : r[4] - r[0];
    const open = count - finished;
    const assigned = mine ? r[3] : r[7] - r[3],
      completed = mine ? r[2] : r[6] - r[2];
    const atlas = mine && s.project === 0 && s.sprint === 2;
    const done = atlas
      ? [r[2] - 7, 3, 2, 2][i]
      : distribute(completed, count, index);
    const total = atlas
      ? [5, 3, 2, 2][i]
      : done +
        (index < open ? distribute(assigned - completed, open, index) : 0);
    const title = mine
      ? s.sprint === p.sprints.length - 1
        ? goals[s.project][index]
        : ["Onboarding", "Navigation", "Data migration", "QA review"][index]
      : shared[index];
    return {
      title: title ?? "Integration " + (i + 1),
      owner: mine ? "You" : members[index % members.length],
      done,
      total,
      due: index < open ? "22 Dec" : 16 - index + open + " Dec",
      status: done === total ? "Done" : done ? "In progress" : "To do",
    };
  });
  const rows = records.filter(
    (x) =>
      (mode === "All goals" || x.owner === "You") &&
      (owner === "All teammates" || x.owner === owner) &&
      x.title.toLowerCase().includes(q.toLowerCase()),
  );
  if (tab === "Team performance")
    return (
      <div className="work-table">
        {people.map((who, i) => (
          <div className="team-row" key={who}>
            <span>{who}</span>
            <span>{hours[i]}h</span>
            <Meter value={pct(hours[i], Math.max(...hours))} />
            <span>{pct(hours[i], p.sow)}% of SOW</span>
          </div>
        ))}
      </div>
    );
  if (tab === "Bugs")
    return (
      <div className="work-table">
        {Array.from({ length: r[13] }, (_, i) => (
          <button
            className="bug-row"
            key={i}
            onClick={() =>
              show(
                p.name + " · Bug " + (i + 1),
                <Details
                  rows={[
                    ["Owner", i < r[12] ? "You" : members[i]],
                    ["Priority", i ? "Medium" : "High"],
                    ["Status", "Open"],
                    ["Sprint", p.first + s.sprint],
                  ]}
                />,
              )
            }
          >
            <span>
              {
                [
                  "Validation error",
                  "Session expired",
                  "Missing confirmation",
                  "Mobile alignment",
                  "Retry timeout",
                ][i]
              }
            </span>
            <span>{i < r[12] ? "You" : members[i]}</span>
            <Badge value="Open" />
            <ChevronRight />
          </button>
        ))}
        {!r[13] && <p>No open bugs in this sprint.</p>}
      </div>
    );
  return (
    <>
      <div className="work-tools">
        <ViewTabs
          options={["My goals", "All goals"]}
          value={mode}
          onChange={(v) => {
            select(v);
            choose("All teammates");
          }}
        />
        <Pick
          label="Teammate"
          value={owner}
          options={["All teammates", ...people]}
          onChange={(v) => {
            choose(v);
            if (v !== "You") select("All goals");
          }}
        />
        <Find label="Search goals" value={q} set={search} />
      </div>
      <div className="work-table">
        <div className="goal-row table-head">
          {["Goal", "Owner", "Tasks", "Due date", "Status"].map((x) => (
            <span key={x}>{x}</span>
          ))}
        </div>
        {rows.map((x, i) => (
          <button
            key={i}
            className="goal-row"
            onClick={() =>
              show(
                x.title,
                <Details
                  rows={[
                    ["Project", p.name],
                    ["Owner", x.owner],
                    ["Completed tasks", x.done + " / " + x.total],
                    ["Due date", x.due],
                    ["Status", x.status],
                  ]}
                />,
              )
            }
          >
            <span>{x.title}</span>
            <span>
              <i className="person">{x.owner === "You" ? "GN" : x.owner[0]}</i>
              {x.owner}
            </span>
            <span>
              {x.done}/{x.total}
              <Meter value={pct(x.done, x.total)} />
            </span>
            <span>{x.due}</span>
            <Badge value={x.status} />
            <ChevronRight />
          </button>
        ))}
        {!rows.length && <p>No matching goals</p>}
      </div>
    </>
  );
}
function ProjectPage({ go }: { go: (label: string) => void }) {
  const { s, update, show } = useHome(),
    { p, row, completion, spent, sprints, hours } = stats(s),
    [tab, set] = useState("Goals");
  const active = s.sprint === sprints.length - 1;
  return (
    <>
      <div className="work-heading">
        <h1>My Projects</h1>
        <button className="outline-link" onClick={() => go("My Tasks")}>
          View my tasks
          <ArrowRight />
        </button>
      </div>
      <div className="project-strip">
        {projects.map((x, i) => (
          <button
            key={i}
            aria-pressed={s.project === i}
            onClick={() => update({ project: i, sprint: x.sprints.length - 1 })}
          >
            <Mark i={i} large />
            <span>
              {x.name}
              <small>{allocations[i]}% allocation</small>
            </span>
          </button>
        ))}
      </div>
      <div className="work-summary">
        <div className="project-info">
          <h2>
            <Mark i={s.project} large />
            {p.name}
          </h2>
          <Badge value={active ? "Active" : "Closed"} />
          <Pick
            label="Sprint"
            value={"Sprint " + (p.first + s.sprint)}
            options={sprints.map((_, i) => "Sprint " + (p.first + i))}
            onChange={(v) =>
              update({ sprint: Number(v.split(" ")[1]) - p.first })
            }
          />
          <span>
            <Layers />
            {active ? "Build" : "Released"}
          </span>
          <span>
            <CalendarDays />
            {active ? "4 days left" : "Finished"}
          </span>
          <button
            onClick={() =>
              show(
                "Project members",
                <Details rows={people.map((m, i) => [m, hours[i] + "h"])} />,
              )
            }
          >
            <Users />8 members{" "}
            <span className="faces">
              {people.slice(0, 3).map((x) => (
                <i className="person" key={x}>
                  {x[0]}
                </i>
              ))}
              +5
            </span>
          </button>
          <button className="link" onClick={() => go("Project Performance")}>
            View performance
            <ArrowUpRight />
          </button>
        </div>
        <div className="sprint-kpis">
          {["My goals", "My tasks", "Team progress", "SOW used"].map(
            (label, i) => {
              const v = [
                pct(row[0], row[1]),
                pct(row[2], row[3]),
                completion,
                pct(spent, p.sow),
              ][i];
              return (
                <div key={label}>
                  {label}
                  <b>{i < 2 ? row[i * 2] + "/" + row[i * 2 + 1] : v + "%"}</b>
                  <Meter value={v} />
                </div>
              );
            },
          )}
        </div>
      </div>
      <WorkTabs
        value={tab}
        set={set}
        items={{
          Goals: null,
          "Task board": null,
          "Team performance": null,
          Bugs: row[13],
        }}
      />
      {tab === "Task board" ? (
        <TaskBoard embedded key={p.name + s.sprint} />
      ) : (
        <ProjectData key={p.name + s.sprint} tab={tab} />
      )}
    </>
  );
}
export function WorkPages({
  page,
  go,
}: {
  page: string;
  go: (label: string) => void;
}) {
  return (
    <div className="employee-work">
      {page === "My Projects" ? (
        <ProjectPage go={go} />
      ) : page === "My Tasks" ? (
        <TaskBoard />
      ) : (
        <ActionPage />
      )}
    </div>
  );
}
