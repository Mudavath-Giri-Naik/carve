import { monthDelta } from "./model";
import { useState } from "react";
import {
  ArrowUpRight,
  Clock3,
  Database,
  ShieldCheck,
  Layers,
  Star,
  Users,
  CircleCheck,
  Maximize,
  Minimize,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Pick } from "@/components/shared/picker";
import { ViewTabs } from "@/components/shared/movement";
import {
  Area,
  Line,
  CartesianGrid,
  Legend,
  Bar,
  ComposedChart,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { fiscal, months, rules, sum } from "./model";
import { Details, useHome } from "./shared";
const years = ["FY 2026–27", "FY 2025–26"];
function display(i: number, a: number[], full = false) {
  if (!a) return "—";
  const n = +a[0].toFixed(1);

  return [
    n + "h",
    full
      ? "₹" + Math.round(n).toLocaleString("en-IN")
      : "₹" + +(n / 100000).toFixed(2) + "L",
    n + "%",
    "GA" + rules.grade(n),
    String(n),
    ...Array(4).fill(n + "h"),
    String(n),
  ][i];
}

const metrics = [
  "Hours logged",
  "MRR (₹ lakh)",
  "Allocation (%)",
  "Rating",
  "Client kudos",
  "Work (h)",
  "Rework (h)",
  "Other (h)",
  "Planned (h)",
  "Compliance flags",
];
function annual(previous: boolean, delta: number) {
  return fiscal(previous, delta).map((d) => [
    ...d.slice(0, 5),
    [d[5][0]],
    [d[5][1]],
    [d[0][0] - sum(d[5])],
    [d[6][1]],
    d[7],
  ]);
}
export function MonthSummary({ onOpen }: { onOpen: () => void }) {
  const { s } = useHome(),
    d = annual(false, monthDelta(s))[8];
  return (
    <section className="box glance">
      <div className="line">
        <h2>December at a glance</h2>
        <button className="link push" onClick={onOpen}>
          View performance <ArrowUpRight />
        </button>
      </div>
      <div className="kpis">
        {[0, 2, 1, 3, 4, 9].map((i, j) => (
          <div key={i}>
            <span className="summary-symbol" aria-hidden="true">{[<Clock3 key="hours"/>, <Layers key="allocation"/>, <Database key="mrr"/>, <Star key="rating"/>, <Users key="kudos"/>, <ShieldCheck key="compliance"/>][j]}</span>
            <span className="summary-label">{
              [
                "Hours logged",
                "Allocation",
                "MRR",
                "Rating",
                "Client kudos",
                "Compliance",
              ][j]
            }</span>
            <b>
              {i === 9 && !d[i][0] ? (
                <span className="clear">
                  <CircleCheck />
                  All clear
                </span>
              ) : (
                display(i, d[i])
              )}
            </b>
          </div>
        ))}
      </div>
    </section>
  );
}
export function Performance() {
  const { s, show } = useHome();
  const [fy, year] = useState(years[0]),
    [view, set] = useState("Table"),
    [selected, select] = useState(8),
    [expanded, expand] = useState(false),
    [metric, choose] = useState(0);
  const [large, enlarge] = useState(false);
  const data = annual(fy === years[1], monthDelta(s));
  const avg = metrics.map((_, i) =>
    data[0][i].map((_, j) => sum(data.map((d) => d[i][j])) / data.length),
  );
  const last = selected
    ? data[selected - 1]
    : fy === years[0]
      ? annual(true, 0)[11]
      : undefined;
  const columns = [...months, "Last mo.", "Avg."];
  function value(i: number, j: number) {
    return (j === 13 ? avg : j === 12 ? last : data[j])?.[i];
  }
  function describe(i: number, j: number) {
    const d = j === 12 ? last : data[j],
      v = value(i, j);
    if (!v) return "No reported data";
    return [
      d
        ? "Planned " + d[8][0] + "h · " + (v[0] - d[8][0]) + "h vs plan"
        : "Average time logged",
      "Allocated monthly revenue in INR",
      "Share of available capacity",
      "Demo grade rounded to nearest level",
      "Client acknowledgements",
      "Delivery hours",
      "Revision hours",
      "Other logged time",
      "Capacity plan",
      v[0] ? "Timesheet review" : "No outstanding flags",
    ][i];
  }
  function inspect(i: number, j: number) {
    show(
      columns[j] + " · " + metrics[i],
      <Details
        rows={[
          ["Financial year", fy],
          [metrics[i], display(i, value(i, j)!, true)],
          ["Context", describe(i, j)],
          ["Reporting average", display(i, avg[i], true)],
        ]}
      />,
    );
  }
  function cell(i: number, j: number) {
    const a = value(i, j);
    return a ? (
      <button
        aria-label={columns[j] + " " + metrics[i] + " " + display(i, a, true)}
        title={
          columns[j] + " · " + display(i, a, true) + " · " + describe(i, j)
        }
        onClick={() => inspect(i, j)}
      >
        <span className={i === 3 ? (a[0] < 4.5 ? "warn" : "grade") : ""}>
          {i === 1
            ? (a[0] / 100000).toFixed(1)
            : i === 3
              ? display(i, a)
              : +a[0].toFixed(1)}
        </span>
      </button>
    ) : (
      "—"
    );
  }
  const d = data[selected],
    workload = d.slice(5, 8).map((x) => x[0]);
  return (
    <>
      <section className="box kpis personal-kpis">
        {[Clock3, Layers, Star, Users].map((Icon, i) => (
          <div key={i}>
            <Icon />
            <span>
              {
                ["Hours logged", "MRR contribution", "Rating", "Client kudos"][
                  i
                ]
              }
              <b>
                {i === 0
                  ? d[0][0] + "h / " + d[8][0] + "h"
                  : display(i === 1 ? 1 : i + 1, d[i === 1 ? 1 : i + 1])}
              </b>
            </span>
          </div>
        ))}
      </section>
      <section data-large={large} className="box performance" id="performance">
        <div className="line">
          <h2>Annual performance</h2>
          <div className="tools">
            <Pick
              label="Financial year"
              options={years}
              value={fy}
              onChange={(v) => {
                year(v);
                select(v === years[0] ? 8 : 11);
              }}
            />
            <ViewTabs
              options={["Table", "Chart"]}
              value={view}
              onChange={set}
            />
            <button
              className="link"
              onClick={() =>
                show(
                  fy + " · Monthly averages",
                  <Details
                    rows={metrics.map((m, i) => [m, display(i, avg[i], true)])}
                  />,
                )
              }
            >
              View details <ArrowUpRight />
            </button>
            <button
              aria-label={large ? "Restore table" : "Expand table"}
              onClick={() => enlarge(!large)}
            >
              {large ? <Minimize /> : <Maximize />}
            </button>
          </div>
        </div>
        {view === "Table" ? (
          <>
            <div className="month-summary">
              <div className="line">
                <button
                  aria-label="Previous month"
                  disabled={!selected}
                  onClick={() => select(selected - 1)}
                >
                  <ChevronLeft />
                </button>
                <b>{months[selected]}</b>
                <button
                  aria-label="Next month"
                  disabled={selected >= data.length - 1}
                  onClick={() => select(selected + 1)}
                >
                  <ChevronRight />
                </button>
                <button className="link" onClick={() => expand(!expanded)}>
                  {expanded ? "Hide table" : "Full table"}
                </button>
              </div>
              {metrics.map((m, i) => (
                <div className="summary-item" key={i}>
                  {m}
                  {cell(i, selected)}
                </div>
              ))}
            </div>
            <div className="matrix" data-expanded={expanded}>
              <table>
                <thead>
                  <tr>
                    <th>Metric</th>
                    {columns.map((m, i) => (
                      <th data-lit={i === selected} key={m}>
                        <button
                          disabled={i >= data.length}
                          onClick={() => select(i)}
                        >
                          {m}
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {metrics.map((m, i) => (
                    <tr key={m}>
                      <th>{m}</th>
                      {columns.map((k, j) => (
                        <td key={k} data-lit={j === selected}>
                          {cell(i, j)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="chart">
            <Pick
              label="Performance metric"
              value={metrics[metric]}
              options={metrics}
              onChange={(v) => choose(metrics.indexOf(v))}
            />
            {metric === 9 ? (
              <div className="heat">
                {data.map((d, i) => (
                  <button
                    key={i}
                    className={d[9][0] ? "warn" : "grade"}
                    onClick={() => inspect(9, i)}
                  >
                    {months[i]} · {d[9][0]}
                  </button>
                ))}
              </div>
            ) : (
              <div className="plot">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={data.map((d, i) => ({
                      month: months[i],
                      primary: d[metric][0],
                    }))}
                  >
                    <XAxis dataKey="month" fontSize={11} />
                    <YAxis width={56} fontSize={10} />
                    <Tooltip
                      contentStyle={{
                        background: "var(--popover)",
                        color: "var(--popover-foreground)",
                      }}
                    />
                    {[1, 2, 3].includes(metric) ? (
                      <Area
                        dataKey="primary"
                        name={metrics[metric]}
                        stroke="#0666ff"
                        fill="#0666ff40"
                        dot
                      />
                    ) : (
                      <Bar
                        dataKey="primary"
                        name={metrics[metric].split(" /")[0]}
                        stackId="a"
                        fill="#0666ff"
                      />
                    )}
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        )}
      </section>
      <div className="year-bottom">
        <article>
          <h3>Actual vs planned</h3>
          <div className="trend">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={data.map((m, i) => ({
                  month: months[i],
                  Actual: m[0][0],
                  Planned: m[8][0],
                }))}
              >
                <CartesianGrid vertical={false} stroke="var(--line)" />
                <XAxis dataKey="month" fontSize={11} stroke="var(--mut)" />
                <YAxis
                  domain={["dataMin - 15", "dataMax + 5"]}
                  width={36}
                  fontSize={11}
                  stroke="var(--mut)"
                />
                <Tooltip
                  contentStyle={{
                    background: "var(--card)",
                    borderColor: "var(--line)",
                  }}
                />
                <Legend />
                <Line dataKey="Actual" stroke="var(--blue)" strokeWidth={3} />
                <Line
                  dataKey="Planned"
                  stroke="var(--mut)"
                  strokeDasharray="6 5"
                  dot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </article>
        <article>
          <h3>
            {new Date(2026, selected + 3, 1).toLocaleString("en", {
              month: "long",
            })}{" "}
            workload
          </h3>
          <div className="loadbar">
            {workload.map((v, i) => (
              <button
                key={i}
                onClick={() => inspect(5 + i, selected)}
                style={{ width: (v / d[0][0]) * 100 + "%" }}
              >
                {Math.round((v / d[0][0]) * 100)}%
              </button>
            ))}
          </div>
          <div className="loadkey">
            {workload.map((v, i) => (
              <span key={i}>
                <i />
                {["Work", "Rework", "Other"][i]} · {v}h
              </span>
            ))}
          </div>
        </article>
      </div>
    </>
  );
}
