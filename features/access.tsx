import {
  useWork,
  Pick,
  Panel,
  Button,
  Edit,
  between,
  row,
} from "@/components/shared/work";
import {
  Table,
  TableBody,
  TableCell,
  TableRow,
  TableHeader,
  TableHead,
} from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { roles, Role } from "@/domain/model";
import { permitted, roleName } from "@/domain/ops";
export function Access({
  catalog,
}: {
  catalog: readonly (readonly [
    string,
    string,
    unknown,
    unknown,
    (readonly Role[])?,
  ])[];
}) {
  const { db, q, param, save } = useWork();
  const target = roles.find((x) => x === q("role")) || "Employee",
    key = "access/" + target;
  const list = [
    ["dashboard", "Dashboard"],
    ...catalog
      .filter((x) => !x[4] || x[4].includes(target))
      .map((x) => [x[0], x[1]]),
  ];
  const set = (k: string, v: string) =>
    save((d) => {
      d.prefs[key] = { ...d.prefs[key], [k]: v };
    }, "Access updated");
  const actions = ["View", "Create", "Edit", "Delete", "Approve", "Export"];
  return (
    <>
      <Panel
        title="Workspace access"
        action={
          <Edit
            title="Organization settings"
            fields={{
              Organization: "text",
              "Daily digest": ["On", "Off"],
              "Demo assistant": ["Enabled", "Disabled"],
              Designations: "text",
            }}
            initial={{
              Organization: "CARVE",
              Designations: "Consultant, Engineer, Lead",
              ...db.prefs.organization,
            }}
            submit={(v) =>
              save((d) => {
                d.prefs.organization = v;
              })
            }
          />
        }
      >
        <div className={between}>
          <div className={row}>
            Role{" "}
            <Pick
              label="Role"
              options={Object.fromEntries(roles.map((x) => [x, roleName(x)]))}
              value={target}
              onChange={(role) => param({ role })}
            />
          </div>
          <div className={row}>
            Landing page{" "}
            <Pick
              label="Landing page"
              options={Object.fromEntries(
                list.filter(([k]) => permitted(db, target, k)),
              )}
              value={db.prefs[key]?.landing || "dashboard"}
              onChange={(v) => set("landing", v)}
            />
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          Demo only · Permissions apply to available actions within this role’s
          existing data scope.
        </p>
      </Panel>
      <Panel
        title={
          roleName(target) +
          " · " +
          db.people.filter((x) => x.active && x.roles.includes(target)).length +
          " users"
        }
        className="records"
      >
        <Table>
          <TableHeader className="sticky top-0 z-10 bg-card">
            <TableRow>
              <TableHead>Module</TableHead>
              {actions.map((a) => (
                <TableHead key={a}>{a}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.map(([k, title]) => (
              <TableRow key={k}>
                <TableCell>{title}</TableCell>
                {actions.map((a) => (
                  <TableCell key={a}>
                    {a === "Approve" && k !== "approvals" ? (
                      "—"
                    ) : (
                      <Checkbox
                        aria-label={title + " " + a}
                        checked={permitted(db, target, k, a)}
                        disabled={
                          k === "settings" ||
                          k === "access" ||
                          (a !== "View" && !permitted(db, target, k))
                        }
                        onCheckedChange={(v) =>
                          set(k + "/" + a, v ? "On" : "Off")
                        }
                      />
                    )}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Panel>
    </>
  );
}
