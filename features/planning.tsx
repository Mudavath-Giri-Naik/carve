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
  Pick,
} from "@/components/shared/work";
import { DataTable, Breakdown } from "@/components/shared/records";
import { Project, Entry, total, shift, recordId } from "@/domain/model";
import { records, billing, permitted } from "@/domain/ops";
export function Planning() {
  const { p, db, projects, teams, save, today, path, q, param } = useWork();
  const editProject = (pr?: Project) => (
    <Edit
      title={pr ? "Edit project" : "Create project"}
      fields={{
        Name: "text",
        Client: db.clients.map((c) => c.title),
        Department: db.departments.map((c) => c.title),
        Description: "text",
        Start: "date",
        End: "date",
        Stage: ["Discovery", "Development", "Testing", "Completed"],
        "SOW hours": "number",
        Team: choices(teams),
      }}
      initial={{
        Name: pr?.name || "",
        Client: pr?.client || db.clients[0]?.title,
        Department: pr?.dept || p.dept,
        Description: pr?.description || "",
        Start: pr?.start || today,
        End: pr?.end || shift(today, 90),
        Stage: pr?.stage || "Discovery",
        "SOW hours": String(pr?.sow || 160),
        Team:
          teams.find((t) => t.projects.includes(pr?.id || ""))?.id ||
          teams[0]?.id,
      }}
      submit={(v) => {
        if (v.Start > v.End || +v["SOW hours"] <= 0)
          throw Error("Check dates and SOW");
        return save((d) => {
          const id = pr?.id || recordId(),
            team = d.teams.find((x) => x.id === v.Team)!;
          const data = {
            name: v.Name,
            client: v.Client,
            dept: v.Department,
            description: v.Description,
            start: v.Start,
            end: v.End,
            stage: v.Stage,
            sow: +v["SOW hours"],
            manager: p.id,
          };
          if (!pr)
            d.projects.unshift({
              ...data,
              id,
              cents: 0,
              testers: team.members.filter((k) =>
                d.people.find((y) => y.id === k)?.roles.includes("QA Engineer"),
              ),
            });
          else
            Object.assign(
              d.projects.find((x) => x.id === id)!,
              data,
            );
          if (!team.projects.includes(id)) team.projects.push(id);
        }, "Project saved");
      }}
    />
  );
  const items = records(db, "Sprint").filter((x) =>
    projects.some((y) => y.id === x.project),
  );
  const sprint = (x?: Entry) => (
    <Edit
      title={x ? "Edit sprint" : "Create sprint"}
      fields={{
        Project: choices(projects),
        Sprint: "text",
        Start: "date",
        End: "date",
        Status: ["Planned", "Active", "Completed"],
      }}
      initial={{
        Project: x?.project || projects[0]?.id,
        Sprint: x?.title || "",
        Start: x?.date || today,
        End: x?.end || shift(today, 14),
        Status: x?.status || "Planned",
      }}
      submit={(v) => {
        if (
          v.Start > v.End ||
          (x && x.project !== v.Project) ||
          items.some(
            (y) =>
              y.project === v.Project && y.title === v.Sprint && y.id !== x?.id,
          )
        )
          throw Error(
            "Use ordered dates and a unique sprint in the same project",
          );
        return save((d) => {
          const data = newEntry(p, v.Start, v.Sprint, {
            project: v.Project,
            end: v.End,
            category: "Sprint",
            status: v.Status,
          });
          if (!x) d.operations!.unshift(data);
          else {
            Object.assign(
              d.operations!.find((y) => y.id === x.id)!,
              data,
              { id: x.id },
            );
            for (const t of [...d.goals, ...d.tasks, ...d.logs, ...d.bugs])
              if (t.project === v.Project && t.sprint === x.title)
                t.sprint = v.Sprint;
          }
        }, "Sprint saved");
      }}
    />
  );
  if (path === "/iterations")
    return (
      <DataTable
        title="Sprint plan"
        tools={sprint()}
        rows={items.map((x) => {
          const tasks = db.tasks.filter(
            (t) => t.project === x.project && t.sprint === x.title,
          );
          return {
            Project: projects.find((t) => t.id === x.project)!.name,
            Sprint: x.title,
            Status: x.status,
            Date: x.date,
            End: x.end!,
            Completed:
              tasks.filter((t) => t.status === "Done").length +
              " / " +
              tasks.length,
            ID: x.id,
          };
        })}
        action={(x) => {
          const a = items.find((t) => t.id === x.ID)!;
          return (
            <>
              {sprint(a)}
              <Go
                href={
                  "/projects?project=" +
                  a.project +
                  "&sprint=" +
                  encodeURIComponent(a.title)
                }
              >
                Goals
              </Go>
            </>
          );
        }}
      />
    );
  return (
    <DataTable
      title="Managed projects"
      tools={editProject()}
      rows={projects.map((x) => {
        const linked = (y: Entry) => y.project === x.id;
        return {
          Project: x.name,
          Client: x.client,
          Status: x.stage || "Discovery",
          Date: x.end,
          SOW: x.sow,
          Planned: total(db.tasks.filter(linked)),
          Actual: +(total(db.logs.filter(linked)) / 60).toFixed(1),
          Defects: db.bugs.filter((t) => linked(t) && t.status !== "Resolved")
            .length,
          USD: billing(db, x.id, today.slice(0, 7)) / 100,
          ID: x.id,
        };
      })}
      action={(x) => (
        <>
          {editProject(projects.find((v) => v.id === x.ID))}
          <Go href={"/projects?project=" + x.ID}>Open</Go>
        </>
      )}
    />
  );
}
