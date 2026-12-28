import {
  useWork,
  Edit,
  Drawer,
  choices,
  Metrics,
} from "@/components/shared/work";
import { DataTable } from "@/components/shared/records";
import { Person, Role } from "@/domain/model";
import { salary, inr, available } from "@/domain/ops";
export function Employment() {
  const { db, save, p, today, name, path } = useWork();
  const active = db.people.filter((y) => y.active);
  function form(x?: Person) {
    const id = x?.id || "C" + (1001 + db.people.length);
    return (
      <Edit
        title={x ? "Edit employee" : "Add employee"}
        fields={{
          Name: "text",
          Email: "email",
          Department: db.departments.map((y) => y.title),
          Designation: "text",
          Manager: choices(active.filter((y) => y.id !== id)),
          Location: "text",
          Joined: "date",
          Skills: "text",
          Status: ["Probation", "Confirmed", "Inactive"],
        }}
        initial={{
          Name: x?.name || "",
          Email: x?.email || "",
          Department: x?.dept || "Engineering",
          Designation: x?.job || "",
          Manager: x?.boss || "C1002",
          Location: x?.city || "Bengaluru",
          Joined: x?.joined || today,
          Skills: x?.skills || "",
          Status:
            x?.active === false
              ? "Inactive"
              : x?.probation || !x
                ? "Probation"
                : "Confirmed",
        }}
        submit={(v) => {
          if (
            db.people.some(
              (y) =>
                y.id !== id &&
                y.email.toLowerCase() === v.Email.trim().toLowerCase(),
            )
          )
            throw Error("This email is already in use");
          if (v.Joined > today)
            throw Error("Choose a joining date through today");
          if (
            v.Status === "Inactive" &&
            (p.id === id ||
              x?.roles.includes("Admin") ||
              x?.roles.includes("CEO") ||
              id === "C1001" ||
              active.some((y) => y.boss === id))
          )
            throw Error("Reassign reports or ask the administrator");
          let boss = v.Manager;
          while (boss) {
            if (boss === id) throw Error("Circular reporting line");
            boss = db.people.find((y) => y.id === boss)?.boss || "";
          }
          return save((d) => {
            const data = {
              name: v.Name,
              email: v.Email.trim().toLowerCase(),
              dept: v.Department,
              job: v.Designation,
              boss: v.Manager,
              city: v.Location,
              joined: v.Joined,
              skills: v.Skills,
              active: v.Status !== "Inactive",
              probation: v.Status === "Probation",
            };
            if (x)
              Object.assign(
                d.people.find((y) => y.id === id)!,
                data,
              );
            else
              d.people.push({
                ...data,
                id,
                roles: ["Employee"],
                view: "Employee",
                freelance: false,
              });
          }, "Employment saved");
        }}
      />
    );
  }
  if (path === "/evaluations")
    return (
      <DataTable
        title="Published performance"
        rows={db.ratings
          .filter((x) => x.status === "Submitted")
          .map((x) => ({
            Employee: name(x.owner),
            Date: x.date,
            Grade: x.title,
            Score: x.amount!,
            Feedback: x.notes || "—",
          }))}
      />
    );
  return (
    <>
      <Metrics
        items={[
          ["Active employees", active.length],
          ["Probation", active.filter((x) => x.probation).length],
          [
            "On leave",
            active.filter((x) => !available(db, x.id, today)).length,
          ],
          [
            "Pending requests",
            db.requests.filter((x) => x.status === "Pending").length,
            "/approvals",
          ],
        ]}
      />
      <DataTable
        title="Employment records"
        tools={form()}
        rows={db.people.map((x) => ({
          Employee: x.name,
          ID: x.id,
          Department: x.dept,
          Designation: x.job,
          Status: !x.active
            ? "Inactive"
            : x.probation
              ? "Probation"
              : "Confirmed",
          Date: x.joined || "—",
          Manager: name(x.boss),
          City: x.city,
        }))}
        action={(row) => {
          const x = db.people.find((y) => y.id === row.ID)!,
            pay = salary(db, x.id);
          return (
            <>
              {x.boss && form(x)}
              <Drawer title={x.name} trigger="Record">
                <p>
                  {x.email} · {x.skills}
                </p>
                <p>{x.city}, India · ID •••• 3402 · Bank •••• 8190</p>
                <p>Emergency +91 •••• 5210 · One dependent</p>
                <p>
                  Fixed {inr(pay.amount || 0)} · Variable{" "}
                  {inr(pay.planned || 0)}
                </p>
                {db.devices
                  .filter((d) => d.owner === x.id)
                  .map((d) => (
                    <p key={d.id}>
                      {d.title} · {d.status}
                    </p>
                  ))}
              </Drawer>
            </>
          );
        }}
      />
    </>
  );
}
