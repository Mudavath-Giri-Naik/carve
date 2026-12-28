import { summary as projectHealth } from "./delivery";
import { billing } from "@/domain/ops";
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
function Staffing() {
  const { db, people, projects, p, today, save } = useWork();
  return (
    <Edit
      title="Set allocation"
      fields={{
        Person: choices(people),
        Project: choices(projects),
        Percent: "number",
        From: "date",
        To: "date",
      }}
      initial={{ From: today, To: shift(today, 90) }}
      review={(v) => {
        if (v.From > v.To || +v.Percent < 0 || !Number.isFinite(+v.Percent))
          throw Error("Invalid period or percentage");
        const n =
          total(
            db.credits.filter(
              (x) =>
                x.owner === v.Person &&
                x.project !== v.Project &&
                x.date <= v.To &&
                x.end! >= v.From,
            ),
          ) + +v.Percent;
        return (
          v.Person +
          " → " +
          v.Project +
          " · " +
          v.Percent +
          "% · " +
          (n > 100 ? "Warning! Potential over-capacity " : "Concurrent ") +
          n +
          "%"
        );
      }}
      submit={(v) =>
        save(
          (d) => {
            d.credits = d.credits.flatMap((x) => {
              if (
                x.owner !== v.Person ||
                x.project !== v.Project ||
                x.end! < v.From ||
                x.date > v.To
              )
                return [x];
              return [
                ...(x.date < v.From ? [{ ...x, end: shift(v.From, -1) }] : []),
                ...(x.end! > v.To
                  ? [{ ...x, id: recordId(), date: shift(v.To, 1) }]
                  : []),
              ];
            });
            if (!+v.Percent) return;
            d.credits.push(
              newEntry(p, v.From, "Allocation", {
                end: v.To,
                project: v.Project,
                owner: v.Person,
                amount: +v.Percent,
              }),
            );
          },
          "Allocation updated " +
            v.Person +
            " " +
            v.Project +
            " " +
            v.Percent +
            "%",
        )
      }
    />
  );
}
export function Portfolio() {
  const { db, people, projects, teams, r, today, q, param, save, p, name } =
      useWork(),
    client = q("client", "All"),
    dept = q("dept", "All"),
    m = q("month", today.slice(0, 7)),
    staff = people.filter(
      (x) => x.active && (dept === "All" || x.dept === dept),
    ),
    managers = people.filter((x) => x.roles.includes("Manager") && x.active);
  const before = shift(m + "-01", -1).slice(0, 7);
  const data = projects
    .filter(
      (x) =>
        (client === "All" || x.client === client) &&
        (dept === "All" ||
          db.credits.some(
            (c) => c.project === x.id && staff.some((y) => y.id === c.owner),
          )),
    )
    .map((x) => ({
      Client: x.client,
      Project: x.name,
      Health: projectHealth(db, x, today).Status,
      Deadline: x.end,
      USD: billing(db, x.id, m) / 100,
      PreviousUSD: billing(db, x.id, before) / 100,
      Planned: total(db.tasks.filter((t) => t.project === x.id)),
      Logged:
        total(
          db.logs.filter((t) => t.project === x.id && t.date.startsWith(m)),
        ) / 60,
      SOW: x.sow,
      ID: x.id,
    }));
  const revenue = data.reduce((s, x) => s + x.USD, 0),
    risk = data.filter((x) => ["Critical", "At risk"].includes(x.Health)),
    util = staff.map((x) => allocation(db, x.id, m + "-01"));
  return (
    <>
      <div className={between}>
        <h1 className="text-xl font-semibold">{r} Dashboard</h1>
        <div className={row}>
          <Pick
            label="Month"
            options={fiscal(today)}
            value={m}
            onChange={(month) => param({ month })}
          />
          <Pick
            label="Client"
            options={["All", ...new Set(projects.map((x) => x.client))]}
            value={client}
            onChange={(client) => param({ client })}
          />
          <Pick
            label="Department"
            options={["All", ...new Set(people.map((x) => x.dept))]}
            value={dept}
            onChange={(dept) => param({ dept })}
          />
          <Export data={data} />
        </div>
      </div>
      <Metrics
        items={[
          [
            r === "Manager" ? "Portfolio MRR" : "Company MRR",
            money(revenue * 100),
            undefined,
            money(
              (revenue - data.reduce((s, x) => s + x.PreviousUSD, 0)) * 100,
            ) +
              " change vs " +
              before,
          ],
          [
            "Billable utilization",
            Math.round(util.reduce((s, x) => s + x, 0) / (staff.length || 1)) +
              "%",
            undefined,
            staff.length +
              " people · " +
              util.filter((x) => !x).length +
              " bench",
          ],
          [
            "Projects at risk",
            risk.length,
            undefined,
            data.length + " projects · " + teams.length + " teams",
          ],
          [
            "Client concentration",
            Math.round(
              (100 *
                Math.max(
                  0,
                  ...data.map((x) =>
                    data
                      .filter((y) => x.Client === y.Client)
                      .reduce((s, y) => s + y.USD, 0),
                  ),
                )) /
                (revenue || 1),
            ) + "%",
            undefined,
            "Largest client share",
          ],
        ]}
      />
      <div data-portfolio={r} className={grid}>
        {r === "Manager" && (
          <Panel
            title="My work queue"
            action={
              <Go href="/approvals">
                {
                  db.requests.filter(
                    (x) =>
                      x.category !== "Correction" &&
                      x.status === "Pending" &&
                      teams.some((t) => t.members.includes(x.owner)),
                  ).length
                }{" "}
                pending approvals
              </Go>
            }
          >
            <List
              size={2}
              items={db.actions.filter(
                (x) => x.owner === p.id && x.status !== "Done",
              )}
              render={() => <Go href="/my-zone?tab=Action%20Items">Review</Go>}
            />
          </Panel>
        )}
        <Panel
          title="Client portfolio"
          action={r === "Manager" && <Staffing />}
        >
          <Pages items={data} size={4} reserve={320} height={96}>
            {(x) => (
              <div key={x.ID} className={between + " border-t py-4"}>
                <div>
                  <strong>
                    {x.Client} · {x.Project}
                  </strong>
                  <p>
                    {x.Health} · {x.Deadline} · {money(x.USD * 100)}
                  </p>
                  <p className={muted}>
                    {teams
                      .filter((t) => t.projects.includes(x.ID))
                      .map((t) => t.name)
                      .join(", ")}{" "}
                    · {x.Logged}h logged / {x.Planned}h planned · SOW {x.SOW}h
                  </p>
                </div>
                <Go
                  href={
                    r === "CEO"
                      ? "/portfolio?focus=" + encodeURIComponent(x.Project)
                      : "/projects?project=" + x.ID
                  }
                >
                  View project
                </Go>
                {r !== "Team Lead" && (
                  <Edit
                    title="Assign follow-up"
                    fields={{
                      Action: "text",
                      Manager: choices(managers),
                      Due: "date",
                    }}
                    initial={{ Due: shift(today, 3) }}
                    submit={(v) =>
                      save((d) => {
                        d.actions.unshift(
                          newEntry(p, v.Due, v.Action, {
                            owner: v.Manager,
                            by: p.id,
                            project: x.ID,
                            category: "Follow-up",
                          }),
                        );
                      }, "Follow-up assigned")
                    }
                  />
                )}
              </div>
            )}
          </Pages>
        </Panel>
        {r !== "CEO" && (
          <Panel title="Teams">
            <Pages items={teams} size={3}>
              {(t) => (
                <p key={t.id}>
                  {t.name} · {name(t.lead)} · {t.members.map(name).join(", ")}
                </p>
              )}
            </Pages>
            {r === "Manager" && (
              <Pages items={staff} size={8} reserve={430} height={32}>
                {(x, i) => (
                  <p key={x.id}>
                    {x.name} · {util[i]}% {util[i] > 100 ? "Over capacity" : ""}{" "}
                    · Ratings{" "}
                    {db.ratings
                      .filter(
                        (y) => y.status === "Submitted" && y.owner === x.id,
                      )
                      .map((y) => y.amount)
                      .join(" → ") || "—"}
                  </p>
                )}
              </Pages>
            )}
          </Panel>
        )}
      </div>
    </>
  );
}
export function AdminSummary() {
  const { db, today } = useWork();
  return (
    <>
      <h1 className="text-xl font-semibold">Admin Dashboard</h1>
      <Metrics
        items={[
          ["Active users", db.people.filter((x) => x.active).length, "/admin"],
          [
            "Unassigned",
            db.people.filter((x) => !x.roles.length).length,
            "/admin",
          ],
          [
            "Teams without leads",
            db.teams.filter((t) => !t.lead).length,
            "/admin?tab=Teams",
          ],
          [
            "Allocation conflicts",
            db.people.filter((x) => allocation(db, x.id, today) > 100).length,
            "/admin?tab=Allocations",
          ],
        ]}
      />
      <Panel title="Organization">
        <div className={row}>
          <Go href="/admin">Manage users</Go>
          <Go href="/admin?tab=Clients">{db.clients.length} clients</Go>
          <Go href="/admin?tab=Projects">{db.projects.length} projects</Go>
          <Go href="/admin?tab=Audit">Audit history</Go>
        </div>
      </Panel>
    </>
  );
}
export function Admin() {
  const { db, p, q, param, today, save, name } = useWork(),
    tab = q("tab", "Users"),
    active = db.people.filter((x) => x.active),
    leaders = active.filter((x) => x.roles.includes("Team Lead")),
    mgr = active.filter((x) => x.roles.includes("Manager"));
  const csv = (s: string) =>
    s
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);
  function person(x?: Person) {
    const id = x?.id || "C" + (1001 + db.people.length);
    function build(v: Values) {
      const email = v.Email.trim().toLowerCase(),
        assigned = roles.filter((k) => v[k] === "Yes"),
        view = v.Default as Role,
        enabled = v.Active === "Yes",
        boss = v["Reports to?"];
      if (db.people.some((y) => y.id !== id && y.email === email))
        throw Error("Duplicate work email");
      if (assigned.length && !assigned.includes(view))
        throw Error("Assign the default role");
      if (
        id === "C1001" &&
        (!assigned.includes("Employee") ||
          !enabled ||
          view !== "Employee" ||
          email !== "priya@carve.example")
      )
        throw Error("Keep Priya available for first sign-in");
      if (
        !db.people.some(
          (y) => y.id !== id && y.active && y.roles.includes("Admin"),
        ) &&
        (!enabled || !assigned.includes("Admin"))
      )
        throw Error("Keep one active admin");
      if (
        db.teams.some(
          (t) =>
            (t.lead === id && (!enabled || !assigned.includes("Team Lead"))) ||
            (t.manager === id && (!enabled || !assigned.includes("Manager"))),
        )
      )
        throw Error("Reassign team leadership first");
      let link = boss;
      while (link) {
        if (link === id) throw Error("Circular reporting line");
        link = db.people.find((y) => y.id === link)?.boss || "";
      }
      return {
        ...x,
        id,
        email,
        name: v.Name,
        dept: v.Department,
        job: v.Title,
        roles: assigned,
        view,
        active: enabled,
        boss,
        city: x?.city || "Bengaluru",
        freelance: x?.freelance || false,
      };
    }
    return (
      <Edit
        title={x ? "Edit user" : "Add user"}
        fields={{
          Name: "text",
          Email: "email",
          Title: "text",
          Department: db.departments.map((x) => x.title),
          "Reports to?": { "": "None", ...choices(active) },
          ...Object.fromEntries(roles.map((k) => [k, ["No", "Yes"]])),
          Default: roles,
          Active: ["Yes", "No"],
        }}
        initial={{
          Name: x?.name || "",
          Email: x?.email || "",
          Title: x?.job || "",
          Department: x?.dept || "Engineering",
          "Reports to?": x?.boss || "",
          ...Object.fromEntries(
            roles.map((k) => [
              k,
              (x?.roles || ["Employee"]).includes(k) ? "Yes" : "No",
            ]),
          ),
          Default: x?.view || "Employee",
          Active: x?.active === false ? "No" : "Yes",
        }}
        review={(v) => {
          const a = build(v);
          return (
            a.name +
            " · " +
            (x?.roles.join(", ") || "New") +
            " → " +
            (a.active ? a.roles.join(", ") : "Disabled") +
            " · Default " +
            a.view +
            " · Teams " +
            db.teams
              .filter(
                (t) =>
                  t.members.includes(id) || t.lead === id || t.manager === id,
              )
              .map((t) => t.name + " " + t.projects)
              .join(", ")
          );
        }}
        submit={(v) => {
          const a = build(v);
          return save(
            (d) => {
              if (x)
                Object.assign(
                  d.people.find((y) => y.id === id)!,
                  a,
                );
              else d.people.push(a);
            },
            id + " roles " + x?.roles + " → " + a.roles + " · " + a.active,
          );
        }}
      />
    );
  }
  function team(x?: DB["teams"][number]) {
    return (
      <Edit
        title={x ? "Edit team" : "Create team"}
        fields={{
          Name: "text",
          Type: db.types.map((y) => y.title),
          Lead: choices(leaders),
          Manager: choices(mgr),
          "Member IDs?": "text",
          "Project IDs?": "text",
          Effective: "date",
        }}
        initial={{
          Name: x?.name || "",
          Type: x?.type || "Delivery",
          Lead: x?.lead || leaders[0]?.id,
          Manager: x?.manager || mgr[0]?.id,
          "Member IDs?": x?.members.join(", ") || "",
          "Project IDs?": x?.projects.join(", ") || "",
          Effective: today,
        }}
        review={(v) => {
          const a = csv(v["Member IDs?"]),
            b = csv(v["Project IDs?"]);
          if (
            a.some((id) => !active.some((y) => y.id === id)) ||
            b.some((id) => !db.projects.some((y) => y.id === id)) ||
            a.includes(v.Lead) ||
            a.includes(v.Manager) ||
            new Set(a).size !== a.length ||
            new Set(b).size !== b.length ||
            v.Lead === v.Manager
          )
            throw Error("Check references and duplicate assignments");
          return (
            v.Name +
            " · " +
            name(x?.lead || "") +
            " → " +
            name(v.Lead) +
            " · " +
            name(v.Manager) +
            " · Members " +
            x?.members +
            " → " +
            a +
            " · Projects " +
            x?.projects +
            " → " +
            db.projects
              .filter((y) => b.includes(y.id))
              .map((y) => y.name + " / " + y.client)
          );
        }}
        submit={(v) =>
          save(
            (d) => {
              const t = {
                id: x?.id || recordId(),
                name: v.Name,
                type: v.Type,
                lead: v.Lead,
                manager: v.Manager,
                members: csv(v["Member IDs?"]),
                projects: csv(v["Project IDs?"]),
                effective: v.Effective,
              };
              if (x)
                Object.assign(
                  d.teams.find((y) => y.id === x.id)!,
                  t,
                );
              else d.teams.push(t);
            },
            v.Name + " lead " + x?.lead + " → " + v.Lead,
          )
        }
      />
    );
  }
  function project(x?: DB["projects"][number]) {
    return (
      <Edit
        title={x ? "Edit project" : "Create project"}
        fields={{
          Name: "text",
          Client: db.clients.map((x) => x.title),
          Deadline: "date",
          USD: "number",
          SOW: "number",
        }}
        initial={{
          Name: x?.name || "",
          Client: x?.client || db.clients[0].title,
          Deadline: x?.end || today,
          USD: String((x?.cents || 0) / 100),
          SOW: String(x?.sow || 160),
        }}
        review={(v) => v.Name + " · " + x?.client + " → " + v.Client}
        submit={(v) =>
          save((d) => {
            const a = {
              name: v.Name,
              client: v.Client,
              end: v.Deadline,
              cents: Math.round(+v.USD * 100),
              sow: +v.SOW,
            };
            if (x)
              Object.assign(
                d.projects.find((y) => y.id === x.id)!,
                a,
              );
            else
              d.projects.push({
                ...a,
                id: "P" + (d.projects.length + 1),
                testers: [],
              });
          }, "Project updated " + v.Name)
        }
      />
    );
  }
  const k =
    tab === "Departments"
      ? "departments"
      : tab === "Clients"
        ? "clients"
        : "types";
  return (
    <>
      <ViewTabs
        options={[
          "Users",
          "Teams",
          "Departments",
          "Team types",
          "Clients",
          "Projects",
          "Allocations",
          "Audit",
        ]}
        value={tab}
        base="/admin"
      />
      <Panel title={tab}>
        {tab === "Users" ? (
          <>
            <div className={row}>
              {person()}
              <Input
                className="max-w-sm"
                placeholder="Search name, email or ID"
                value={q("search")}
                onChange={(e) => param({ search: e.target.value })}
              />
            </div>
            <Pages
              key={q("search")}
              height={48}
              reserve={296}
              size={20}
              items={db.people.filter((x) =>
                (x.id + x.name + x.email)
                  .toLowerCase()
                  .includes(q("search").toLowerCase()),
              )}
            >
              {(x) => (
                <div className={between} key={x.id}>
                  {x.id} · {x.name} ·{" "}
                  {x.active ? x.roles.join(", ") : "Disabled"}
                  {person(x)}
                </div>
              )}
            </Pages>
          </>
        ) : tab === "Teams" ? (
          <>
            {team()}
            <Pages items={db.teams} height={40}>
              {(x) => (
                <div key={x.id} className={between}>
                  {x.name} · {name(x.lead)} · {x.members.length} members ·{" "}
                  {x.projects.join(", ")}
                  {team(x)}
                </div>
              )}
            </Pages>
          </>
        ) : tab === "Projects" ? (
          <>
            {project()}
            <Pages items={db.projects} height={40}>
              {(x) => (
                <div className={between} key={x.id}>
                  {x.id} · {x.name} · {x.client}
                  {project(x)}
                </div>
              )}
            </Pages>
          </>
        ) : tab === "Allocations" ? (
          <>
            <Staffing />
            <List
              items={db.credits.map((x) => ({
                ...x,
                title: x.project + " · " + x.amount + "%",
              }))}
            />
          </>
        ) : tab === "Audit" ? (
          <List items={db.audit} />
        ) : (
          <>
            <Edit
              title="Add record"
              fields={{ Name: "text" }}
              submit={(v) =>
                save((d) => {
                  if (d[k].some((x) => x.title === v.Name))
                    throw Error("Already exists");
                  d[k].push(newEntry(p, today, v.Name));
                }, "Added " + v.Name)
              }
            />
            <Pages items={db[k]} height={28} size={20}>
              {(x) => (
                <div className={between} key={x.id}>
                  <span>{x.title}</span>
                  <Edit
                    title="Rename"
                    fields={{ Name: "text" }}
                    initial={{ Name: x.title }}
                    submit={(v) =>
                      save((d) => {
                        if (
                          d[k].some((y) => y.id !== x.id && y.title === v.Name)
                        )
                          throw Error("Name already exists");
                        d[k].find((y) => y.id === x.id)!.title = v.Name;
                        if (k === "departments") {
                          for (const item of [...d.people, ...d.projects])
                            if (item.dept === x.title) item.dept = v.Name;
                        }
                        if (k === "clients")
                          for (const item of d.projects)
                            if (item.client === x.title) item.client = v.Name;
                        if (k === "types")
                          for (const item of d.teams)
                            if (item.type === x.title) item.type = v.Name;
                      }, "Reference updated")
                    }
                  />
                </div>
              )}
            </Pages>
          </>
        )}
      </Panel>
    </>
  );
}

import { recordId } from "@/domain/model";
