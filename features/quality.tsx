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
  newEntry,
} from "@/components/shared/work";
import { DataTable, Breakdown } from "@/components/shared/records";
export function Quality() {
  const { db, p, projects, save, today, path, name, related, q } = useWork();
  const tasks = db.tasks.filter(
      (x) => related(x) && x.status === "Done" && x.tester === p.id,
    ),
    bugs = db.bugs.filter(
      (x) => related(x) && (x.by === p.id || x.tester === p.id),
    ),
    pending = tasks.filter((x) => !x.verified),
    open = bugs.filter((x) => x.status !== "Resolved");
  const items =
    path === "/defects"
      ? bugs.filter((x) => !q("state") || x.status === q("state"))
      : pending;
  return (
    <>
      {path.startsWith("/dashboard") && (
        <>
          <div className={between}>
            <h1 className="text-xl font-semibold">QA Dashboard</h1>
            <span className="text-xs text-muted-foreground">
              Today’s priorities
            </span>
            <Go href="/defects">Defect tracker</Go>
          </div>
          <Metrics
            items={[
              ["Awaiting QA", pending.length, "/verification"],
              ["Open defects", open.length, "/defects"],
              [
                "Critical",
                open.filter((x) => x.category === "Critical").length,
                "/defects",
              ],
              [
                "Verified",
                tasks.length - pending.length + " / " + tasks.length,
                "/quality-report",
              ],
            ]}
          />
        </>
      )}
      {path === "/quality-report" ? (
        <>
          <Breakdown
            title="Defects by sprint"
            values={Object.fromEntries(
              Array.from(new Set(bugs.map((x) => x.sprint!)), (k) => [
                k,
                bugs.filter((x) => x.sprint === k).length,
              ]),
            )}
          />
          <DataTable
            title="Verification history"
            rows={tasks.map((x) => ({
              Task: x.title,
              Date: x.completed || x.date,
              Developer: name(x.owner),
              Status: x.verified ? "Verified" : "Waiting",
              Defects: bugs.filter((b) => b.task === x.id).length,
            }))}
          />
        </>
      ) : (
        <DataTable
          title={path === "/defects" ? "Defects" : "Ready for testing"}
          rows={items.map((x) => ({
            Title: x.title,
            ID: x.id,
            Project: projects.find((y) => y.id === x.project)?.name || "",
            Sprint: x.sprint!,
            Developer: name(x.owner),
            Date: x.completed || x.date,
            Goal: db.goals.find((y) => y.id === x.goal)?.title || "—",
            Status: x.status,
            Priority: x.priority || x.category || "Normal",
          }))}
          action={(r) => {
            const x = items.find((y) => y.id === r.ID)!;
            if (path === "/defects")
              return (
                <Drawer title={x.title} trigger="Inspect">
                  <p>
                    {x.notes} · {x.category}
                  </p>
                  <p>Task · {db.tasks.find((t) => t.id === x.task)?.title}</p>
                  <p>Resolution · {x.resolution || "Pending"}</p>
                  <Edit
                    title="Review defect"
                    fields={{
                      Developer: choices(
                        db.people.filter(
                          (y) =>
                            y.active &&
                            db.teams.some(
                              (t) =>
                                t.projects.includes(x.project!) &&
                                t.members.includes(y.id),
                            ),
                        ),
                      ),
                      Status: ["Open", "In Progress", "Resolved", "Reopened"],
                      Remarks: "text",
                    }}
                    initial={{ Developer: x.owner }}
                    submit={(v) =>
                      save((d) => {
                        Object.assign(
                          d.bugs.find((y) => y.id === x.id)!,
                          {
                            owner: v.Developer,
                            status: v.Status,
                            reason: v.Remarks,
                          },
                        );
                      })
                    }
                  />
                  <Go
                    href={
                      "/projects?tab=Bugs&project=" +
                      x.project +
                      "&sprint=" +
                      encodeURIComponent(x.sprint!)
                    }
                  >
                    Follow-up tasks
                  </Go>
                </Drawer>
              );
            return (
              <>
                <Button
                  disabled={open.some((b) => b.task === x.id)}
                  onClick={() =>
                    save((d) => {
                      d.tasks.find((y) => y.id === x.id)!.verified = true;
                    }, "Task verified")
                  }
                >
                  Verify
                </Button>
                <Edit
                  title="Raise bug"
                  fields={{
                    Title: "text",
                    Description: "text",
                    Steps: "text",
                    Expected: "text",
                    Actual: "text",
                    Severity: ["High", "Critical", "Medium", "Low"],
                    Priority: ["High", "Normal", "Low"],
                  }}
                  submit={(v) =>
                    save((d) => {
                      d.bugs.unshift(
                        newEntry(p, today, v.Title, {
                          owner: x.owner,
                          task: x.id,
                          by: p.id,
                          tester: p.id,
                          project: x.project,
                          sprint: x.sprint,
                          category: v.Severity,
                          priority: v.Priority,
                          notes:
                            v.Description +
                            " · Steps " +
                            v.Steps +
                            " · Expected " +
                            v.Expected +
                            " · Actual " +
                            v.Actual,
                        }),
                      );
                    }, "Defect assigned")
                  }
                />
              </>
            );
          }}
        />
      )}
    </>
  );
}
