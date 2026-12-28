import {
  useWork,
  Metrics,
  Go,
  Edit,
  Drawer,
  Button,
  choices,
  between,
  newEntry,
} from "@/components/shared/work";
import { DataTable, Breakdown } from "@/components/shared/records";
import { Entry, Project, total, money, shift } from "@/domain/model";
import { activeAt, billing, records } from "@/domain/ops";
export function summary(
  db: ReturnType<typeof useWork>["db"],
  pr: Project,
  today: string,
) {
  const linked = (x: Entry) => x.project === pr.id,
    tasks = db.tasks.filter(linked),
    bugs = db.bugs.filter((x) => linked(x) && x.status !== "Resolved"),
    done = tasks.filter((x) => x.status === "Done"),
    planned = total(tasks),
    actual = total(db.logs.filter(linked)) / 60;
  const critical =
    bugs.some((x) => x.category === "Critical") || actual > pr.sow;
  const late =
    pr.end < today ||
    records(db, "Milestone").some(
      (x) => linked(x) && x.status !== "Done" && x.date < today,
    );
  const status =
    pr.stage === "Completed"
      ? "Completed"
      : critical
        ? "Critical"
        : late || bugs.length || tasks.some((x) => x.blocker)
          ? "At risk"
          : "On track";
  return {
    Project: pr.name,
    Status: status,
    Stage: pr.stage || "Discovery",
    Date: pr.end,
    Progress: tasks.length
      ? Math.round((done.length / tasks.length) * 100) + "%"
      : "—",
    Defects: bugs.length,
    Blockers: tasks.filter((x) => x.blocker).length,
    Planned: planned,
    Actual: +actual.toFixed(1),
    SOW: pr.sow,
    Remaining: +(pr.sow - actual).toFixed(1),
    FTE: total(db.credits.filter((x) => linked(x) && activeAt(x, today))) / 100,
    USD: billing(db, pr.id, today.slice(0, 7)) / 100,
    Department: pr.dept || "—",
    ID: pr.id,
  };
}
export function Delivery() {
  const { projects, db, path, q, param, today, name, save, p, r, related } =
    useWork();
  const all = projects.map((x) => ({
    ...summary(db, x, today),
    Client: x.client,
    Manager: name(x.manager || ""),
  }));
  const risks = all.filter((x) => ["At risk", "Critical"].includes(x.Status));
  const milestones = records(db, "Milestone").filter(related);
  const managed = r === "Manager" || r === "Delivery Manager";
  if (path === "/milestones")
    return (
      <DataTable
        title="Milestones"
        tools={
          managed && (
            <Edit
              title="Add milestone"
              fields={{
                Project: choices(projects),
                Title: "text",
                Deadline: "date",
              }}
              submit={(v) =>
                save((d) => {
                  d.operations!.unshift(
                    newEntry(p, v.Deadline, v.Title, {
                      category: "Milestone",
                      project: v.Project,
                    }),
                  );
                }, "Milestone added")
              }
            />
          )
        }
        rows={milestones.map((x) => ({
          Title: x.title,
          Project: projects.find((y) => y.id === x.project)?.name || "—",
          Date: x.date,
          Status: x.status,
          ID: x.id,
        }))}
        action={
          managed
            ? (x) => (
                <Button
                  onClick={() =>
                    save((d) => {
                      d.operations!.find((y) => y.id === x.ID)!.status =
                        x.Status === "Done" ? "Open" : "Done";
                    })
                  }
                >
                  {x.Status === "Done" ? "Reopen" : "Complete"}
                </Button>
              )
            : undefined
        }
      />
    );
  const rows = path === "/risks" ? risks : all;
  const id = q("focus");
  return (
    <>
      <div className={between}>
        <h1 className="text-xl font-semibold">
          {path.startsWith("/dashboard")
            ? "Delivery Dashboard"
            : "Project health"}
        </h1>
        {id && (
          <Button variant="outline" onClick={() => param({ focus: "" })}>
            All projects
          </Button>
        )}
      </div>
      <Metrics
        items={[
          [
            "Active projects",
            all.filter((x) => x.Status !== "Completed").length,
          ],
          ["At risk or critical", risks.length, "/risks"],
          ["Open defects", all.reduce((s, x) => s + x.Defects, 0)],
          ["Monthly revenue", money(all.reduce((s, x) => s + x.USD * 100, 0))],
        ]}
      />
      {path === "/effort" && (
        <Breakdown
          title="SOW used · %"
          values={Object.fromEntries(
            rows.map((x) => [
              x.Project,
              Math.round((x.Actual / (x.SOW || 1)) * 100),
            ]),
          )}
          select={(focus) => param({ focus })}
        />
      )}
      <DataTable
        title="Delivery portfolio"
        rows={rows.filter((x) => !id || x.Project === id)}
        action={(x) => (
          <Drawer title={String(x.Project)} trigger="Review">
            <p>
              {x.Manager} · {x.Client} · {x.Stage}
            </p>
            <p>
              {x.Actual} of {x.SOW} hours · {x.FTE} FTE
            </p>
            {records(db, "Sprint")
              .filter((s) => s.project === x.ID)
              .map((s) => (
                <p key={s.id}>
                  {s.title} · {s.status} · {s.end}
                </p>
              ))}
            {[
              ...milestones,
              ...db.tasks.filter((t) => t.blocker),
              ...db.bugs.filter((b) => b.status !== "Resolved"),
            ]
              .filter((y) => y.project === x.ID)
              .map((y) => (
                <p key={y.id}>
                  {y.title} · {y.blocker || y.status} · {y.date}
                </p>
              ))}
            <h3 className="font-semibold">Team contribution</h3>
            {db.teams
              .filter((t) => t.projects.includes(String(x.ID)))
              .map((t) => (
                <p key={t.id}>
                  {t.name} · {name(t.lead)}
                </p>
              ))}
            <DataTable
              title="Allocated staff"
              rows={db.credits
                .filter(
                  (c) =>
                    c.project === x.ID &&
                    activeAt(c, today) &&
                    (r !== "Vice President" ||
                      db.people.find((a) => a.id === c.owner)?.dept === p.dept),
                )
                .map((c) => ({
                  Employee: name(c.owner),
                  ID: c.owner,
                  "FTE %": c.amount!,
                  Hours: +(
                    total(
                      db.logs.filter(
                        (l) => l.owner === c.owner && l.project === x.ID,
                      ),
                    ) / 60
                  ).toFixed(1),
                }))}
            />
            {managed && <Go href="/milestones">Milestone plan</Go>}
          </Drawer>
        )}
      />
    </>
  );
}
