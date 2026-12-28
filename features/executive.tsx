import { Pages } from "@/components/shared/pages";
import {
  useWork,
  Metrics,
  Pick,
  Go,
  Button,
  Panel,
  Drawer,
  Edit,
  choices,
  newEntry,
  between,
  row,
  muted,
} from "@/components/shared/work";
import { DataTable } from "@/components/shared/records";
import { total, allocation, money, fiscal, shift } from "@/domain/model";
import { billing, activeAt } from "@/domain/ops";
import { summary } from "./delivery";
import {
  AreaChart,
  Area,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  CartesianGrid,
} from "recharts";
export function Executive() {
  const { db, projects, people, p, today, path, save } = useWork();
  const staff = people.filter((x) => x.active),
    data = projects.map((pr) => summary(db, pr, today)),
    m = today.slice(0, 7);
  const revenue = (k: string) =>
    projects.reduce((s, x) => s + billing(db, x.id, k), 0);
  const trend = fiscal(today)
    .filter((x) => x <= m)
    .map((k) => ({
      Month: k.slice(5) + "/" + k.slice(2, 4),
      USD: revenue(k) / 100,
    }));
  const prev = revenue(shift(m + "-01", -1)),
    current = revenue(m),
    sum = trend.reduce((s, x) => s + x.USD, 0),
    risk = data.filter((x) => ["At risk", "Critical"].includes(x.Status)),
    fte = staff.map((x) => allocation(db, x.id, today));
  const units = Array.from(new Set(staff.map((x) => x.dept)), (Department) => {
    const people = staff.filter((x) => x.dept === Department),
      items = data.filter((y) => y.Department === Department);
    return {
      Department,
      Headcount: people.length,
      Projects: items.length,
      "At risk": risk.filter((x) => x.Department === Department).length,
      Utilization:
        Math.round(
          people.reduce((s, x) => s + allocation(db, x.id, today), 0) /
            people.length,
        ) + "%",
      USD: items.reduce((s, x) => s + x.USD, 0),
    };
  });
  if (path === "/departments")
    return (
      <DataTable
        title="Department comparison"
        rows={units}
        action={(x) => (
          <Go href={"/business?unit=" + encodeURIComponent(x.Department)}>
            Projects
          </Go>
        )}
      />
    );
  return (
    <>
      <div className={between}>
        <h1 className="text-xl font-semibold">CEO Dashboard</h1>
        <div className={row}>
          <span className={muted}>{m} · Company overview</span>
          <Go href="/matrix">Financial year</Go>
        </div>
      </div>
      <Metrics
        items={[
          [
            "Monthly revenue",
            money(current),
            "/billing",
            prev
              ? ((current / prev - 1) * 100).toFixed(1) + "% vs previous month"
              : "No comparison",
          ],
          [
            "Fiscal revenue",
            money(sum * 100),
            "/matrix",
            trend.length + " reporting months",
          ],
          [
            "Workforce",
            staff.length,
            "/workforce",
            Math.round((fte.filter((x) => !x).length / staff.length) * 100) +
              "% on bench",
          ],
          [
            "Utilization",
            Math.round(fte.reduce((a, b) => a + b, 0) / staff.length) + "%",
            "/departments",
            data.filter((x) => x.Status !== "Completed").length +
              " active projects",
          ],
        ]}
      />
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Panel
          title="Recurring revenue · USD"
          action={<Go href="/billing">Revenue detail</Go>}
        >
          <div className="h-[23dvh] min-h-32 min-w-0 overflow-clip [contain:inline-size]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trend}>
                <defs>
                  <linearGradient id="income" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3978ed" stopOpacity={0.34} />
                    <stop offset="100%" stopColor="#3978ed" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis
                  dataKey="Month"
                  tickLine={false}
                  axisLine={false}
                  fontSize={11}
                />
                <Tooltip
                  contentStyle={{
                    background: "var(--popover)",
                    borderRadius: 12,
                    border: "1px solid var(--border)",
                  }}
                />
                <Area
                  dataKey="USD"
                  type="monotone"
                  stroke="#3978ed"
                  strokeWidth={2}
                  fill="url(#income)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel
          title="Delivery watch"
          action={<Go href="/risks">{risk.length} at risk</Go>}
        >
          <Pages
            items={risk.length ? risk : data}
            height={90}
            reserve={496}
            size={2}
          >
            {(x) => (
              <div key={x.ID} className={between + " border-b py-2"}>
                <div>
                  <strong>{x.Project}</strong>
                  <p className={muted}>
                    {x.Status} · {x.Date} · {x.Defects} defects
                  </p>
                </div>
                <Edit
                  title="Assign follow-up"
                  fields={{
                    Action: "text",
                    Manager: choices(
                      staff.filter((x) => x.roles.includes("Manager")),
                    ),
                    Due: "date",
                  }}
                  initial={{ Due: shift(today, 3) }}
                  submit={(v) =>
                    save((d) => {
                      d.actions.unshift(
                        newEntry(p, v.Due, v.Action, {
                          project: x.ID,
                          owner: v.Manager,
                          by: p.id,
                          category: "Follow-up",
                        }),
                      );
                    }, "Follow-up assigned")
                  }
                />
              </div>
            )}
          </Pages>
        </Panel>
      </div>
      <Panel
        title="Department contribution"
        action={<Go href="/departments">Compare all</Go>}
      >
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {units
            .sort((a, b) => b.USD - a.USD)
            .slice(0, 4)
            .map((x) => (
              <div key={x.Department} className="grid gap-1">
                <strong>
                  {x.Department} · {money(x.USD * 100)}
                </strong>
                <span className={muted}>
                  {x.Headcount} people · {x.Projects} projects
                </span>
                <div className="h-1 rounded bg-muted">
                  <div
                    className="h-full rounded bg-teal-500"
                    style={{
                      width: (100 * x.USD * 100) / (current || 1) + "%",
                    }}
                  />
                </div>
              </div>
            ))}
        </div>
      </Panel>
    </>
  );
}
