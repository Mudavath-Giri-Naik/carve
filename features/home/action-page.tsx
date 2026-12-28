import { useState } from "react";
import { format, parseISO } from "date-fns";
import {
  Folder,
  Clock3,
  AlarmClock,
  CircleCheck,
  CalendarDays,
  Plus,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { Export } from "@/components/shared/work";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Pick } from "@/components/shared/picker";
import { useHome, Details } from "./shared";
import {
  actionRows,
  seedActions,
  demoDate,
  projects,
  type FollowUp,
} from "./model";
import { WorkTabs, Find, Mark, Menu, Badge, projectNames } from "./work-ui";
const groups = ["QA testing", "Code review", "Delivery", "Follow-up"];
const states = ["Open", "In progress", "Completed"];
function Editor({ row }: { row?: FollowUp }) {
  const { s, update, close } = useHome(),
    [group, set] = useState(row?.group ?? groups[0]),
    [project, choose] = useState(row?.project ?? s.project);
  return (
    <form
      className="grid gap-4 text-sm"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget),
          next = {
            id: row?.id ?? crypto.randomUUID(),
            title: String(data.get("title")).trim(),
            group,
            project,
            task: String(data.get("task")).trim(),
            date: String(data.get("date")),
          };
        const all = s.followUps ?? seedActions;
        update({
          followUps: row
            ? all.map((a) => (a.id === row.id ? next : a))
            : [next, ...all],
        });
        close();
      }}
    >
      <label>
        Action item
        <Input
          name="title"
          required
          pattern=".*\S.*"
          maxLength={100}
          defaultValue={row?.title}
        />
      </label>
      <Pick
        label="Action project"
        value={projects[project].name}
        options={projectNames.slice(1)}
        onChange={(v) => choose(projectNames.indexOf(v) - 1)}
      />
      <Pick label="Group" options={groups} value={group} onChange={set} />
      <label>
        Related task
        <Input name="task" maxLength={80} defaultValue={row?.task} />
      </label>
      <label>
        Due date
        <Input
          type="date"
          required
          name="date"
          defaultValue={row?.date ?? demoDate}
        />
      </label>
      <Button>Save action</Button>
    </form>
  );
}
export function ActionPage() {
  const { s, update, show } = useHome();
  const [tab, select] = useState("All"),
    [project, choose] = useState("All projects"),
    [group, setGroup] = useState("All groups"),
    [q, search] = useState(""),
    [sort, order] = useState("Sort by due date"),
    [page, jump] = useState(0),
    [picked, pick] = useState<string[]>([]);
  const rows = actionRows(s);
  function change(ids: string[], status: string) {
    const actionStates = { ...s.actionStates };
    for (const id of ids) actionStates[id] = status;
    const done = s.done.filter(
      (t) => !(ids.includes("qa") && t === "QA follow-up"),
    );
    if (status === "Completed" && ids.includes("qa")) done.push("QA follow-up");
    update({ actionStates, done, read: [...new Set([...s.read, ...done])] });
    pick([]);
  }
  const filtered = rows
    .filter(
      (a) =>
        (tab === "All" || a.status === tab) &&
        (group === "All groups" || a.group === group) &&
        (project === "All projects" || projects[a.project].name === project) &&
        [a.title, a.task, a.group, projects[a.project].name, "You"]
          .join(" ")
          .toLowerCase()
          .includes(q.toLowerCase()),
    )
    .sort((a, b) =>
      sort === "Title"
        ? a.title.localeCompare(b.title)
        : sort === "Latest first"
          ? b.date.localeCompare(a.date)
          : Number(a.status === "Completed") -
              Number(b.status === "Completed") ||
            (a.status === "Completed"
              ? b.date.localeCompare(a.date)
              : a.date.localeCompare(b.date)),
    );
  const last = Math.max(0, Math.ceil(filtered.length / 6) - 1),
    current = Math.min(last, page),
    visible = filtered.slice(current * 6, current * 6 + 6),
    all = visible.length > 0 && visible.every((a) => picked.includes(a.id));
  const chosen = filtered.filter((a) => picked.includes(a.id));
  function reset() {
    jump(0);
    pick([]);
  }
  const overdue = rows.filter(
    (a) => a.status !== "Completed" && a.date < demoDate,
  ).length;
  return (
    <>
      <div className="work-heading">
        <div>
          <h1>Action Items</h1>
          <p>Your assigned follow-ups and reviews</p>
          <small>Friday, 18 Dec 2026</small>
        </div>
        <div className="work-buttons">
          <Export
            title="Action items"
            label="Export Excel"
            data={(chosen.length ? chosen : filtered).map((a) => ({
              Title: a.title,
              Project: projects[a.project].name,
              Group: a.group,
              Task: a.task,
              Due: a.date,
              Status: a.status,
            }))}
          />
          <button
            className="primary"
            onClick={() => show("Add action item", <Editor />)}
          >
            <Plus />
            Add action item
          </button>
        </div>
      </div>
      <div className="action-summary">
        {[Folder, Clock3, AlarmClock, CircleCheck].map((Icon, i) => (
          <div key={i}>
            <Icon />
            <span>
              {["Open", "Due soon", "Overdue", "Completed"][i]}
              <b>
                {
                  [
                    rows.filter((a) => a.status === "Open").length,
                    rows.filter(
                      (a) =>
                        a.status !== "Completed" &&
                        a.date >= demoDate &&
                        a.date <= "2026-12-20",
                    ).length,
                    overdue,
                    rows.filter((a) => a.status === "Completed").length,
                  ][i]
                }
              </b>
            </span>
          </div>
        ))}
      </div>
      <WorkTabs
        items={Object.fromEntries(
          [...states, "All"].map((k) => [
            k,
            k === "All"
              ? rows.length
              : rows.filter((a) => a.status === k).length,
          ]),
        )}
        value={tab}
        set={(v) => {
          reset();
          select(v);
        }}
      />
      <div className="work-tools">
        <Find
          label="Search title, project, task or owner"
          value={q}
          set={(v) => {
            reset();
            search(v);
          }}
        />
        <Pick
          label="Group filter"
          options={["All groups", ...groups]}
          value={group}
          onChange={(v) => {
            reset();
            setGroup(v);
          }}
        />
        <Pick
          label="Project filter"
          options={projectNames}
          value={project}
          onChange={(v) => {
            reset();
            choose(v);
          }}
        />
        <Pick
          label="Sort actions"
          value={sort}
          options={["Sort by due date", "Latest first", "Title"]}
          onChange={(v) => {
            reset();
            order(v);
          }}
        />
      </div>
      <div className="work-table action-table">
        <div className="action-row table-head">
          <input
            aria-label="Select page"
            type="checkbox"
            checked={all}
            onChange={() => pick(all ? [] : visible.map((x) => x.id))}
          />
          {["Action item", "Project", "Group", "Due date", "Status"].map(
            (x) => (
              <span key={x}>{x}</span>
            ),
          )}
        </div>
        {visible.map((a) => {
          const done = a.status === "Completed",
            late = !done && a.date < demoDate,
            today = a.date === demoDate,
            Icon = done
              ? CircleCheck
              : late
                ? AlarmClock
                : today
                  ? Clock3
                  : CalendarDays;
          return (
            <div className="action-row" key={a.id}>
              <input
                type="checkbox"
                aria-label={"Select " + a.title}
                checked={picked.includes(a.id)}
                onChange={() =>
                  pick(
                    picked.includes(a.id)
                      ? picked.filter((x) => x !== a.id)
                      : [...picked, a.id],
                  )
                }
              />
              <button
                onClick={() =>
                  show(
                    a.title,
                    <Details
                      rows={[
                        ["Owner", "You"],
                        ["Project", projects[a.project].name],
                        ["Task", a.task || "—"],
                        ["Due date", a.date],
                        ["Status", a.status],
                      ]}
                    />,
                  )
                }
              >
                {a.title}
              </button>
              <span>
                <Mark i={a.project} />
                {projects[a.project].name}
              </span>
              <span>{a.group}</span>
              <span className={late ? "late" : today && !done ? "soon" : ""}>
                <Icon />
                {today ? "Today" : format(parseISO(a.date), "d MMM")}
              </span>
              <Badge value={a.status} />
              <Menu
                title={a.title}
                items={{
                  Edit: () => show("Edit action item", <Editor row={a} />),
                  ...Object.fromEntries(
                    states
                      .filter((t) => t !== a.status)
                      .map((t) => [t, () => change([a.id], t)]),
                  ),
                }}
              />
            </div>
          );
        })}
        {!visible.length && <p>No matching actions</p>}
        <div className="page-bar">
          {chosen.length ? (
            <button
              className="link"
              onClick={() =>
                change(
                  chosen.map((a) => a.id),
                  "Completed",
                )
              }
            >
              Complete selected ({chosen.length})
            </button>
          ) : (
            <span>
              Showing {filtered.length ? current * 6 + 1 : 0}–
              {current * 6 + visible.length} of {filtered.length}
            </span>
          )}
          <button
            aria-label="First page"
            disabled={!current}
            onClick={() => jump(0)}
          >
            <ChevronsLeft />
          </button>
          <button
            disabled={!current}
            aria-label="Previous page"
            onClick={() => jump(current - 1)}
          >
            <ChevronLeft />
          </button>
          <b>{current + 1}</b>
          <button
            aria-label="Next page"
            disabled={current === last}
            onClick={() => jump(current + 1)}
          >
            <ChevronRight />
          </button>
          <button
            aria-label="Last page"
            disabled={current === last}
            onClick={() => jump(last)}
          >
            <ChevronsRight />
          </button>
        </div>
      </div>
    </>
  );
}
