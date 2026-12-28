import { useState } from "react";
import {
  CalendarDays,
  Clock3,
  MessageSquare,
  Flag,
  Circle,
  CircleCheck,
  CircleDashed,
  ArrowUpRight,
  ArrowUpDown,
  ListFilter,
  LayoutDashboard,
  List,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Pick } from "@/components/shared/picker";
import { useHome, Details } from "./shared";
import { taskData, projects, type Task } from "./model";
import { Find, Mark, Menu, projectNames, Badge } from "./work-ui";
const lanes = ["To do", "In progress", "Done"];
function TaskDetail({ task }: { task: Task }) {
  const { s, update, close } = useHome(),
    [id, title, i, goal, date, hours, priority] = task;
  const comments = s.comments?.[id] ?? [];
  return (
    <>
      <Details
        rows={[
          ["Project", projects[i].name],
          ["Goal", goal],
          ["Due", date + " Dec 2026"],
          ["Priority", priority],
          ["Estimate", hours + "h"],
        ]}
      />
      {comments.map((text, i) => (
        <p className="rounded-md bg-muted p-2 text-sm break-words" key={i}>
          {text}
        </p>
      ))}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const text = String(
            new FormData(e.currentTarget).get("comment"),
          ).trim();
          if (text) {
            update({ comments: { ...s.comments, [id]: [...comments, text] } });
            e.currentTarget.reset();
          }
        }}
      >
        <input
          required
          maxLength={300}
          name="comment"
          placeholder="Add a comment"
          aria-label="Comment"
          className="border rounded-md px-3 min-w-0 flex-1 text-sm"
        />
        <Button variant="outline">Post</Button>
      </form>
      {task[7] !== "Done" && !s.done.includes(title) && (
        <Button
          onClick={() => {
            update({
              done: [...s.done, title],
              actionStates:
                title === "Login API"
                  ? { ...s.actionStates, login: "Completed" }
                  : s.actionStates,
              read: [...s.read, title],
            });
            close();
          }}
        >
          Complete task
        </Button>
      )}
    </>
  );
}
export function TaskBoard({ embedded = false }: { embedded?: boolean }) {
  const { s, update, show } = useHome();
  const [view, layout] = useState("Board"),
    [q, search] = useState(""),
    [project, choose] = useState("All projects"),
    [period, periodSet] = useState("Current sprints"),
    [goal, setGoal] = useState("All goals"),
    [priority, filter] = useState("All priorities"),
    [order, sort] = useState("Default order"),
    [only, limit] = useState(false);
  const status = (t: Task) =>
    s.done.includes(t[1]) ? "Done" : (s.taskStates?.[t[0]] ?? t[7]);
  function move(t: Task, to: string) {
    if (t[7] === "Done") return;
    update({
      taskStates: { ...s.taskStates, [t[0]]: to },
      done: [
        ...s.done.filter((x) => x !== t[1]),
        ...(to === "Done" ? [t[1]] : []),
      ],
      read: to === "Done" ? [...s.read, t[1]] : s.read,
    });
  }
  function inspect(t: Task) {
    show(t[0] + " · " + t[1], <TaskDetail task={t} />);
  }
  const pool = taskData.filter((t, k) => {
    const p = projects[t[2]],
      current = k < 8;
    return embedded
      ? t[2] === s.project &&
          (current
            ? s.sprint === p.sprints.length - 1
            : s.sprint === p.sprints.length - 2)
      : (project === "All projects" || p.name === project) &&
          (period === "All sprints" ||
            current === (period === "Current sprints"));
  });
  const rows = pool
    .filter(
      (t) =>
        (!only || status(t) === "Done") &&
        (goal === "All goals" || goal === t[3]) &&
        (priority === "All priorities" || t[6] === priority) &&
        [...t, projects[t[2]].name]
          .join(" ")
          .toLowerCase()
          .includes(q.toLowerCase()),
    )
    .sort((a, b) =>
      order === "Due date"
        ? a[4] - b[4]
        : order === "Priority"
          ? ["High", "Medium", "Low"].indexOf(a[6]) -
            ["High", "Medium", "Low"].indexOf(b[6])
          : 0,
    );
  function options(t: Task) {
    return (
      <Menu
        title={t[0]}
        items={{
          "View details": () => inspect(t),
          ...Object.fromEntries(
            lanes
              .filter((x) => x !== status(t) && t[7] !== "Done")
              .map((x) => ["Move to " + x, () => move(t, x)]),
          ),
        }}
      />
    );
  }
  const open = taskData.filter((t) => status(t) !== "Done");
  const switcher = (
    <div className="view-toggle">
      {["Board", "List"].map((x, i) => (
        <button key={x} aria-pressed={view === x} onClick={() => layout(x)}>
          {i ? <List /> : <LayoutDashboard />}
          {x}
        </button>
      ))}
    </div>
  );
  return (
    <>
      {!embedded && (
        <div className="work-heading">
          <div>
            <h1>My Tasks</h1>
            <p>
              {open.length} open tasks across{" "}
              {new Set(open.map((t) => t[2])).size} projects
            </p>
          </div>
          {switcher}
        </div>
      )}
      <div className="work-tools">
        {embedded && switcher}
        <Find label="Search tasks" value={q} set={search} />
        {!embedded && (
          <>
            <Pick
              label="Project filter"
              value={project}
              options={projectNames}
              onChange={(v) => {
                choose(v);
                setGoal("All goals");
              }}
            />
            <Pick
              label="Sprint filter"
              value={period}
              options={["Current sprints", "Previous sprints", "All sprints"]}
              onChange={(v) => {
                periodSet(v);
                setGoal("All goals");
              }}
            />
          </>
        )}
        <Pick
          label="Goal filter"
          options={["All goals", ...new Set(pool.map((t) => t[3]))]}
          value={goal}
          onChange={setGoal}
        />
        <label className="task-filter">
          <ListFilter />
          <Pick
            label="Filter"
            options={{
              "All priorities": "Filter",
              High: "High",
              Medium: "Medium",
              Low: "Low",
            }}
            value={priority}
            onChange={filter}
          />
        </label>
        <label className="task-filter">
          <ArrowUpDown />
          <Pick
            label="Sort"
            options={{
              "Default order": "Sort",
              "Due date": "Due date",
              Priority: "Priority",
            }}
            value={order}
            onChange={sort}
          />
        </label>
        {only && (
          <button className="link" onClick={() => limit(false)}>
            Show all tasks
          </button>
        )}
      </div>
      {view === "List" ? (
        <div className="work-table">
          {rows.map((t) => (
            <div className="task-row" key={t[0]}>
              <button onClick={() => inspect(t)}>
                {t[0]} · {t[1]}
              </button>
              <span>
                <Mark i={t[2]} />
                {projects[t[2]].name}
              </span>
              <span>
                {t[4]} Dec · {t[5]}h
              </span>
              <Badge value={status(t)} />
              {options(t)}
            </div>
          ))}
          {!rows.length && <p>No matching tasks</p>}
        </div>
      ) : (
        <div className="board-grid">
          {lanes.map((lane, i) => {
            const subset = rows.filter((t) => status(t) === lane),
              Icon = [Circle, CircleDashed, CircleCheck][i];
            return (
              <div
                key={lane}
                className="lane"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const t = rows.find(
                    (t) => t[0] === e.dataTransfer.getData("text/plain"),
                  );
                  if (t) move(t, lane);
                }}
              >
                <h2>
                  <Icon />
                  {lane}
                  <small>{subset.length}</small>
                </h2>
                {subset.map((t) => (
                  <div
                    key={t[0]}
                    className="ticket"
                    draggable={t[7] !== "Done"}
                    onDragStart={(e) =>
                      e.dataTransfer.setData("text/plain", t[0])
                    }
                  >
                    <div>
                      {t[0]}
                      {i !== 2 && (
                        <span className="flag" data-level={t[6]}>
                          <Flag />
                          {t[6]}
                        </span>
                      )}
                      {options(t)}
                    </div>
                    <button onClick={() => inspect(t)}>{t[1]}</button>
                    <span>
                      <Mark i={t[2]} />
                      {projects[t[2]].name}
                    </span>
                    <div className="ticket-meta">
                      <span>
                        <CalendarDays />
                        {t[4] === 18 ? "Today" : t[4] + " Dec"}
                      </span>
                      <span>
                        <Clock3 />
                        {t[5]}h
                      </span>
                      <button
                        onClick={() => inspect(t)}
                        aria-label={"Comments on " + t[0]}
                      >
                        <MessageSquare />
                        {s.comments?.[t[0]]?.length ?? 0}
                      </button>
                    </div>
                  </div>
                ))}
                {!subset.length && <p className="quiet">No tasks</p>}
                {i === 2 && !embedded && (
                  <button
                    className="link all-done"
                    onClick={() => {
                      layout("List");
                      limit(true);
                      periodSet("All sprints");
                      search("");
                      setGoal("All goals");
                      choose("All projects");
                      filter("All priorities");
                    }}
                  >
                    View all completed <ArrowUpRight />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
