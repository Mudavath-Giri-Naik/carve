import { basic } from "./model";
import { useState } from "react";
import {
  Layers,
  ChartColumn,
  Clock3,
  Users,
  UserRound,
  Target,
  Bug,
  SquareCheck,
  ArrowUpRight,
} from "lucide-react";
import { Pick } from "@/components/shared/picker";
import {
  categories,
  colors,
  people,
  projects,
  sum,
  pct,
  stats,
  week,
  rules,
} from "./model";
import { Details, Meter, Ring, useHome } from "./shared";
import { motion } from "motion/react";
import { format, addDays, parseISO } from "date-fns";
import { demoDate } from "./model";
function Distribution({
  values,
  mine = false,
}: {
  values: number[];
  mine?: boolean;
}) {
  const [hot, hover] = useState(-1),
    { show, s } = useHome(),
    total = sum(values);
  const Icon = mine ? UserRound : Users;
  if (!total)
    return (
      <article>
        <h3>{mine ? "My" : "Team"} time by category</h3>
        <p>No logged hours for this project.</p>
      </article>
    );
  function entries(i: number) {
    const p = projects[s.project],
      extra = s.logs.filter((l) => l.project === s.project && l.category === i);
    show(
      p.name + " · " + categories[i],
      <Details
        rows={[
          [
            "Your earlier entries",
            p.mine[i] -
              sum(
                (s.hiddenDays ?? [])
                  .flatMap(basic)
                  .filter((l) => l.project === s.project && l.category === i)
                  .map((l) => l.hours),
              ) +
              "h",
          ],
          ...(!mine
            ? [
                ["Other team members", p.team[i] - p.mine[i] + "h"] as [
                  string,
                  string,
                ],
              ]
            : []),
          ...extra.map((l, j): [string, string] => [
            week[l.day] + " · Entry " + (j + 1),
            l.hours + "h",
          ]),
          ["Total", values[i] + "h"],
        ]}
      />,
    );
  }
  return (
    <article>
      <h3>
        <Icon />
        {mine ? "My" : "Team"} time by category · {total}h
      </h3>
      <div className="segments" onMouseLeave={() => hover(-1)}>
        {values.map((v, i) => (
          <motion.button
            key={i}
            aria-label={categories[i] + " " + v + " hours"}
            title={
              categories[i] +
              " · " +
              v +
              "h · " +
              ((100 * v) / total).toFixed(1) +
              "%"
            }
            onMouseEnter={() => hover(i)}
            onClick={() => entries(i)}
            animate={{
              width: (100 * v) / total + "%",
              opacity: hot < 0 || hot === i ? 1 : 0.54,
            }}
            style={{ background: colors[i] }}
          >
            {pct(v, total) >= 9 ? pct(v, total) + "%" : ""}
          </motion.button>
        ))}
      </div>
      <div className="legend">
        {values.map((v, i) => (
          <button
            key={i}
            data-lit={hot === i}
            onMouseEnter={() => hover(i)}
            onMouseLeave={() => hover(-1)}
            onClick={() => entries(i)}
          >
            <i style={{ background: colors[i] }} />
            {categories[i]}
            <b>{v}h</b>
          </button>
        ))}
      </div>
    </article>
  );
}
export function ProjectPerformance({ overview }: { overview?: () => void }) {
  const { s, update, show } = useHome(),
    {
      p,
      row: a,
      sprints,
      completion,
      health,
      spent,
      hours,
      mine,
      team,
    } = stats(s);
  const sprint = "Sprint " + (p.first + s.sprint),
    active = s.sprint === sprints.length - 1;
  const end = addDays(
    parseISO(demoDate),
    4 - 14 * (sprints.length - 1 - s.sprint),
  );
  function inspect() {
    show(
      p.name + " · " + sprint,
      <>
        <Details
          rows={[
            ["Status", active ? "Active" : "Closed"],
            [
              "Sprint window",
              format(addDays(end, -13), "d MMM") + " – " + format(end, "d MMM"),
            ],
            ["Days remaining", active ? 4 : 0],
            ["Stage", active ? "Verification" : "Released"],
            ["Gate", a[13] ? "Review required" : "Cleared"],
            ["Goals", a[4] + " complete · " + (a[5] - a[4]) + " open"],
            ["My task board", a[2] + " / " + a[3] + " complete"],
            ["My & team performance", a[8] + "h / " + a[10] + "h delivered"],
            ["Bugs", a[13] + " open · " + (a[13] > 3 ? 1 : 0) + " critical"],
            ["Delivered / planned", a[10] + " / " + a[11] + "h"],
            ["Team completion", completion + "%"],
            ["Sprint health", health + "%"],
            ["Project to date", spent + " / " + p.sow + "h"],
          ]}
        />
        <p className="text-xs text-muted-foreground">
          Demo completion weights goals at 40% and tasks at 60%. Health uses 60%
          goals and 40% tasks, less {rules.bugPenalty} points per open bug.
        </p>
      </>,
    );
  }
  return (
    <section
      id="project-performance"
      className={overview ? "sprint-preview box" : "project"}
    >
      <div className="line">
        {overview && <h2>My current sprint</h2>}
        <div className="tools">
          <Pick
            label="Project"
            value={p.name}
            options={projects.map((p) => p.name)}
            onChange={(name) => {
              const project = projects.findIndex((p) => p.name === name);
              update({ project, sprint: projects[project].sprints.length - 1 });
            }}
          />
          <Pick
            label="Sprint"
            value={sprint}
            options={sprints.map((_, i) => "Sprint " + (p.first + i))}
            onChange={(v) =>
              update({ sprint: Number(v.split(" ")[1]) - p.first })
            }
          />
          <span className="sprint-state">{active ? "Active" : "Closed"}</span>
          {!overview && (
            <span className="sprint-meta">
              {active ? "4 days left" : "Finished"}　 |　 {hours.length} members
            </span>
          )}
          <button className="link push" onClick={overview || inspect}>
            {overview ? "View project" : "View details"} <ArrowUpRight />
          </button>
        </div>
      </div>
      {overview ? (
        <>
          <div className="sprint-kpis">
            {["My goals", "My tasks", "Team progress", "SOW used"].map(
              (label, i) => {
                const v = [
                  pct(a[0], a[1]),
                  pct(a[2], a[3]),
                  completion,
                  pct(spent, p.sow),
                ][i];
                return (
                  <div key={label}>
                    <span className="sprint-label">{[<Target key="goals"/>, <SquareCheck key="tasks"/>, <ChartColumn key="progress"/>, <Layers key="sow"/>][i]}{label}</span>
                    <b>{i < 2 ? a[i * 2] + "/" + a[i * 2 + 1] : v + "%"}</b>
                    <Meter value={v} />
                  </div>
                );
              },
            )}
          </div>
          <p>
            {active ? "4 days left" : "Sprint closed"}　·　{a[12]} open bug
            {a[12] === 1 ? "" : "s"}　·　{hours.length} team members
          </p>
        </>
      ) : (
        <div className="tiles" key={p.name}>
          <article>
            <h3>
              <Layers /> {active ? "Current sprint" : sprint}{" "}
              <small>Compare You and Team ({hours.length})</small>
            </h3>
            <table>
              <thead>
                <tr>
                  <th>Metric</th>
                  <th>You</th>
                  <th>Team ({hours.length})</th>
                </tr>
              </thead>
              <tbody>
                {["Goals", "Tasks", "Task hours", "Bugs open"].map((k, i) => (
                  <tr key={k}>
                    <th>{k}</th>
                    {[
                      [0, 4],
                      [2, 6],
                      [8, 10],
                      [12, 13],
                    ][i].map((j) => (
                      <td key={j}>
                        {a[j]}
                        {i < 3 && (
                          <>
                            {" "}
                            / {a[j + 1]}
                            {i === 2 ? "h" : ""}{" "}
                            <Meter value={pct(a[j], a[j + 1])} />
                          </>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <button
              onClick={inspect}
              aria-label="Inspect team"
              className="completion"
            >
              <span>
                Team completion <b>{completion}%</b>
                <Meter value={completion} />
              </span>
              Inspect team <ArrowUpRight />
            </button>
          </article>
          <article>
            <h3>
              <ChartColumn />
              Sprint throughput <small>Finished / assigned</small>
            </h3>
            <table className="through">
              <thead>
                <tr>
                  {[
                    "Sprint",
                    "Your goals",
                    "Your tasks",
                    "Team goals",
                    "Team tasks",
                  ].map((x) => (
                    <th key={x}>{x}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sprints.map((r, i) => (
                  <tr
                    key={i}
                    data-lit={s.sprint === i}
                    onClick={() => update({ sprint: i })}
                  >
                    <td>
                      <button aria-label={"Select sprint " + (p.first + i)}>
                        S{p.first + i}
                      </button>
                    </td>
                    {[0, 2, 4, 6].map((j) => (
                      <td key={j}>
                        {r[j]} / {r[j + 1]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </article>
          <article>
            <h3>
              <Clock3 />
              SOW & work hours <small>Project to date</small>
            </h3>
            <div className="sow">
              <Ring used={spent} total={p.sow} label="used" />
              <div>
                {[
                  "Total SOW",
                  "Spent",
                  spent > p.sow ? "Overrun" : "Remaining",
                ].map((label, i) => (
                  <div
                    key={i}
                    title={i ? "Logged project hours" : "Statement of Work"}
                  >
                    <i />
                    {label}
                    <b>
                      {[p.sow, spent, Math.abs(p.sow - spent)][
                        i
                      ].toLocaleString()}
                      h
                    </b>
                  </div>
                ))}
              </div>
            </div>
            <div className="breakdown">
              {[Target, SquareCheck, Bug].map((Icon, i) => (
                <div key={i}>
                  <Icon />
                  {["Goal hours", "Tasks done", "Bugs"][i]}
                  <b>
                    {[p.goals, sum(p.team) - p.goals - p.team[4], p.team[4]][i]}
                    h
                  </b>
                </div>
              ))}
            </div>
          </article>
          <Distribution values={mine} mine />
          <article>
            <h3>
              <Users />
              Individual contribution{" "}
              <small>Share of {p.sow.toLocaleString()} SOW hours</small>
            </h3>
            <div className="legend people">
              {hours.map((v, i) => (
                <button
                  key={i}
                  data-lit={i === 3}
                  onClick={() =>
                    show(
                      people[i] + " · " + p.name,
                      <Details
                        rows={[
                          ["Logged", v + "h"],
                          ["Share of SOW", pct(v, p.sow) + "%"],
                          ["Share of team time", pct(v, spent) + "%"],
                        ]}
                      />,
                    )
                  }
                >
                  {people[i]}
                  <Meter value={pct(v, Math.max(...hours))} />
                  <b>{v}h</b>
                  {pct(v, p.sow)}%
                </button>
              ))}
            </div>
          </article>
          <Distribution values={team} />
        </div>
      )}
    </section>
  );
}
