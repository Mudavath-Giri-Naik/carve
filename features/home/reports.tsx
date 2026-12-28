import { useState, type ReactNode } from "react";
import {
  Trophy,
  Star,
  Building2,
  Users,
  Award,
  Layers,
  Calendar,
  Laptop,
  Target,
  Coins,
  User,
  Folder,
  Lock,
  CircleCheck,
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  type LucideIcon,
} from "lucide-react";
import { Pick, Export } from "@/components/shared/work";
import { ViewTabs } from "@/components/shared/movement";
import { Find, WorkTabs, projectNames } from "./work-ui";
import { useHome, Details } from "./shared";
import {
  projects,
  months,
  allocations,
  fiscal,
  sum,
  pct,
  categories,
  type HomeState,
} from "./model";
import { entries } from "./time-data";
import "./reports.css";

const money = (v: number) => "₹" + v.toLocaleString("en-IN");
const years = ["FY 2026–27", "FY 2025–26"];
const full =
  "April May June July August September October November December January February March".split(
    " ",
  );
const groups = ["Work", "Rework", "Other"];
const colors = ["var(--blue)", "var(--gold)", "var(--violet)", "var(--green)"];
const definitions = [
  "Significant improvement needed",
  "Below expectations",
  "Partially meets expectations",
  "Meets expectations",
  "Meets all and exceeds some expectations",
  "Consistently exceeds expectations",
];
type Stat = [LucideIcon, string, ReactNode, string?, string?];
function Summary({ items }: { items: Stat[] }) {
  return (
    <div className="rp-box rp-stats">
      {items.map(([Icon, label, value, note, tint]) => (
        <div key={label}>
          <Icon style={{ color: tint || colors[0] }} />
          <div>
            {label}
            <strong>{value}</strong>
            {note && <small>{note}</small>}
          </div>
        </div>
      ))}
    </div>
  );
}
const messages: [string, string, number, string, number][] = [
  [
    "Maya Chen",
    "Client",
    18,
    "The new login flow made onboarding much easier for our team.",
    0,
  ],
  [
    "Ravi Kumar",
    "Squad",
    16,
    "Thanks for pairing with me to fix the session timeout.",
    0,
  ],
  [
    "Priya Shah",
    "Internal",
    14,
    "Your API checklist caught three issues before release.",
    0,
  ],
  ["Sam Lee", "Client", 11, "Our checkout is much faster on mobile now.", 1],
  ["Neha Rao", "Internal", 8, "Your reporting demo helped the whole team.", 2],
  [
    "Alex Park",
    "Client",
    3,
    "The new filters cut our weekly reporting time in half.",
    2,
  ],
  ["Ana Roy", "Client", 2, "The order summary is much easier to read.", 1],
  ["Leo King", "Client", 1, "Thanks for walking us through the release.", 0],
  ["Ada Jain", "Client", 1, "We can now export each report in one step.", 2],
];
function Praise({ index, count }: { index: number; count: number }) {
  const { show } = useHome();
  const [q, search] = useState(""),
    [tab, set] = useState("All praise"),
    [project, pick] = useState(projectNames[0]);
  const list = messages.slice(0, count + 3);
  const totals = {
    "All praise": list.length,
    Client: count,
    Internal: 2,
    Squad: 1,
  };
  const rows = list.filter(
    ([name, type, , text, i]) =>
      (tab === "All praise" || tab === type) &&
      (project === projectNames[0] || project === projects[i].name) &&
      [name, text, projects[i].name]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  return (
    <>
      <Summary
        items={[
          [Trophy, "Total recognitions", list.length, "", colors[1]],
          [Star, "Client kudos", count],
          [Building2, "Internal kudos", 2, "", colors[2]],
          [Users, "Squad kudos", 1, "", colors[3]],
        ]}
      />
      <div className="work-tools">
        <WorkTabs items={totals} value={tab} set={set} />
        <Find label="Search praise" value={q} set={search} />
        <Pick
          label="Project"
          value={project}
          options={projectNames}
          onChange={pick}
        />
      </div>
      <div className="praise-grid">
        {rows.map(([name, type, day, text, i]) => (
          <button
            key={name}
            className="rp-box praise"
            data-type={type}
            onClick={() =>
              show(
                name,
                <Details
                  rows={[
                    ["Source", type],
                    ["Project", projects[i].name],
                    ["Message", text],
                    ["Date", day + " " + full[index] + " 2026"],
                  ]}
                />,
              )
            }
          >
            <span className="rp-row">
              <b className="rp-face">{name.split(" ").map((x) => x[0])}</b>
              <strong>{name}</strong>
              <em>{type}</em>
              <small>
                {day} {months[index]}
              </small>
            </span>
            <span className="rp-quote">{text}</span>
            <span className="rp-row">
              <Folder />
              {projects[i].name}
            </span>
          </button>
        ))}
        {!rows.length && <p>No praise matches these filters.</p>}
      </div>
    </>
  );
}
type Series = ReturnType<typeof fiscal>;
type Props = {
  data: Series;
  index: number;
  select: (i: number) => void;
  date: string;
};
function Ratings({ data, index, select, date }: Props) {
  const { show } = useHome();
  const grades = data.map((x) => x[3][0]),
    grade = grades[index],
    avg = Math.round(sum(grades) / grades.length);
  const review = date === "December 2026";
  return (
    <>
      <Summary
        items={[
          [
            Award,
            "Average rating",
            <span key="avg" className="grade">
              GA{avg}
            </span>,
          ],
          [
            Layers,
            "Latest rating",
            <span key="latest" className="grade">
              GA{grades.at(-1)}
            </span>,
          ],
          [Calendar, "Months rated", grades.length],
        ]}
      />
      <h2>Monthly ratings</h2>
      <div className="rp-months">
        {months.map((m, i) => (
          <button
            className="rp-box"
            key={m}
            disabled={!data[i]}
            aria-pressed={index === i}
            onClick={() => select(i)}
          >
            {m}
            <strong>{grades[i] ? "GA" + grades[i] : "—"}</strong>
          </button>
        ))}
      </div>
      <section className="rp-box rp-review">
        <div className="rp-row">
          <h2>{date} review</h2>
          <em>
            <Lock /> Read only
          </em>
        </div>
        <div className="rp-content" key={date}>
          <div>
            <b>GA{grade}</b>
            <div>{definitions[grade - 1]}.</div>
            <div className="rp-row">
              <span className="rp-face">PS</span> Priya Shah · Team Lead
            </div>
          </div>
          <div>
            <h3>Achievements</h3>
            <div className="rp-row">
              <CircleCheck />
              {review
                ? "Completed 9 of 12 Atlas Portal tasks."
                : "Logged " +
                  data[index][0][0] +
                  " hours across three projects."}
            </div>
            <div className="rp-row">
              <CircleCheck />
              Received {data[index][4][0]} client kudos.
            </div>
            <h3>Team lead feedback</h3>
            <i>
              “
              {review
                ? "Your API checklist caught issues before release. Share it with the squad and add examples for new joiners."
                : grade === 4
                  ? "Review edge cases earlier in the sprint and check in with QA before handoff."
                  : "Strong delivery and clear updates across the sprint. Keep sharing release notes with QA."}
              ”
            </i>
          </div>
        </div>
      </section>
      <div className="rp-box rp-scale">
        <h2>GA scale</h2>
        <div>
          {definitions.map((text, i) => (
            <span
              key={text}
              title={text}
              style={{
                color: [
                  "#ee665b",
                  "var(--gold)",
                  "var(--gold)",
                  "var(--green)",
                  "var(--green)",
                  "var(--green)",
                ][i],
              }}
              data-current={i + 1 === grade}
            >
              GA{i + 1}
            </span>
          ))}
        </div>
        <button
          className="link"
          onClick={() =>
            show(
              "Grade definitions",
              <Details
                rows={definitions.map((text, i) => ["GA" + (i + 1), text])}
              />,
            )
          }
        >
          View grade definitions <ArrowUpRight />
        </button>
      </div>
    </>
  );
}
type Line = {
  Date: string;
  Task: string;
  Project: string;
  Type: string;
  Group: string;
  Hours: number;
};
function ledger(s: HomeState, i: number, previous: boolean, d: number[][]) {
  const lines: Line[] = [];
  function add(
    day: number,
    title: string,
    project: number,
    category: number,
    hours: number,
  ) {
    lines.push({
      Date: day + " " + months[i],
      Task: title,
      Project: projects[project].name,
      Type: categories[category],
      Group:
        groups[category === 4 ? 1 : category === 3 || category === 5 ? 2 : 0],
      Hours: hours,
    });
  }
  if (!previous && i === 8) {
    for (let day = 17; day >= -13; day--)
      for (const x of entries(s, day))
        add(
          day + 14,
          x.title || categories[x.category],
          x.project,
          x.category,
          x.hours,
        );
    for (const day of [17, 16, 15, 14])
      add(
        day,
        [
          "Session management",
          "Profile settings",
          "Report filters",
          "API integration",
        ][17 - day],
        day % 3,
        0,
        8,
      );
    add(17, "Fix login error", 0, 4, 2);
    add(17, "Sprint review", 0, 3, 1);
    add(16, "Cart error handling", 1, 4, 3);
    add(15, "Fix report totals", 2, 4, 3);
    add(14, "Release notes", 0, 5, 1);
    lines.sort(
      (a, b) =>
        parseInt(b.Date) - parseInt(a.Date) ||
        Number(a.Group === "Work") - Number(b.Group === "Work"),
    );
  } else {
    const hours = [...d[5], d[0][0] - sum(d[5])];
    hours.forEach((h, g) => {
      const n = [18, 3, 6][g];
      for (let j = 0; j < n; j++)
        add(
          26 - j,
          [
            "Authentication flow",
            "Cart validation",
            "Report filters",
            "Fix login error",
            "Sprint review",
          ][g === 0 ? j % 3 : g + 2],
          j % 3,
          [0, 4, 3][g],
          Math.floor(h / n) + Number(j < h % n),
        );
    });
    lines.sort((a, b) => parseInt(b.Date) - parseInt(a.Date));
  }
  return lines;
}
function Entries({ lines, index }: { lines: Line[]; index: number }) {
  const [q, search] = useState(""),
    [project, pick] = useState(projectNames[0]),
    [group, choose] = useState("All groups"),
    [page, jump] = useState(0);
  const rows = lines.filter(
    (x) =>
      (project === projectNames[0] || project === x.Project) &&
      (group === "All groups" || group === x.Group) &&
      Object.values(x).join(" ").toLowerCase().includes(q.trim().toLowerCase()),
  );
  const last = Math.max(0, Math.ceil(rows.length / 4) - 1),
    start = Math.min(last, page) * 4;
  return (
    <>
      <div className="work-tools">
        <h2>{full[index]} entries</h2>
        <Find
          label="Search entries"
          value={q}
          set={(v) => {
            search(v);
            jump(0);
          }}
        />
        <Pick
          label="Project"
          options={projectNames}
          value={project}
          onChange={(v) => {
            pick(v);
            jump(0);
          }}
        />
        <Pick
          label="Group"
          options={["All groups", ...groups]}
          value={group}
          onChange={(v) => {
            choose(v);
            jump(0);
          }}
        />
      </div>
      <div className="rp-box rp-list">
        <div>
          {["Date", "Task", "Project", "Type", "Group", "Hours"].map((x) => (
            <span key={x}>{x}</span>
          ))}
        </div>
        {rows.slice(start, start + 4).map((x, i) => (
          <div key={i}>
            <span>{x.Date}</span>
            <strong>{x.Task}</strong>
            <span>{x.Project}</span>
            <span>{x.Type}</span>
            <em style={{ color: colors[groups.indexOf(x.Group)] }}>
              {x.Group}
            </em>
            <span>{x.Hours}h</span>
          </div>
        ))}
        <footer className="rp-row">
          <span>
            {rows.length
              ? start +
                1 +
                "–" +
                Math.min(start + 4, rows.length) +
                " of " +
                rows.length +
                " entries"
              : "No matching entries"}
          </span>
          <button
            aria-label="Previous page"
            disabled={!start}
            onClick={() => jump(page - 1)}
          >
            <ChevronLeft />
          </button>
          {Array.from({ length: last + 1 }, (_, i) => i).map((i) =>
            i === 0 || i === last || Math.abs(i - page) <= 1 ? (
              <button key={i} aria-pressed={page === i} onClick={() => jump(i)}>
                {i + 1}
              </button>
            ) : Math.abs(i - page) === 2 ? (
              <span key={i}>…</span>
            ) : null,
          )}
          <button
            aria-label="Next page"
            disabled={page >= last}
            onClick={() => jump(page + 1)}
          >
            <ChevronRight />
          </button>
        </footer>
      </div>
    </>
  );
}
function Trend({
  data,
  index,
  select,
  capacity,
}: {
  data: Series;
  index: number;
  select: Props["select"];
  capacity: boolean;
}) {
  const [view, set] = useState(capacity ? "Table" : "Chart");
  const labels = capacity
    ? ["Work (h)", "Rework (h)", "Other (h)", "Actual (h)", "Planned (h)"]
    : ["MRR (₹ lakh)", "Allocation (%)"];
  const values = data.map((d) =>
    capacity
      ? [...d[5], +(d[0][0] - sum(d[5])).toFixed(2), ...d[6]]
      : [d[1][0] / 100000, d[2][0]],
  );
  return (
    <section className="rp-box rp-trend">
      <div className="rp-row">
        <div>
          <h2>{capacity ? "Capacity by month" : "Monthly billing credit"}</h2>
          {!capacity && <p>₹ in lakhs</p>}
        </div>
        <ViewTabs options={["Table", "Chart"]} value={view} onChange={set} />
      </div>
      {view === "Chart" ? (
        <div className="rp-bars">
          {months.map((m, i) => {
            const v = values[i]?.[capacity ? 3 : 0];
            return (
              <button
                key={m}
                disabled={!values[i]}
                aria-pressed={i === index}
                onClick={() => select(i)}
              >
                <i
                  style={{
                    height:
                      ((v || 0) * 76) /
                        (capacity
                          ? Math.max(180, ...values.map((a) => a[3]))
                          : 4) +
                      "%",
                  }}
                >
                  <span>
                    {v == null ? "—" : capacity ? v + "h" : v.toFixed(1)}
                  </span>
                </i>
                {m}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="rp-matrix">
          <table className="rp-mobile">
            <thead>
              <tr>
                <th>Month</th>
                {(capacity
                  ? ["Work", "Rework", "Other", "Actual", "Plan"]
                  : labels
                ).map((x) => (
                  <th key={x}>{x}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {months.map((m, i) => (
                <tr key={m} data-lit={index === i}>
                  <th>
                    <button disabled={!data[i]} onClick={() => select(i)}>
                      {m}
                    </button>
                  </th>
                  {labels.map((l, j) => (
                    <td key={l}>{values[i]?.[j] ?? "—"}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <table>
            <thead>
              <tr>
                <th>Metric</th>
                {months.map((m, i) => (
                  <th key={m} data-lit={index === i}>
                    <button disabled={!data[i]} onClick={() => select(i)}>
                      {m}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {labels.map((x, j) => (
                <tr key={x}>
                  <th>{x}</th>
                  {months.map((m, i) => (
                    <td key={m} data-lit={index === i}>
                      {values[i]?.[j] ?? "—"}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
function Allocation({ data, index, date }: Props) {
  const { show } = useHome();
  const d = data[index],
    total = d[2][0],
    fee = d[1][0],
    shares = allocations.map((v, i) => (i === 2 ? v + total - 100 : v));
  const credits = shares.map((v) => Math.round((v * fee) / total));
  credits[2] += fee - sum(credits);
  return (
    <section className="rp-box rp-allocation">
      <h2>{date} · Project allocation</h2>
      <div>
        <div
          className="rp-ring"
          style={{
            background:
              "conic-gradient(#0785ff 0 " +
              6000 / total +
              "%,#a378ff 0 " +
              8500 / total +
              "%,#00bfa8 0)",
          }}
        >
          <b>{total}%</b>
        </div>
        <div>
          <table>
            <thead>
              <tr>
                <th>Project</th>
                <th>Allocation</th>
                <th>FTE</th>
                <th>Billing credit</th>
              </tr>
            </thead>
            <tbody>
              {[...shares, total].map((v, i) => {
                const amount = money(credits[i] ?? fee);
                return (
                  <tr key={i}>
                    <td>
                      {i === 3 ? (
                        "Total"
                      ) : (
                        <button
                          onClick={() =>
                            show(
                              projects[i].name,
                              <Details
                                rows={[
                                  ["Month", date],
                                  ["Project share", v + " / " + total],
                                  ["Monthly credit", amount],
                                  ["All projects", money(fee)],
                                ]}
                              />,
                            )
                          }
                        >
                          <i
                            style={{
                              background: ["#0785ff", "#a378ff", "#00bfa8"][i],
                            }}
                          />
                          {projects[i].name}
                        </button>
                      )}
                    </td>
                    <td>{v}%</td>
                    <td>{(v / 100).toFixed(2)}</td>
                    <td>{amount}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p>
            100% equals one full-time assignment. Billing credit is split by
            allocation.
          </p>
        </div>
      </div>
    </section>
  );
}
export function Insights({ page }: { page: string }) {
  const { s } = useHome();
  const [year, setYear] = useState(years[0]),
    [index, select] = useState(8);
  const previous = year === years[1],
    capacity = page === "Work & Capacity",
    ratings = page === "Resource Ratings",
    praise = page === "Recognition",
    billing = page === "MRR & Allocation";
  const data = fiscal(previous, 0);
  const ledgers = capacity ? data.map((d, i) => ledger(s, i, previous, d)) : [];
  ledgers.forEach((lines, i) => {
    const totals = groups.map(
      (g) =>
        +sum(lines.filter((x) => x.Group === g).map((x) => x.Hours)).toFixed(2),
    );
    data[i][5] = totals.slice(0, 2);
    data[i][0][0] = data[i][6][0] = +sum(totals).toFixed(2);
  });
  const dateAt = (i: number) =>
    full[i] + " " + (2026 - Number(previous) + Number(i > 8));
  const date = dateAt(index),
    props = { data, index, select, date },
    d = data[index],
    actual = d[0][0],
    planned = d[6][1],
    lines = ledgers[index] || [];
  const values = [...d[5], +(actual - sum(d[5])).toFixed(2)];
  const stats: Stat[] = values.map((v, i) => [
    [Laptop, Layers, Calendar][i],
    groups[i],
    v + "h · " + pct(v, actual) + "%",
    [
      lines.filter((x) => x.Type === "Development").length + " dev tasks",
      lines.filter((x) => x.Group === "Rework").length + " bugs fixed",
      "Meetings & ops",
    ][i],
    colors[i],
  ]);
  stats.push([
    Target,
    "Actual / planned",
    <span key="actual">
      <span>{actual}h</span> / {planned}h{" "}
      <progress aria-label="Capacity used" max={planned} value={actual} />
    </span>,
    pct(actual, planned) + "% utilized",
  ]);
  const output: Record<string, string | number>[] = capacity
    ? lines
    : ratings
      ? data.map((x, i) => ({
          Month: dateAt(i),
          Grade: "GA" + x[3][0],
          Kudos: x[4][0],
        }))
      : data.map((x, i) => ({
          Month: dateAt(i),
          MRR: x[1][0],
          "Allocation (%)": x[2][0],
        }));
  return (
    <div className="employee-work reports">
      <div className="work-heading">
        <div>
          <h1>{page}</h1>
          {billing && <p>Monthly recurring revenue and billing credit.</p>}
        </div>
        <div className="work-tools">
          {!praise && (
            <Pick
              label="Fiscal year"
              options={years}
              value={year}
              onChange={(v) => {
                setYear(v);
                select(v === years[0] ? 8 : 11);
              }}
            />
          )}
          {(capacity || praise) && (
            <Pick
              label="Report month"
              options={data.map((_, i) => dateAt(i))}
              value={date}
              onChange={(v) =>
                select(data.findIndex((_, i) => dateAt(i) === v))
              }
            />
          )}
          {!praise && (
            <Export label="Export Excel" title={page} data={output} />
          )}
        </div>
      </div>
      {praise ? (
        <Praise index={index} count={d[4][0]} />
      ) : ratings ? (
        <Ratings {...props} />
      ) : (
        <>
          <Summary
            items={
              capacity
                ? stats
                : [
                    [Coins, full[index] + " MRR", money(d[1][0])],
                    [
                      User,
                      full[index] + " allocation",
                      d[2][0] + "%",
                      (d[2][0] / 100).toFixed(2) + " FTE",
                    ],
                    [
                      Calendar,
                      "Avg. allocation",
                      (sum(data.map((x) => x[2][0])) / data.length).toFixed(1) +
                        "%",
                      data.length + " active months",
                    ],
                    [
                      Layers,
                      "FY billing to date",
                      money(sum(data.map((x) => x[1][0]))),
                    ],
                  ]
            }
          />
          <Trend {...props} capacity={capacity} />
          {capacity ? (
            <Entries key={date} lines={lines} index={index} />
          ) : (
            <Allocation {...props} />
          )}
        </>
      )}
    </div>
  );
}
