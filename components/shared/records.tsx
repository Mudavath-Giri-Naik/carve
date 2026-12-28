"use client";
import { useState, type ReactNode } from "react";
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableCell,
  TableBody,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import {
  Panel,
  Pick,
  Button,
  Export,
  between,
  row,
  muted,
  Drawer,
  useWork,
} from "./work";
import { permitted, moduleKey } from "@/domain/ops";
function badge(status: string | number) {
  if (
    [
      "Approved",
      "Active",
      "On track",
      "Available",
      "Verified",
      "Closed",
      "Full",
      "Confirmed",
      "Resolved",
      "Done",
    ].includes(String(status))
  )
    return "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300";
  if (
    [
      "Critical",
      "Overdue",
      "Blocked",
      "Over capacity",
      "Missing",
      "Reopened",
      "Declined",
    ].includes(String(status))
  )
    return "bg-rose-500/10 text-rose-700 dark:text-rose-300";
  if (
    ["At risk", "On leave", "Open", "Pending", "Partial", "Waiting"].includes(
      String(status),
    )
  )
    return "bg-amber-500/15 text-amber-800 dark:text-amber-200";
  return "bg-muted text-muted-foreground";
}
export type Row = Record<string, string | number>;
export function DataTable({
  title,
  rows,
  action,
  tools,
  facets = ["Status", "Project", "Department"],
  date = "Date",
}: {
  title: string;
  rows: Row[];
  action?: (row: Row) => ReactNode;
  tools?: ReactNode;
  facets?: string[];
  date?: string;
}) {
  const { db, r, path } = useWork();
  const [query, set] = useState(""),
    [filters, filter] = useState<Record<string, string>>({}),
    [sort, by] = useState(""),
    [reverse, flip] = useState(false),
    [page, go] = useState(0),
    [hidden, hide] = useState<string[]>([]),
    [from, start] = useState(""),
    [to, end] = useState("");
  const cols = Object.keys(rows[0] || {}),
    visible = cols.filter((k) => !hidden.includes(k));
  const results = rows.filter(
    (x) =>
      Object.values(x).join(" ").toLowerCase().includes(query.toLowerCase()) &&
      Object.entries(filters).every(([k, v]) => !v || String(x[k]) === v) &&
      (!from || x[date] >= from) &&
      (!to || x[date] <= to),
  );
  if (sort)
    results.sort(
      (a, b) =>
        String(a[sort]).localeCompare(String(b[sort]), "en", {
          numeric: true,
        }) * (reverse ? -1 : 1),
    );
  const pos = Math.min(page, Math.max(0, Math.ceil(results.length / 20) - 1));
  return (
    <Panel
      title={title + " · " + results.length}
      className="records"
      action={
        <>
          {tools}
          {permitted(db, r, moduleKey(path), "Export") && (
            <Export data={results} title={title} />
          )}
        </>
      }
    >
      <div className={row}>
        <Input
          aria-label="Search records"
          placeholder="Search records…"
          className="max-w-48"
          value={query}
          onChange={(e) => {
            set(e.target.value);
            go(0);
          }}
        />
        {facets
          .filter((k) => cols.includes(k))
          .map((k) => (
            <Pick
              key={k}
              label={"Filter " + k}
              value={filters[k] || ""}
              options={{
                "": k,
                ...Object.fromEntries(rows.map((x) => [x[k], String(x[k])])),
              }}
              onChange={(v) => {
                filter({ ...filters, [k]: v });
                go(0);
              }}
            />
          ))}
        {cols.length > 1 && (
          <Drawer
            title="Table preferences"
            trigger={cols.includes(date) ? "Columns & dates" : "Columns"}
          >
            {cols.includes(date) && (
              <>
                {["From", "To"].map((n, i) => (
                  <label key={n}>
                    {n}
                    <Input
                      type="date"
                      value={i ? to : from}
                      onChange={(e) => {
                        (i ? end : start)(e.target.value);
                        go(0);
                      }}
                    />
                  </label>
                ))}
              </>
            )}
            {cols.slice(1).map((k) => (
              <label key={k}>
                <input
                  type="checkbox"
                  checked={!hidden.includes(k)}
                  onChange={() =>
                    hide(
                      hidden.includes(k)
                        ? hidden.filter((x) => x !== k)
                        : [...hidden, k],
                    )
                  }
                />{" "}
                {k}
              </label>
            ))}
          </Drawer>
        )}
        {(query || from || to || Object.values(filters).some(Boolean)) && (
          <Button
            variant="ghost"
            onClick={() => {
              filter({});
              start("");
              end("");
              set("");
              go(0);
            }}
          >
            Clear filters
          </Button>
        )}
      </div>
      {results.length ? (
        <Table>
          <TableHeader className="sticky top-0 z-10 bg-card">
            <TableRow>
              {visible.map((k) => (
                <TableHead
                  key={k}
                  aria-sort={
                    sort !== k ? "none" : reverse ? "descending" : "ascending"
                  }
                >
                  <button
                    onClick={() => {
                      flip(sort === k && !reverse);
                      by(k);
                    }}
                  >
                    {k} {sort === k ? (reverse ? "↓" : "↑") : "↕"}
                  </button>
                </TableHead>
              ))}
              {action && <TableHead>Actions</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {results.slice(pos * 20, pos * 20 + 20).map((x, i) => (
              <TableRow key={String(x.ID ?? i) + pos}>
                {visible.map((k) => (
                  <TableCell key={k}>
                    {k === "Status" ? (
                      <span
                        className={
                          "rounded-full px-2 py-1 font-medium " + badge(x[k])
                        }
                      >
                        {x[k]}
                      </span>
                    ) : k === "USD" && typeof x[k] === "number" ? (
                      x[k].toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })
                    ) : k === "ID" && String(x[k]).length > 18 ? (
                      <span
                        className="block max-w-24 truncate"
                        title={String(x[k])}
                      >
                        {x[k]}
                      </span>
                    ) : (
                      x[k]
                    )}
                  </TableCell>
                ))}
                {action && (
                  <TableCell>
                    <div className={row}>{action(x)}</div>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : (
        <p className={muted}>
          {rows.length
            ? "No matches. Clear filters to see all records."
            : "No records for this view yet."}
        </p>
      )}
      {results.length > 20 && (
        <div className={between}>
          <Button variant="outline" disabled={!pos} onClick={() => go(pos - 1)}>
            Previous
          </Button>
          {pos + 1} / {Math.ceil(results.length / 20)}
          <Button
            variant="outline"
            disabled={(pos + 1) * 20 >= results.length}
            onClick={() => go(pos + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </Panel>
  );
}
export function Breakdown({
  title,
  values,
  select,
}: {
  title: string;
  values: Record<string, number>;
  select?: (key: string) => void;
}) {
  const max = Math.max(1, ...Object.values(values));
  return (
    <Panel title={title}>
      <div className="grid max-h-44 gap-2 overflow-auto">
        {Object.entries(values).map(([k, n]) => (
          <button
            type="button"
            disabled={!select}
            className="flex items-center gap-3 rounded-md text-left text-xs enabled:hover:bg-muted"
            key={k}
            onClick={() => select?.(k)}
            title={k + " · " + n}
          >
            <span className="w-28 truncate">{k}</span>
            <span className="flex-1 rounded bg-muted">
              <span
                className="block h-2 rounded bg-blue-500 motion-safe:transition-[width]"
                style={{ width: (n / max) * 100 + "%" }}
              />
            </span>
            <strong>{n.toLocaleString()}</strong>
          </button>
        ))}
        {!Object.keys(values).length && "No data yet"}
      </div>
    </Panel>
  );
}
