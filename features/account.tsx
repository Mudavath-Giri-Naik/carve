import { palettes } from "@/components/shared/palettes";
import { balance } from "./leave";
import { billing, permitted } from "@/domain/ops";
import { summary } from "./delivery";
import { inr, salary, records } from "@/domain/ops";
import { CopyButton } from "@/components/animate-ui/components/buttons/copy";
import { ViewTabs } from "@/components/shared/movement";
import { Pages } from "@/components/shared/pages";
import { tab as demoTab } from "@/data/repo";
import {
  useWork,
  Panel,
  Export,
  Edit,
  Input,
  Button,
  Face,
  Drawer,
  Go,
  Pick,
  choices,
  grid,
  row,
  between,
  muted,
  cols,
  List,
  newEntry,
  Metrics,
  Badge,
  Values,
} from "@/components/shared/work";
import {
  days,
  shift,
  iso,
  work,
  DB,
  total,
  Entry,
  allocation,
  health,
  categories,
  leave,
  minutes,
  elapsed,
  fiscal,
  money,
  roles,
  Role,
  Person,
} from "@/domain/model";
import { useState, useEffect } from "react";
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from "@/components/ui/collapsible";
import { Item } from "@/components/ui/item";
import { reset } from "@/data/repo";
import { month } from "./personal";
import { toast } from "sonner";
export function Org() {
  const { db, q, param, r, p } = useWork();
  const people = db.people.filter(
    (x) => x.active && (r !== "Vice President" || x.dept === p.dept),
  );
  const manager = people.find((x) => x.id === q("manager"));
  const children = people.filter((x) =>
    manager ? x.boss === manager.id : !people.some((y) => y.id === x.boss),
  );
  function branch(x: Person) {
    const reports = people.filter((y) => y.boss === x.id).length;
    return (
      <Item key={x.id} className="py-2">
        <Face name={x.name} />
        {x.name} · {x.job}
        {!!reports && (
          <Button
            className="ml-auto"
            variant="outline"
            size="sm"
            onClick={() => param({ manager: x.id })}
          >
            {reports} reports
          </Button>
        )}
      </Item>
    );
  }
  return (
    <Panel
      title="Org Chart"
      action={
        manager && (
          <div className={row}>
            <Button
              variant="outline"
              onClick={() => param({ manager: manager.boss })}
            >
              Up one level
            </Button>
            <Button variant="outline" onClick={() => param({ manager: "" })}>
              Top of organization
            </Button>
          </div>
        )
      }
    >
      <Collapsible key={manager?.id ?? "root"} defaultOpen>
        <CollapsibleTrigger asChild>
          <Button variant="secondary">
            {manager?.name ?? "CARVE"} · {children.length}{" "}
            {manager ? "direct reports" : "leaders"}
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="ml-3 border-l">
          <Pages items={children} height={52} reserve={286} size={14}>
            {branch}
          </Pages>
        </CollapsibleContent>
      </Collapsible>
    </Panel>
  );
}
export function Profile() {
  const { p, db, today, name, own, q, param, save } = useWork();
  const pay = salary(db, p.id);
  return (
    <>
      <ViewTabs
        options={["My Info", "Org Chart"]}
        value={q("tab") === "org" ? "Org Chart" : "My Info"}
        onChange={(v) =>
          param({ tab: v === "Org Chart" ? "org" : "", manager: "" })
        }
      />
      {q("tab") === "org" ? (
        <Org />
      ) : (
        <div className={grid + " lg:grid-cols-2"}>
          <Panel
            title={p.name}
            action={
              <Edit
                title="Request a correction"
                fields={{ City: "text", Reason: "text" }}
                submit={(v) =>
                  save((d) => {
                    d.requests.unshift(
                      newEntry(p, today, v.Reason, {
                        category: "Correction",
                        notes: v.City,
                        status: "Pending",
                      }),
                    );
                  }, "Correction sent to HR")
                }
              />
            }
          >
            <p>
              {p.email}{" "}
              <CopyButton
                aria-label="Copy email"
                variant="ghost"
                size="sm"
                className="size-7 align-middle"
                content={p.email}
              />{" "}
              · {p.id} · {p.job}
            </p>
            <p>
              {p.dept} · Reports to {name(p.boss)} ·{" "}
              {p.freelance
                ? "Freelance"
                : p.probation
                  ? "Probation"
                  : "Confirmed"}
            </p>
            <p>Home and mailing address · {p.city}, India</p>
            <p>
              Mobile +91 •••• 2020 · Emergency +91 •••• 5210 · One dependent
            </p>
            <p>ID •••• 3402 · Bank •••• 8190</p>
            <p>
              Grade G3 · Band B · Joined {p.joined} ·{" "}
              {p.joined
                ? Math.max(
                    0,
                    Math.floor(
                      (Date.parse(today) - Date.parse(p.joined)) /
                        86400000 /
                        30.44,
                    ),
                  ) + " months"
                : ""}{" "}
              · {p.skills}
            </p>
            <p>
              Timesheet required ·{" "}
              {p.freelance ? "Not eligible for ratings" : "Rating eligible"}
            </p>
            <Drawer title="Sample CV">
              {p.name} · {p.job} · {p.skills} · 5 years of experience. Blood
              group O+ · Married. Led release planning and coordinated
              cross-team reviews.
            </Drawer>
          </Panel>
          <Panel title="Pay & Rewards">
            <strong>
              Annual CTC {inr((pay.amount || 0) + (pay.planned || 0))}
            </strong>
            <p>
              Fixed {inr(pay.amount || 0)} · Monthly{" "}
              {inr((pay.amount || 0) / 12)}
            </p>
            <p>
              Variable PLVP {inr(pay.planned || 0)} · {pay.title}
            </p>
            <Drawer title="Pay history">
              <p>Initial fixed pay {inr(1500000)}</p>
              <List
                items={records(db, "Salary")
                  .filter(own)
                  .map((x) => ({
                    ...x,
                    title: inr((x.amount || 0) + (x.planned || 0)),
                  }))}
              />
            </Drawer>
          </Panel>
          <Panel title="Your Kit">
            <List items={db.devices.filter(own)} />
          </Panel>
          <Panel title="Assignments">
            <p>{100 - allocation(db, p.id, today)}% available</p>
            <List
              items={db.credits.filter(own).map((x) => ({
                ...x,
                title:
                  db.projects.find((y) => y.id === x.project)?.name +
                  " · " +
                  x.amount +
                  "%",
                status: x.end! < today ? "Completed" : "Current",
              }))}
              empty="On bench"
            />
          </Panel>
        </div>
      )}
    </>
  );
}
export function Preferences() {
  const { db, p, save } = useWork(),
    prefs = db.prefs[p.id] || {};
  return (
    <div className={grid + " lg:grid-cols-2"}>
      {Object.entries({
        Appearance: {
          Appearance: ["Dark", "Light", "System"],
          "Color palette": Object.keys(palettes),
          Density: ["Comfortable", "Compact"],
        },
        Notifications: {
          "Desktop alerts": ["Off", "On"],
          Chime: ["Soft", "High", "Off"],
          Digest: ["Off", "Morning"],
        },
        "Talk to CARVE": {
          "Wake word": ["Off", "On"],
          Nudges: ["On", "Off"],
          Voice: ["Off", "On"],
          "Assistant language": ["English", "Hindi"],
        },
        "CARVE Settings": {
          Language: ["English", "Hindi"],
          Timezone: ["Asia/Kolkata", "UTC"],
          "Week starts": ["Monday", "Sunday"],
          Penalty: ["5", "0", "10"],
        },
        "AI Assistant Settings": {
          Mode: ["Guided", "Concise"],
          Copilot: ["On", "Off"],
        },
      }).map(([k, settings]) => (
        <Panel key={k} title={k}>
          {Object.entries(settings).map(([key, arr]) => (
            <div key={key} className={between}>
              {key}
              <Pick
                label={key}
                options={arr}
                value={prefs[key] || arr[0]}
                onChange={(v) =>
                  save((d) => {
                    d.prefs[p.id] = { ...prefs, [key]: v };
                  }, "Preference saved")
                }
              />
            </div>
          ))}
          {k === "Notifications" && (
            <div className={row}>
              <Button
                onClick={() => {
                  if (prefs.Chime === "Off") {
                    toast.info("Chime is off");
                    return;
                  }
                  const ctx = new AudioContext(),
                    o = ctx.createOscillator(),
                    g = ctx.createGain();
                  o.frequency.value = prefs.Chime === "High" ? 800 : 450;
                  g.gain.value = 0.04;
                  o.connect(g).connect(ctx.destination);
                  o.start();
                  o.stop(ctx.currentTime + 0.16);
                }}
              >
                Preview chime
              </Button>
              <Drawer title="Digest preview">
                <List items={db.alerts.filter((x) => x.owner === p.id)} />
              </Drawer>
            </div>
          )}
        </Panel>
      ))}
      <Panel title="Demo data">
        <p>Default view · {p.view}</p>
        <Button
          variant="outline"
          onClick={() => {
            demoTab.setItem("fail", "1");
            toast.info("Next save will fail once");
          }}
        >
          Simulate failed save
        </Button>
        <Button variant="destructive" onClick={reset}>
          Reset demo data
        </Button>
      </Panel>
    </div>
  );
}
export function Assistant() {
  const { db, p, projects, r, today, own } = useWork(),
    key = "chat" + p.id + r,
    [listening, listen] = useState(false),
    [question, set] = useState(""),
    [answer, reply] = useState(
      () => demoTab.getItem(key) || "Ask about your work or a project.",
    );
  const examples: Partial<Record<Role, string[]>> = {
    "Team Lead": ["Who has missing timesheets?", "Overdue team tasks"],
    Manager: ["Sprint health", "Blocked tasks"],
    HR: ["Pending leave requests"],
    "Finance Manager": ["Monthly revenue"],
    "Vice President": ["Projects at risk"],
    CEO: ["Company utilization"],
    "Delivery Manager": ["Projects at risk"],
    "Resource Manager": ["Company utilization"],
    Employee: ["My hours", "Leave balance"],
    Developer: ["My hours"],
    "QA Engineer": ["My verification queue"],
  };
  function scoped(s: string) {
    const period = today.slice(0, 7);
    const visible = (key: string) => permitted(db, r, key);
    if (
      /revenue|billing|mrr/i.test(s) &&
      ["Finance Manager", "CEO", "Vice President", "Delivery Manager"].includes(
        r,
      ) &&
      visible("billing")
    )
      return (
        "Monthly revenue · " +
        money(projects.reduce((n, pr) => n + billing(db, pr.id, period), 0))
      );
    if (
      /utilization|bench/i.test(s) &&
      ["CEO", "Resource Manager"].includes(r) &&
      visible(r === "CEO" ? "workforce" : "utilization")
    ) {
      const staff = db.people.filter((x) => x.active);
      return (
        "Allocation · " +
        (
          staff.reduce((n, x) => n + allocation(db, x.id, today), 0) /
          (staff.length || 1)
        ).toFixed(1) +
        "% of active capacity"
      );
    }
    if (
      /leave/i.test(s) &&
      r === "HR" &&
      visible("approvals") &&
      !/my|balance/i.test(s)
    )
      return (
        db.requests.filter(
          (x) =>
            x.status === "Pending" &&
            !["Correction", "WFH"].includes(x.category!),
        ).length + " pending leave requests across the company"
      );
    if (
      /verification/i.test(s) &&
      r === "QA Engineer" &&
      visible("verification")
    )
      return (
        db.tasks.filter(
          (x) =>
            x.tester === p.id &&
            !x.verified &&
            x.status === "Done" &&
            projects.some((pr) => pr.id === x.project),
        ).length + " tasks ready for verification"
      );
    if (
      /risk/i.test(s) &&
      ["Vice President", "Delivery Manager", "CEO", "Manager"].includes(r) &&
      visible("risks")
    )
      return (
        projects
          .map((pr) => summary(db, pr, today))
          .filter((x) => ["Critical", "At risk"].includes(x.Status))
          .map((x) => x.Project + " · " + x.Status)
          .join(", ") || "No projects at risk"
      );
    if (
      /health|block/i.test(s) &&
      ["Manager", "Team Lead"].includes(r) &&
      visible("projects")
    ) {
      return (
        projects
          .map((pr) => {
            const sprint = db.operations?.find(
              (x) =>
                x.project === pr.id &&
                x.category === "Sprint" &&
                x.status === "Active",
            );
            if (!sprint) return "";
            const match = (x: Entry) =>
              x.project === pr.id && x.sprint === sprint.title;
            const t = db.tasks.filter(match);
            const value = /block/i.test(s)
              ? t
                  .filter((x) => x.blocker)
                  .map((x) => x.title + " · " + x.blocker)
                  .join(", ") || "No blockers"
              : (health(
                  db.goals.filter(match),
                  t,
                  db.bugs.filter(match),
                  Number(db.prefs[p.id]?.Penalty ?? 5),
                ) ?? "Not scored");
            return pr.name + " · " + value;
          })
          .filter(Boolean)
          .join(" / ") || "No active sprint"
      );
    }
    if (
      r === "Team Lead" &&
      /missing|overdue/i.test(s) &&
      visible("workload")
    ) {
      const ids = Array.from(
        new Set(
          db.teams.filter((t) => t.lead === p.id).flatMap((t) => t.members),
        ),
      );
      return (
        ids
          .map((id) => {
            const n = /missing/i.test(s)
              ? month(db, id, period, today).Missing
              : db.tasks.filter(
                  (t) =>
                    t.owner === id &&
                    t.status !== "Done" &&
                    t.date < today &&
                    projects.some((x) => x.id === t.project),
                ).length;
            return n
              ? db.people.find((x) => x.id === id)?.name + " · " + n
              : "";
          })
          .filter(Boolean)
          .join(", ") || "No outstanding items"
      );
    }
    if (/hours|logged/i.test(s))
      return month(db, p.id, period, today).Hours + " hours logged this month";
    if (/leave balance|balance.*leave/i.test(s))
      return (
        balance(db, p.id, "Annual").available +
        " days of annual leave available"
      );
    if (/task.*today/i.test(s))
      return (
        db.tasks
          .filter((x) => own(x) && x.status !== "Done" && x.date <= today)
          .map((x) => x.title)
          .join(", ") || "No pending tasks due today"
      );
  }
  function ask(s: string) {
    const a =
      scoped(s) ??
      (/bugs|defects/i.test(s)
        ? db.bugs.filter(
            (x) => x.status !== "Resolved" && (own(x) || x.tester === p.id),
          ).length + " unresolved defects assigned for development or testing"
        : /task/i.test(s)
          ? db.tasks.filter((x) => own(x) && x.status !== "Done").length +
            " open tasks assigned to you"
          : /leave|wfh/i.test(s)
            ? db.requests.filter(
                (x) =>
                  own(x) &&
                  x.status === "Pending" &&
                  x.category !== "Correction",
              ).length + " pending leave or WFH requests"
            : /time|missing/i.test(s)
              ? month(db, p.id, today.slice(0, 7), today).Missing +
                " missing timesheets this month"
              : /milestone|risk|block/i.test(s)
                ? projects
                    .map(
                      (x) =>
                        x.name +
                        " · " +
                        x.end +
                        " · " +
                        (x.end < today ? "Overdue" : "Upcoming"),
                    )
                    .join(" / ") || "No assigned projects"
                : /my rating/i.test(s)
                  ? "Your latest score · " +
                    (db.ratings
                      .filter((x) => own(x) && x.status === "Submitted")
                      .sort((a, b) => a.date.localeCompare(b.date))
                      .at(-1)?.amount ?? "Not evaluated")
                  : "I can help with timesheets, project deadlines and your own rating. Try a sample below.");
    demoTab.setItem(key, a);
    reply(a);
  }
  return (
    <Panel title="Talk to CARVE">
      <p className={muted}>Local simulation · No AI or microphone access</p>
      <p
        key={answer}
        className="max-h-40 overflow-auto rounded-lg bg-muted p-3 motion-safe:animate-in motion-safe:fade-in"
        aria-live="polite"
      >
        {listening ? "Listening to demo…" : answer}
      </p>
      <div className={row}>
        {[
          ...(examples[r] || []),
          "Missing timesheets",
          "Milestones and risks",
          "My rating",
          "My tasks",
          "Pending leave",
          "Open defects",
        ].map((x) => (
          <Button key={x} variant="outline" onClick={() => ask(x)}>
            {x}
          </Button>
        ))}
      </div>
      <Input
        placeholder="Ask CARVE"
        value={question}
        onChange={(e) => set(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") ask(question);
        }}
      />
      <div className={row}>
        <Button disabled={!question.trim()} onClick={() => ask(question)}>
          Ask
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            listen(true);
            setTimeout(() => {
              listen(false);
              set("Missing timesheets");
              ask("Missing timesheets");
            }, 900);
          }}
        >
          {listening ? "Listening…" : "Simulate voice"}
        </Button>
      </div>
      <div className={row}>
        <Go href="/my-zone">My Zone</Go>
        {[
          "Employee",
          "Developer",
          "QA Engineer",
          "Team Lead",
          "Manager",
          "HR",
        ].includes(r) && <Go href="/projects">Projects</Go>}
        <Go href="/assistant">Console</Go>
      </div>
    </Panel>
  );
}
