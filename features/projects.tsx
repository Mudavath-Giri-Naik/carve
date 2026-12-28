import { scope as projectScope } from "@/domain/model";
import { ViewTabs } from "@/components/shared/movement";
import { Pages } from "@/components/shared/pages";
import {
  useWork,
  Panel,
  Export,
  Edit,
  Input,
  Button,
  Face,
  Drawer,
  Go,
  Pick,
  choices,
  grid,
  row,
  between,
  muted,
  cols,
  List,
  newEntry,
  Metrics,
  Badge,
  Values,
} from "@/components/shared/work";
import {
  days,
  shift,
  iso,
  work,
  DB,
  total,
  Entry,
  allocation,
  health,
  categories,
  leave,
  minutes,
  elapsed,
  fiscal,
  money,
  roles,
  Role,
  Person,
} from "@/domain/model";
import { useState, useEffect } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip";
export function Projects() {
  const { db, p, r, own, name, param, q, save, today } = useWork();
  const { projects, teams, people } = projectScope(
    db,
    p,
    ["Manager", "Team Lead"].includes(r) ? r : "Employee",
  );
  const pr = projects.find((x) => x.id === q("project")) || projects[0];
  if (!pr)
    return (
      <Panel title="No active project">
        Contact your team lead for an assignment.{" "}
        <Go href="/my-zone">My Zone</Go>
      </Panel>
    );
  const project = pr.id,
    sprint = q(
      "sprint",
      db.operations?.find(
        (o) =>
          o.project === project &&
          o.category === "Sprint" &&
          o.status === "Active",
      )?.title ||
        db.operations?.find(
          (o) => o.project === project && o.category === "Sprint",
        )?.title ||
        "Sprint 12",
    ),
    tab = q("tab", "Goals"),
    lead = r === "Team Lead" || r === "Manager",
    tester = pr.testers.includes(p.id),
    members = people.filter(
      (x) =>
        db.credits.some(
          (c) =>
            c.owner === x.id &&
            c.project === project &&
            c.date <= today &&
            c.end! >= today,
        ) ||
        teams.some(
          (t) =>
            t.projects.includes(project) &&
            (t.members.includes(x.id) || t.lead === x.id),
        ),
    );
  const match = (x: Entry) => x.project === project && x.sprint === sprint,
    g = db.goals.filter(match),
    tasks = db.tasks.filter(match),
    bugs = db.bugs.filter(match),
    logs = db.logs.filter(match),
    score = health(g, tasks, bugs, Number(db.prefs[p.id]?.Penalty ?? 5)),
    board = tasks.filter(
      (x) => (lead || own(x)) && (!q("goal") || x.goal === q("goal")),
    );
  const options = (xs: Entry[]) =>
    Object.fromEntries(xs.map((x) => [x.id, x.title]));
  const statuses = ["To Do", "In Progress", "Done"];
  function taskEdit(x?: Entry) {
    return (
      <Edit
        title={x ? "Edit task" : "Assign task"}
        fields={{
          Title: "text",
          Owner: choices(lead ? members : [p]),
          Goal: options(g),
          ...(lead
            ? {
                "QA tester?": {
                  "": "Unassigned",
                  ...choices(
                    members.filter(
                      (m) =>
                        pr.testers.includes(m.id) ||
                        m.roles.includes("QA Engineer"),
                    ),
                  ),
                },
              }
            : {}),
          Hours: "number",
          Priority: ["Normal", "High", "Critical"],
          "Description?": "text",
          "Blocker?": "text",
          Due: "date",
          Status: statuses,
        }}
        initial={
          x
            ? {
                Title: x.title,
                "QA tester?": x.tester || "",
                Owner: x.owner,
                Goal: x.goal!,
                Hours: String(x.amount),
                Priority: x.priority || "Normal",
                "Description?": x.notes || "",
                "Blocker?": x.blocker || "",
                Due: x.date,
                Status: x.status,
              }
            : { Due: today, "QA tester?": pr.testers[0] || "" }
        }
        submit={(v) => {
          if (+v.Hours <= 0) throw Error("Use positive hours");
          return save((d) => {
            const a = newEntry(p, v.Due, v.Title, {
              owner: v.Owner,
              goal: v.Goal,
              amount: +v.Hours,
              priority: v.Priority,
              notes: v["Description?"],
              blocker: v["Blocker?"],
              tester: lead
                ? v["QA tester?"] || undefined
                : x?.tester || pr.testers[0],
              status: v.Status,
              project,
              sprint,
            });
            if (x)
              Object.assign(
                d.tasks.find((y) => y.id === x.id)!,
                { ...a, id: x.id },
              );
            else d.tasks.unshift(a);
            sync(d);
          });
        }}
      />
    );
  }
  function sync(d: DB) {
    d.goals.filter(match).forEach((x) => {
      const linked = d.tasks.filter((y) => y.goal === x.id);
      if (linked.length)
        x.status = linked.every((y) => y.status === "Done")
          ? "Done"
          : "In Progress";
    });
  }
  return (
    <>
      <div className={row}>
        <Pick
          label="Project"
          value={project}
          options={choices(projects)}
          onChange={(project) => param({ project, sprint: "", goal: "" })}
        />
        <Pick
          label="Sprint"
          value={sprint}
          options={Array.from(
            new Set([
              ...(db.operations || [])
                .filter((o) => o.project === project && o.category === "Sprint")
                .map((o) => o.title),
              ...db.goals
                .filter((o) => o.project === project)
                .map((o) => o.sprint!),
            ]),
          )}
          onChange={(sprint) => param({ sprint, goal: "" })}
        />
        <Badge variant="secondary">
          {project} · {pr.stage || "Active"} · Delivery ·{" "}
          {bugs.some((x) => x.status !== "Resolved")
            ? "Gate pending"
            : "Gate cleared"}{" "}
          · {pr.end}
        </Badge>
      </div>
      <Metrics
        items={[
          [
            "Sprint health",
            score === null ? "Unavailable" : score + "%",
            undefined,
            <Tooltip key="formula">
              <TooltipTrigger asChild>
                <Button variant="link" className="h-auto px-0 text-xs">
                  60% Goals + 40% Tasks − Bugs
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                Completed goals and completed planned hours, minus{" "}
                {db.prefs[p.id]?.Penalty ?? 5} points per unresolved defect.
                Limited to 0–100.
              </TooltipContent>
            </Tooltip>,
          ],
          ["My goals / team", g.filter(own).length + " / " + g.length],
          [
            "Delivered / planned",
            total(tasks.filter((x) => x.status === "Done")) +
              " / " +
              total(tasks) +
              "h",
          ],
          [
            "Actual / SOW",
            (total(logs) / 60).toFixed(1) + " / " + pr.sow + "h",
          ],
        ]}
      />
      <ViewTabs
        options={["Goals", "Task board", "Performance", "Bugs"]}
        value={tab}
        onChange={(v) => param({ tab: v, goal: "" })}
      />
      {tab === "Goals" ? (
        <Panel
          title="Sprint goals"
          action={
            lead && (
              <Edit
                title="Create goal"
                fields={{
                  Goal: "text",
                  Owner: choices(members),
                  Outcome: "text",
                  Due: "date",
                }}
                submit={(v) =>
                  save((d) => {
                    d.goals.push(
                      newEntry(p, v.Due, v.Goal, {
                        project,
                        sprint,
                        owner: v.Owner,
                        notes: v.Outcome,
                      }),
                    );
                  })
                }
              />
            )
          }
        >
          <Pick
            label="Goals"
            value={q("who", "all")}
            options={{ all: "All Goals", me: "My Goals", ...choices(members) }}
            onChange={(who) => param({ who })}
          />
          <List
            items={g.filter((x) =>
              ["all", x.owner, own(x) ? "me" : "-"].includes(q("who", "all")),
            )}
            render={(x) => (
              <Button
                variant="outline"
                onClick={() => param({ tab: "Task board", goal: x.id })}
              >
                {
                  tasks.filter((y) => y.goal === x.id && (lead || own(y)))
                    .length
                }{" "}
                tasks →
              </Button>
            )}
          />
        </Panel>
      ) : tab === "Task board" ? (
        <>
          <div className={row}>
            <Pick
              label="Goal"
              value={q("goal")}
              options={{ "": "All goals", ...options(g) }}
              onChange={(goal) => param({ goal })}
            />
            {lead && !!g.length && taskEdit()}
          </div>
          <div className={grid + " lg:grid-cols-3"}>
            {statuses.map((s) => {
              const a = board.filter((x) => x.status === s);
              return (
                <Panel
                  key={s}
                  title={s + " · " + a.length + " · " + total(a) + "h"}
                >
                  <div
                    className="min-h-20 max-h-[47dvh] overflow-y-auto"
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const id = e.dataTransfer.getData("text/plain");
                      if (board.some((x) => x.id === id))
                        void save((d) => {
                          d.tasks.find((t) => t.id === id)!.status = s;
                          sync(d);
                        }, "Task moved");
                    }}
                  >
                    <Pages items={a} height={160} reserve={388} size={3}>
                      {(x) => (
                        <div
                          key={x.id}
                          draggable
                          onDragStart={(e) =>
                            e.dataTransfer.setData("text/plain", x.id)
                          }
                          className={grid + " border-t py-4"}
                        >
                          <strong>
                            {x.title} {x.blocker && " · Blocked"}
                          </strong>
                          <p className={muted}>
                            {name(x.owner)} · {x.amount}h · {x.date} ·{" "}
                            {x.priority || "Normal"} ·{" "}
                            {(
                              total(db.logs.filter((y) => y.task === x.id)) / 60
                            ).toFixed(1)}
                            h actual {x.blocker}
                          </p>
                          <div className={row}>
                            {taskEdit(x)}
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button size="sm">Move</Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent>
                                {statuses.map((status) => (
                                  <DropdownMenuItem
                                    key={status}
                                    onSelect={() =>
                                      save((d) => {
                                        d.tasks.find(
                                          (y) => y.id === x.id,
                                        )!.status = status;
                                        sync(d);
                                      }, "Task moved")
                                    }
                                  >
                                    {status}
                                  </DropdownMenuItem>
                                ))}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </div>
                      )}
                    </Pages>
                  </div>
                </Panel>
              );
            })}
          </div>
        </>
      ) : tab === "Performance" ? (
        <Panel title="Member contribution">
          <Pages items={members} height={32} reserve={518} size={10}>
            {(x) => {
              const by = (e: Entry) => e.owner === x.id,
                ratio = (a: Entry[]) =>
                  a.filter(by).filter((y) => y.status === "Done").length +
                  "/" +
                  a.filter(by).length;
              return (
                <p key={x.id}>
                  {x.name} · Goals {ratio(g)} · Tasks {ratio(tasks)} ·{" "}
                  {total(logs.filter(by)) / 60}h actual /{" "}
                  {total(tasks.filter(by))}h planned
                </p>
              );
            }}
          </Pages>
          {categories.map((c) => (
            <p key={c}>
              {c} · {total(logs.filter((x) => x.category === c)) / 60}h
            </p>
          ))}
        </Panel>
      ) : (
        <Panel
          title="Project defects"
          action={
            tester &&
            tasks.some((x) => x.status === "Done") && (
              <Edit
                title="Report bug"
                fields={{
                  Title: "text",
                  Task: options(tasks.filter((x) => x.status === "Done")),
                  Severity: ["High", "Medium", "Low"],
                  Tester: choices(
                    members.filter((x) => pr.testers.includes(x.id)),
                  ),
                }}
                submit={(v) =>
                  save((d) => {
                    d.bugs.unshift(
                      newEntry(p, today, v.Title, {
                        project,
                        sprint,
                        task: v.Task,
                        category: v.Severity,
                        owner: tasks.find((x) => x.id === v.Task)!.owner,
                        tester: v.Tester,
                        by: p.id,
                      }),
                    );
                  })
                }
              />
            )
          }
        >
          <div className={row}>
            <Pick
              label="Bug sprint"
              value={q("range", "Current")}
              options={["Current", "All sprints"]}
              onChange={(range) => param({ range })}
            />
            <Pick
              label="Bug status"
              value={q("status", "All")}
              options={[
                "All",
                "Open",
                "In Progress",
                "Verification",
                "Reopened",
                "Resolved",
              ]}
              onChange={(status) => param({ status })}
            />
            {[
              "Open",
              "In Progress",
              "Verification",
              "Reopened",
              "Resolved",
            ].map((s) => (
              <Badge key={s} variant="secondary">
                {s} {bugs.filter((x) => x.status === s).length}
              </Badge>
            ))}
          </div>
          <List
            items={db.bugs.filter(
              (x) =>
                x.project === project &&
                (match(x) || q("range") === "All sprints") &&
                ["All", x.status].includes(q("status", "All")),
            )}
            render={(x) => {
              const linked = db.tasks.find((t) => t.id === x.task),
                fix = db.tasks.find((t) => t.task === x.id);
              return (
                <>
                  <p>
                    {x.sprint} · {linked?.title} · Reported by {name(x.by!)}
                  </p>
                  {(tester || lead) && (
                    <>
                      {!fix && linked && (
                        <Button
                          onClick={() =>
                            save((d) => {
                              d.tasks.push(
                                newEntry(p, today, "Fix · " + x.title, {
                                  project,
                                  sprint: x.sprint,
                                  task: x.id,
                                  goal: linked.goal,
                                  owner: linked.owner,
                                  amount: 2,
                                  status: "To Do",
                                }),
                              );
                              d.bugs.find((y) => y.id === x.id)!.status =
                                "In Progress";
                              sync(d);
                            })
                          }
                        >
                          Create fix task
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        onClick={() =>
                          save((d) => {
                            d.bugs.find((y) => y.id === x.id)!.status =
                              x.status === "Resolved" ? "Open" : "Resolved";
                          })
                        }
                      >
                        {x.status === "Resolved"
                          ? "Reopen"
                          : "Verify & resolve"}
                      </Button>
                    </>
                  )}
                </>
              );
            }}
          />
        </Panel>
      )}
    </>
  );
}
