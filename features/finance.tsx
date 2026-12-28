import {
  useWork,
  Edit,
  Drawer,
  choices,
  Metrics,
  Pick,
  newEntry,
  between,
  Go,
} from "@/components/shared/work";
import { DataTable, Breakdown } from "@/components/shared/records";
import { fiscal, total, shift, money } from "@/domain/model";
import { billing, salary, inr, records } from "@/domain/ops";
export function Finance() {
  const { db, projects, people, p, r, path, q, param, save, today, name } =
    useWork();
  const m = q("period", today.slice(0, 7)),
    months = fiscal(m).filter((x) => x <= today.slice(0, 7)),
    staff = people.filter((x) => x.active);
  const trend = Object.fromEntries(
    months
      .slice()
      .reverse()
      .map((k) => [
        k,
        projects.reduce((s, x) => s + billing(db, x.id, k), 0) / 100,
      ]),
  );
  const invoices = projects.map((x) => ({
    Project: x.name,
    Department: x.dept || "—",
    Client: x.client,
    SOW: x.sow,
    USD: billing(db, x.id, m) / 100,
    ID: x.id,
  }));
  const departments = Array.from(
    new Set(invoices.map((x) => x.Department)),
    (Department) => ({
      Department,
      USD: invoices
        .filter((x) => x.Department === Department)
        .reduce((a, b) => a + b.USD, 0),
    }),
  );
  const scope = path === "/contributions";
  if (path === "/compensation")
    return (
      <DataTable
        title="Compensation · INR"
        rows={staff.map((x) => {
          const a = salary(db, x.id);
          return {
            Employee: x.name,
            Department: x.dept,
            ID: x.id,
            CTC: inr((a.amount || 0) + (a.planned || 0)),
            Fixed: inr(a.amount || 0),
            PLVP: inr(a.planned || 0),
            Monthly: inr((a.amount || 0) / 12),
            Date: a.date,
            Equity: a.title,
          };
        })}
        action={(x) => (
          <>
            <Drawer title="Pay history">
              {records(db, "Salary")
                .filter((y) => y.owner === x.ID)
                .map((y) => (
                  <p key={y.id}>
                    {y.date} · {inr(y.amount! + y.planned!)} · {y.title} ·
                    Commission {y.notes}
                  </p>
                ))}
              <p>Original fixed pay · {inr(1500000)}</p>
            </Drawer>
            <Edit
              title="Revise pay"
              fields={{
                Fixed: "number",
                Variable: "number",
                Equity: "text",
                Commission: ["No", "Yes"],
                Effective: "date",
              }}
              initial={{ Effective: today }}
              review={(v) => {
                if (+v.Fixed <= 0 || +v.Variable < 0 || v.Effective > today)
                  throw Error(
                    "Use a positive fixed amount, nonnegative variable and an effective date through today",
                  );
                return "New CTC " + inr(+v.Fixed + +v.Variable);
              }}
              submit={(v) =>
                save((d) => {
                  d.operations!.unshift(
                    newEntry(p, v.Effective, v.Equity, {
                      category: "Salary",
                      owner: String(x.ID),
                      amount: +v.Fixed,
                      planned: +v.Variable,
                      notes: v.Commission,
                    }),
                  );
                }, "Pay record saved")
              }
            />
          </>
        )}
      />
    );
  return (
    <>
      <div className={between}>
        <h1 className="text-xl font-semibold">
          {r === "Finance Manager" ? "Finance Dashboard" : "Revenue & MRR"}
        </h1>
        <Pick
          label="Billing period"
          value={m}
          options={[
            ...fiscal(shift(fiscal(today)[0] + "-01", -1)),
            ...fiscal(today),
          ].filter((x) => x <= today.slice(0, 7))}
          onChange={(period) => param({ period })}
        />
      </div>
      <Metrics
        items={[
          ["Monthly revenue", money((trend[m] || 0) * 100)],
          [
            "Fiscal year",
            money(Object.values(trend).reduce((a, b) => a + b, 0) * 100),
          ],
          ["Active months", Object.values(trend).filter(Boolean).length],
          ["Billed projects", invoices.filter((x) => x.USD).length],
        ]}
      />
      {!scope && (
        <Breakdown
          title="Monthly revenue · USD"
          values={trend}
          select={(period) => param({ period })}
        />
      )}
      {scope ? (
        <DataTable
          title="Employee credits"
          rows={db.credits
            .filter(
              (c) =>
                projects.some((x) => x.id === c.project) &&
                c.date.slice(0, 7) <= m &&
                c.end!.slice(0, 7) >= m,
            )
            .map((c) => ({
              Employee: name(c.owner),
              Project: projects.find((y) => y.id === c.project)!.name,
              Percent: c.amount!,
              USD: +((billing(db, c.project!, m) * c.amount!) / 10000).toFixed(
                2,
              ),
              Date: c.date,
              End: c.end!,
            }))}
        />
      ) : (
        <DataTable
          title="Project billing"
          tools={
            <Drawer title="Department revenue">
              <DataTable title={"Revenue · " + m} rows={departments} />
            </Drawer>
          }
          rows={invoices}
          action={
            r === "Finance Manager"
              ? (x) => (
                  <Edit
                    title="Update billing"
                    fields={{ USD: "number", Reference: "text" }}
                    initial={{ USD: String(x.USD) }}
                    submit={(v) => {
                      if (+v.USD < 0 || !Number.isFinite(+v.USD))
                        throw Error("Use a nonnegative USD amount");
                      return save((d) => {
                        d.operations!.unshift(
                          newEntry(p, m + "-01", v.Reference, {
                            category: "Billing",
                            project: String(x.ID),
                            amount: Math.round(+v.USD * 100),
                          }),
                        );
                      }, "Billing updated");
                    }}
                  />
                )
              : undefined
          }
        />
      )}
    </>
  );
}
