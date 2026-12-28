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
  Input,
} from "@/components/shared/work";
import { DataTable, Breakdown } from "@/components/shared/records";
import { Entry, total, shift, allocation } from "@/domain/model";
import { activeAt, available } from "@/domain/ops";
export function Resources() {
  const { p, people, projects, db, path, name, save, today, q, param } =
    useWork();
  const staff = people.filter((x) => x.active),
    date = q("asof", today),
    active = db.credits.filter((x) => activeAt(x, date)),
    profiles = staff.map((x) => {
      const list = active.filter((y) => y.owner === x.id),
        n = total(list),
        free = available(db, x.id, date);
      return {
        Employee: x.name,
        ID: x.id,
        Department: x.dept,
        Status: !free
          ? "On leave"
          : n > 100
            ? "Over capacity"
            : n === 100
              ? "Full"
              : n
                ? "Partial"
                : "Bench",
        "Allocated %": n,
        "Available %": free ? Math.max(0, 100 - n) : 0,
        Projects:
          list
            .map((y) => projects.find((pr) => pr.id === y.project)?.name)
            .join(", ") || "—",
        Skills: x.skills || x.job,
        Release: list.map((y) => y.end!).sort()[0] || "—",
      };
    });
  const editor = (x?: Entry) => (
    <Edit
      title={x ? "Edit allocation" : "Add allocation"}
      fields={{
        Person: choices(staff),
        Project: choices(projects),
        From: "date",
        To: "date",
        Percent: "number",
      }}
      initial={{
        Person: x?.owner || staff[0].id,
        Project: x?.project || projects[0]?.id,
        From: x?.date || today,
        To: x?.end || shift(today, 90),
        Percent: String(x?.amount || 50),
      }}
      review={(v) => {
        if (v.From > v.To || +v.Percent <= 0 || +v.Percent > 100)
          throw Error("Use ordered dates and a percentage from 1 to 100");
        const overlaps = db.credits.filter(
          (y) =>
            y.id !== x?.id &&
            y.owner === v.Person &&
            y.date <= v.To &&
            y.end! >= v.From,
        );
        if (overlaps.some((y) => y.project === v.Project))
          throw Error("Edit the overlapping assignment first");
        const peak =
          Math.max(
            ...[
              v.From,
              ...overlaps.map((y) => y.date).filter((d) => d >= v.From),
            ].map((d) => total(overlaps.filter((y) => activeAt(y, d)))),
          ) + +v.Percent;
        return (
          name(v.Person) +
          " · peak allocation " +
          peak +
          "%" +
          (peak > 100 ? " · Over capacity" : "")
        );
      }}
      submit={(v) =>
        save((d) => {
          const item = newEntry(p, v.From, "Allocation", {
            owner: v.Person,
            project: v.Project,
            end: v.To,
            amount: +v.Percent,
          });
          if (x)
            Object.assign(
              d.credits.find((y) => y.id === x.id)!,
              item,
              { id: x.id },
            );
          else d.credits.unshift(item);
        }, "Allocation saved")
      }
    />
  );
  if (path === "/allocations")
    return (
      <DataTable
        title="Project allocations"
        tools={editor()}
        rows={db.credits.map((x) => ({
          Employee: name(x.owner),
          Project: projects.find((y) => y.id === x.project)?.name || "—",
          Date: x.date,
          End: x.end!,
          "FTE %": x.amount!,
          Status: activeAt(x, today)
            ? "Active"
            : x.date > today
              ? "Upcoming"
              : "Ended",
          ID: x.id,
        }))}
        action={(x) => {
          const a = db.credits.find((y) => y.id === x.ID)!;
          return (
            <>
              {editor(a)}
              {x.Status === "Active" && (
                <Edit
                  title="End allocation"
                  fields={{ Last: "date" }}
                  initial={{ Last: today }}
                  submit={(v) => {
                    if (v.Last < a.date || v.Last > a.end!)
                      throw Error("Choose a day inside the assignment");
                    return save((d) => {
                      d.credits.find((y) => y.id === a.id)!.end = v.Last;
                    });
                  }}
                />
              )}
            </>
          );
        }}
      />
    );
  const bench = profiles.filter((x) => x.Status === "Bench"),
    dept = Array.from(new Set(staff.map((x) => x.dept)));
  return (
    <>
      <div className={between}>
        <h1 className="text-xl font-semibold">Resource Dashboard</h1>
        <Input
          className="w-fit"
          type="date"
          aria-label="Availability date"
          value={date}
          onChange={(e) => param({ asof: e.target.value })}
        />
      </div>
      <Metrics
        items={[
          ["Resources", staff.length],
          [
            "Bench",
            bench.length,
            "/bench",
            Math.round((100 * bench.length) / staff.length) + "%",
          ],
          [
            "Over capacity",
            profiles.filter((x) => x.Status === "Over capacity").length,
            "/allocations",
          ],
          [
            "Utilization",
            Math.round(total(active) / staff.length) + "%",
            "/utilization",
          ],
        ]}
      />
      {path === "/utilization" && (
        <Breakdown
          title="Average allocation by department · %"
          values={Object.fromEntries(
            dept.map((k) => {
              const a = profiles.filter((x) => x.Department === k);
              return [
                k,
                Math.round(
                  a.reduce((s, x) => s + x["Allocated %"], 0) / a.length,
                ),
              ];
            }),
          )}
          select={(dept) => param({ dept: q("dept") === dept ? "" : dept })}
        />
      )}
      <DataTable
        title={path === "/bench" ? "Available capacity" : "Resource directory"}
        rows={profiles.filter(
          (x) =>
            (path !== "/bench" || x["Available %"] > 0) &&
            (!q("dept") || x.Department === q("dept")),
        )}
        tools={editor()}
      />
    </>
  );
}
