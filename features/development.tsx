import {
  useWork,
  Metrics,
  Go,
  Edit,
  Panel,
  Button,
  Drawer,
  choices,
  row,
  between,
} from "@/components/shared/work";
import { DataTable, Breakdown } from "@/components/shared/records";
import { total, Entry } from "@/domain/model";
import { records } from "@/domain/ops";
export function Developer() {
  const { db, projects, own, today, path, name, save } = useWork();
  const mine = db.tasks.filter(
      (x) => own(x) && projects.some((pr) => pr.id === x.project),
    ),
    bugs = db.bugs.filter(
      (x) => own(x) && projects.some((pr) => pr.id === x.project),
    ),
    pending = mine.filter((x) => x.status !== "Done"),
    done = mine.length - pending.length;
  const project = (x: Entry) =>
    projects.find((pr) => pr.id === x.project)?.name || "—";
  if (path === "/sprints")
    return (
      <DataTable
        title="Assigned sprints"
        rows={records(db, "Sprint")
          .filter((x) => projects.some((y) => y.id === x.project))
          .map((x) => {
            const work = db.tasks.filter(
              (t) => t.project === x.project && t.sprint === x.title,
            );
            return {
              Project: project(x),
              Sprint: x.title,
              Manager: name(x.owner),
              Date: x.date,
              Deadline: x.end!,
              Status: x.status,
              Completed:
                work.filter((y) => y.status === "Done").length +
                " / " +
                work.length,
            };
          })}
        action={(x) => (
          <Go
            href={
              "/projects?project=" +
              projects.find((pr) => pr.name === x.Project)?.id +
              "&sprint=" +
              encodeURIComponent(x.Sprint)
            }
          >
            Goals
          </Go>
        )}
      />
    );
  if (path === "/fixes")
    return (
      <DataTable
        title="Assigned defects"
        rows={bugs.map((x) => ({
          ID: x.id,
          Defect: x.title,
          Project: project(x),
          Task: db.tasks.find((t) => t.id === x.task)?.title || "—",
          Severity: x.category || "Normal",
          Tester: name(x.tester || x.by || ""),
          Status: x.status,
          Resolution: x.resolution || "—",
        }))}
        action={(row) => (
          <>
            {row.Status !== "Resolved" && row.Status !== "Verification" && (
              <Edit
                title="Update fix"
                fields={{
                  Status: ["In Progress", "Verification"],
                  Resolution: "text",
                }}
                submit={(v) =>
                  save((d) => {
                    Object.assign(
                      d.bugs.find((x) => x.id === row.ID)!,
                      { resolution: v.Resolution, status: v.Status },
                    );
                  }, "Fix updated")
                }
              />
            )}
          </>
        )}
      />
    );
  const sprint = records(db, "Sprint").find(
    (s) => s.status === "Active" && projects.some((pr) => pr.id === s.project),
  );
  const sprintTasks = mine.filter(
    (x) => sprint && x.sprint === sprint.title && x.project === sprint.project,
  );
  const goals = db.goals.filter(own);
  return (
    <>
      <div className={between}>
        <h1 className="text-xl font-semibold">Developer Dashboard</h1>
        <Go href="/projects?tab=Task%20board">My task board</Go>
      </div>
      <Metrics
        items={[
          [
            "Assigned tasks",
            mine.length,
            "/projects?tab=Task%20board",
            done + " completed",
          ],
          [
            "Open bugs",
            bugs.filter((x) => x.status !== "Resolved").length,
            "/fixes",
          ],
          ["Planned hours", total(mine), "/sprints"],
          [
            "Actual hours",
            +(
              total(
                db.logs.filter(
                  (x) => own(x) && mine.some((t) => t.id === x.task),
                ),
              ) / 60
            ).toFixed(1),
            "/my-zone",
          ],
        ]}
      />
      {sprint && (
        <Panel
          title={project(sprint) + " · " + sprint.title}
          action={<Go href="/sprints">All sprints</Go>}
        >
          <div className={between}>
            <span>Deadline · {sprint.end}</span>
            <span>
              {goals.filter((x) => x.status === "Done").length} of{" "}
              {goals.length} goals complete
            </span>
            <span>{pending.filter((x) => x.blocker).length} blockers</span>
            <span>
              {sprintTasks.filter((x) => x.status === "Done").length} /{" "}
              {sprintTasks.length} tasks
            </span>
          </div>
          <progress
            className="w-full h-2 accent-blue-600"
            aria-label="Sprint progress"
            max={sprintTasks.length || 1}
            value={sprintTasks.filter((x) => x.status === "Done").length}
          />
        </Panel>
      )}
      <DataTable
        title="Upcoming work"
        rows={pending
          .sort((a, b) => a.date.localeCompare(b.date))
          .map((x) => ({
            Task: x.title,
            Project: project(x),
            Sprint: x.sprint!,
            Priority: x.priority || "Normal",
            Date: x.date,
            Status: x.blocker
              ? "Blocked"
              : x.date < today
                ? "Overdue"
                : x.status,
            ID: x.id,
          }))}
        action={(x) => (
          <Go
            href={
              "/projects?tab=Task%20board&project=" +
              mine.find((t) => t.id === x.ID)?.project +
              "&sprint=" +
              encodeURIComponent(x.Sprint)
            }
          >
            Open board
          </Go>
        )}
      />
    </>
  );
}
