import {
  useWork,
  Metrics,
  Pick,
  Go,
  Button,
  Panel,
  Drawer,
  between,
  row,
} from "@/components/shared/work";
import { DataTable, Breakdown } from "@/components/shared/records";
import { total, allocation, money, fiscal, shift, Entry } from "@/domain/model";
import { billing, available } from "@/domain/ops";
import { summary } from "./delivery";
export function Business() {
  const { db, p, r, path, people, projects, q, param, today } = useWork();
  const dept = r === "Vice President" ? p.dept : q("unit"),
    m = today.slice(0, 7),
    prev = shift(m + "-01", -1).slice(0, 7);
  const units = Array.from(new Set(people.map((x) => x.dept))),
    staff = people.filter((x) => x.active && (!dept || x.dept === dept)),
    portfolio = projects.filter((x) => !dept || x.dept === dept);
  const ids = new Set(staff.map((x) => x.id)),
    linked = (x: Entry) => ids.has(x.owner);
  const revenue = (month: string) =>
    portfolio.reduce((s, x) => s + billing(db, x.id, month), 0);
  const base = revenue(prev),
    growth = base ? ((revenue(m) / base - 1) * 100).toFixed(1) + "%" : "—";
  const data = portfolio.map((pr) => summary(db, pr, today)),
    capacity = staff.map((x) => allocation(db, x.id, today)),
    risk = data.filter(
      (x) => x.Status === "Critical" || x.Status === "At risk",
    );
  const ratings = db.ratings.filter(
    (x) => linked(x) && x.status === "Submitted",
  );
  const logs = db.logs.filter(linked);
  const ratio = (n: number, d: number) =>
    d ? Math.round((n / d) * 100) + "%" : "—";
  const trends = fiscal(q("year", today))
    .filter((x) => x <= m)
    .map((Date) => {
      const reviews = ratings.filter((x) => x.date.startsWith(Date)),
        hours = logs.filter((x) => x.date.startsWith(Date)),
        d =
          Date === m
            ? today
            : shift(shift(Date + "-01", 31).slice(0, 7) + "-01", -1);
      const fte = total(
        db.credits.filter((x) => linked(x) && x.date <= d && x.end! >= d),
      );
      return {
        Date,
        USD: revenue(Date) / 100,
        "Hours logged": +(total(hours) / 60).toFixed(1),
        Utilization: ratio(fte, 100 * staff.length),
        Rating: reviews.length
          ? (total(reviews) / reviews.length).toFixed(2)
          : "—",
        "Timesheet participation": ratio(
          new Set(hours.map((x) => x.owner)).size,
          staff.length,
        ),
      };
    });
  return (
    <>
      <div className={between}>
        <h1 className="text-xl font-semibold">
          {dept || "Company"} ·{" "}
          {r === "Vice President" ? "VP Dashboard" : "Business overview"}
        </h1>
        {r === "CEO" && (
          <Pick
            label="Business unit"
            options={{
              "": "Organization",
              ...Object.fromEntries(units.map((k) => [k, k])),
            }}
            value={dept}
            onChange={(unit) => param({ unit })}
          />
        )}
      </div>
      <Metrics
        items={[
          [
            "Headcount",
            staff.length,
            "/workforce",
            capacity.filter((x) => !x).length + " on bench",
          ],
          [
            "Monthly revenue",
            money(revenue(m)),
            "/billing",
            growth + " vs previous month",
          ],
          [
            "Utilization",
            ratio(
              capacity.reduce((a, b) => a + b, 0),
              staff.length * 100,
            ),
            "/workforce",
          ],
          [
            "Projects at risk",
            risk.length,
            "/risks",
            portfolio.length + " projects",
          ],
        ]}
      />
      {path === "/workforce" ? (
        <DataTable
          title="Workforce"
          rows={staff.map((x, i) => ({
            Employee: x.name,
            Department: x.dept,
            Designation: x.job,
            Status: !available(db, x.id, today)
              ? "On leave"
              : capacity[i]
                ? "Assigned"
                : "Bench",
            "Allocation %": capacity[i],
            "Logged hours": +(
              total(
                logs.filter((y) => y.owner === x.id && y.date.startsWith(m)),
              ) / 60
            ).toFixed(1),
          }))}
        />
      ) : path === "/matrix" ? (
        <DataTable
          title="April – March"
          tools={
            <Pick
              label="Financial year"
              value={fiscal(q("year", today))[0]}
              options={[
                fiscal(today)[0],
                fiscal(shift(fiscal(today)[0] + "-01", -1))[0],
              ]}
              onChange={(year) => param({ year })}
            />
          }
          rows={trends}
        />
      ) : (
        <>
          <Breakdown
            title="Monthly revenue · USD"
            values={Object.fromEntries(
              trends.slice(-5).map((x) => [x.Date, x.USD]),
            )}
          />
          <DataTable
            title="Project performance"
            rows={data}
            action={(x) => (
              <Go href={"/portfolio?focus=" + encodeURIComponent(x.Project)}>
                Review
              </Go>
            )}
          />
        </>
      )}
    </>
  );
}
