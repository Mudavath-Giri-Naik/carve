import { Executive } from "./executive";
import { Business } from "@/features/business";
import { Finance } from "@/features/finance";
import { Delivery } from "@/features/delivery";
import { Resources } from "@/features/resources";
import { Quality } from "@/features/quality";
import { Developer } from "@/features/development";
import { Pages } from "@/components/shared/pages";
import { Employee } from "./employee";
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
import { HR } from "./people";
import { month } from "./personal";
import { AdminSummary, Portfolio } from "./organization";
import { format, parseISO, isWeekend } from "date-fns";
import { Progress } from "@/components/ui/progress";
export function Dashboard() {
  const { r } = useWork();
  const View =
    (
      {
        "Vice President": Business,
        "Finance Manager": Finance,
        "Delivery Manager": Delivery,
        "Resource Manager": Resources,
        "QA Engineer": Quality,
        Developer: Developer,
        Employee,
        HR,
        Admin: AdminSummary,
        Manager: Portfolio,
        CEO: Executive,
        "Team Lead": Lead,
      } as Partial<Record<Role, typeof Employee>>
    )[r] || Employee;
  return <View />;
}
function Lead() {
  const { db, p, q, param, today, teams, name, save } = useWork(),
    t = teams.find((x) => x.id === q("team")) || teams[0],
    sprint = q("sprint", "Sprint 12");
  if (!t) return <Panel>No teams assigned</Panel>;
  const match = (x: Entry) =>
      t.projects.includes(x.project!) && x.sprint === sprint,
    tasks = db.tasks.filter(match),
    g = db.goals.filter(match),
    b = db.bugs.filter(match);
  return (
    <>
      <h1 className="text-xl font-semibold">Team Lead Dashboard</h1>
      <div className={row}>
        <Pick
          label="Team"
          options={choices(teams)}
          value={t.id}
          onChange={(team) => param({ team })}
        />
        <Pick
          label="Sprint"
          options={Array.from(
            new Set([
              ...(db.operations || [])
                .filter(
                  (x) =>
                    x.category === "Sprint" && t.projects.includes(x.project!),
                )
                .map((x) => x.title),
              "Sprint 12",
              "Sprint 11",
            ]),
          )}
          value={sprint}
          onChange={(sprint) => param({ sprint })}
        />
        <Go href={"/projects?project=" + t.projects[0] + "&sprint=" + sprint}>
          Manage sprint
        </Go>
      </div>
      <Metrics
        items={[
          [
            "Sprint health",
            health(g, tasks, b, Number(db.prefs[p.id]?.Penalty ?? 5)) ?? "—",
          ],
          [
            "Completed goals",
            g.filter((x) => x.status === "Done").length + " / " + g.length,
          ],
          [
            "Overdue",
            tasks.filter((x) => x.date < today && x.status !== "Done").length,
            "/projects?tab=Task%20board",
          ],
          [
            "Open defects",
            b.filter((x) => x.status !== "Resolved").length,
            "/projects?tab=Bugs",
          ],
        ]}
      />
      <Panel title="Workload & monthly evaluations">
        <Pages
          items={t.members.filter((id) => id !== p.id)}
          size={5}
          reserve={490}
          height={42}
        >
          {(id) => {
            const m = today.slice(0, 7),
              review = db.ratings.find(
                (x) => x.owner === id && x.date.startsWith(m),
              );
            return (
              <div key={id} className={between}>
                <strong>{name(id)}</strong>
                {total(tasks.filter((x) => x.owner === id))}h planned ·{" "}
                {month(db, id, m, today).Missing} missing entries
                <Drawer title={name(id)} trigger="Review time">
                  <List
                    items={db.logs.filter(
                      (x) => x.owner === id && x.date.startsWith(m),
                    )}
                    render={(x) => (
                      <Button
                        onClick={() =>
                          save((d) => {
                            d.logs.find((y) => y.id === x.id)!.status =
                              "Reviewed";
                          })
                        }
                      >
                        {x.amount} min · Review
                      </Button>
                    )}
                  />
                </Drawer>
                {review ? (
                  <Go href="/workload">{review.status}</Go>
                ) : (
                  <Edit
                    title="Submit rating"
                    fields={{
                      Score: "number",
                      Grade: ["GA1", "GA2", "GA3"],
                      Achievements: "text",
                      Feedback: "text",
                    }}
                    submit={(v) => {
                      if (+v.Score < 1 || +v.Score > 5)
                        throw Error("Score must be 1–5");
                      return save((d) => {
                        d.ratings.push(
                          newEntry(p, today, v.Grade, {
                            owner: id,
                            amount: +v.Score,
                            by: p.id,
                            notes: v.Achievements + " · " + v.Feedback,
                            status: "Submitted",
                          }),
                        );
                      }, "Rating submitted");
                    }}
                  />
                )}
              </div>
            );
          }}
        </Pages>
      </Panel>
      <Panel title="Delivery deadlines">
        <List size={3} items={tasks.filter((x) => x.status !== "Done")} />
      </Panel>
    </>
  );
}
