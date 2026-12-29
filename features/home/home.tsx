"use client";
import { useEffect, useState, type ReactNode } from "react";
import {
  Plus,
  ChevronDown,
  House,
  FolderKanban,
  ListChecks,
  Zap,
  CalendarCheck,
  Clock3,
  Umbrella,
  Award,
  ChartNoAxesColumn,
  Layers3,
  ChartPie,
  ChevronsUpDown,
  PanelLeft,
  LogOut,
  UserRound,
  Settings2,
  Users,
  Building2,
  Search,
  Bell,
  Moon,
  Sun,
} from "lucide-react";
import { EmployeeSidebar } from "./sidebar";
import { Button, useWork } from "@/components/shared/work";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogTitle,
  DialogDescription,
  DialogContent,
} from "@/components/ui/dialog";
import {
  Command,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandItem,
} from "@/components/ui/command";
import { Sheet, SheetTitle, SheetContent } from "@/components/ui/sheet";
import { logout } from "@/data/repo";
import { permitted } from "@/domain/ops";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { HomeContext, Details } from "./shared";
import {
  initial,
  projects,
  priorities,
  tasks,
  taskProjects,
  taskData,
  actionRows,
  type HomeState,
} from "./model";
import { EmployeePage, pageSlug } from "./pages";
import { DailyDrawer, type DayRequest } from "./daily-drawer";
import { Today } from "./today";
import { Performance, MonthSummary } from "./performance";
import { ProjectPerformance } from "./projects";
import { Tabs } from "radix-ui";
import { motion } from "motion/react";
import "./home.css";
import { useToday } from "./use-today";
import { keyOf, offset } from "./time-data";
import { format } from "date-fns";
const groups = [
  [
    "Workspace",
    ["Home", House],
    ["My Projects", FolderKanban],
    ["My Tasks", ListChecks],
    ["Action Items", Zap],
  ],
  [
    "Time & attendance",
    ["Attendance", CalendarCheck],
    ["Timesheets", Clock3],
    ["Leaves & WFH", Umbrella],
  ],
  [
    "Performance",
    ["Recognition", Award],
    ["Resource Ratings", ChartNoAxesColumn],
    ["Work & Capacity", Layers3],
    ["MRR & Allocation", ChartPie],
  ],
] as const;
const cache = new Map<string, HomeState>();
function load(key: string): HomeState {
  if (cache.has(key)) return cache.get(key)!;
  try {
    const x = JSON.parse(localStorage.getItem(key) || "null");
    if (
      x &&
      projects[x.project]?.sprints[x.sprint] &&
      Array.isArray(x.logs) &&
      x.logs.every(
        (l: HomeState["logs"][number]) =>
          l &&
          projects[l.project] &&
          Number.isInteger(l.day) &&
          l.category >= 0 &&
          l.category < 6 &&
          Number.isFinite(l.hours) &&
          l.hours > 0,
      ) &&
      Array.isArray(x.done) &&
      Array.isArray(x.read)
    )
      return {
        ...x,
        done: x.done.map(
          (v: string) =>
            ({
              "Session expiry": "Session timeout",
              "Token refresh": "Password reset",
              "Cart summary": "Checkout form",
              "Tax rules": "Cart validation",
              "Filter presets": "Export report",
            })[v] ?? v,
        ),
      };
  } catch {}
  return cache.get(key) ?? initial();
}
export function EmployeeHome({ open }: { open: (title: string) => void }) {
  const today = useToday();
  const { db, p, save, q } = useWork(),
    key = "carve.home.1." + p.id,
    router = useRouter();
  const [s, set] = useState(() => {
      const stored = load(key);
      const project = projects.findIndex((x) => x.name === q("project"));
      return q("page") === "my-projects" &&
        project >= 0 &&
        permitted(db, "Employee", "projects")
        ? { ...stored, project, sprint: projects[project].sprints.length - 1 }
        : stored;
    }),
    [dialog, display] = useState<{ title: string; content: ReactNode } | null>(
      null,
    ),
    [mobile, drawer] = useState(false),
    [search, find] = useState(false),
    [query, type] = useState("");
  const dateKey = keyOf(today);
  if (s.attendanceDate !== dateKey) {
    const { start, end, checkIn, day } = s;
    const previous =
      s.attendanceDate ??
      (start && start < today.getTime() - 86400000
        ? keyOf(new Date(start))
        : dateKey);
    set(
      previous === dateKey
        ? { ...s, attendanceDate: dateKey }
        : {
            ...s,
            attendanceDate: dateKey,
            punches: { ...s.punches, [previous]: { start, end, checkIn, day } },
            day: "Working",
            start: null,
            end: null,
          },
    );
  }
  const [tab, change] = useState("Overview");
  const [narrow, resize] = useState(() => innerWidth < 1200);
  useEffect(() => {
    function onResize() {
      resize(innerWidth < 1200);
      if (innerWidth >= 900) drawer(false);
    }
    function onKey(e: KeyboardEvent) {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === "b" &&
        !e.repeat &&
        !(
          e.target instanceof HTMLElement &&
          (e.target.matches("input,textarea") || e.target.isContentEditable)
        )
      ) {
        e.preventDefault();
        if (innerWidth < 900) drawer((v) => !v);
        else {
          resize(false);
          set((old) => ({ ...old, rail: !(old.rail || narrow) }));
        }
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        find(true);
      }
    }
    window.addEventListener("resize", onResize);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", onKey);
    };
  }, [narrow]);
  useEffect(() => {
    cache.set(key, s);
    try {
      localStorage.setItem(key, JSON.stringify(s));
    } catch {}
  }, [key, s]);
  const update = (patch: Partial<HomeState>) =>
    set((old) => ({ ...old, ...patch }));
  const show = (title: string, content: ReactNode) =>
      display({ title, content }),
    close = () => display(null);
  const pending = priorities.filter((x) => !s.done.includes(x)),
    todo = tasks.filter((x) => !s.done.includes(x));
  const openCount = actionRows(s).filter(
    (a) => a.status !== "Completed",
  ).length;
  const notices = [
    ...priorities,
    "December rating published",
    "Leave approved",
  ];
  const unread = notices.filter((x) => !s.read.includes(x));
  const [request, openTime] = useState<DayRequest | null>(null);
  function log(day: number, onSaved?: (day: number) => void) {
    openTime({ day, onSaved });
  }
  function action(title: string) {
    if (title === priorities[0]) return log(offset(today) - 1);
    const index = tasks.indexOf(title),
      project = index < 0 ? 0 : taskProjects[index];
    show(
      title,
      <>
        <Details
          rows={[
            ["Project", projects[project].name],
            ["Priority", taskData[index]?.[6] ?? "Medium"],
            ["Due", (taskData[index]?.[4] ?? 17) + " Dec 2026"],
            [
              "Summary",
              index < 0
                ? "Verify the sign-in test results with QA."
                : index === 0
                  ? "Connect sign-in and review invalid credentials."
                  : "Complete implementation and confirm test coverage.",
            ],
            ["Planned", index < 0 ? "Review" : taskData[index][5] + "h"],
          ]}
        />
        {!s.done.includes(title) && (
          <Button
            onClick={() => {
              update({
                done: [...s.done, title],
                actionStates: {
                  ...s.actionStates,
                  ...(title === "QA follow-up"
                    ? { qa: "Completed" }
                    : title === "Login API"
                      ? { login: "Completed" }
                      : {}),
                },
                read: [...s.read, title],
              });
              close();
            }}
          >
            {index < 0 ? "Resolve action" : "Complete task"}
          </Button>
        )}
      </>,
    );
  }
  const allowed = (m: string) => permitted(db, "Employee", m);
  const workspace = "/dashboard/employee?workspace=live";
  function go(title: string) {
    drawer(false);
    find(false);
    type("");
    if (title === "My performance" || title === "Project Performance") {
      change(
        title === "My performance" ? "My Performance" : "Project Performance",
      );
      router.push("/dashboard/employee");
      return;
    }
    if (title === "Home" || available.includes(title)) {
      change("Overview");
      router.push(
        "/dashboard/employee" +
          (title === "Home" ? "" : "?page=" + pageSlug(title)),
      );
      return;
    }
    const project = projects.findIndex((x) => x.name === title);
    if (project >= 0) {
      update({ project, sprint: projects[project].sprints.length - 1 });
      return go("My Projects");
    }
    action(title);
  }
  const compact = (s.rail || narrow) && !mobile;
  function toggle() {
    if (innerWidth < 900) return drawer(true);
    resize(false);
    update({ rail: !compact });
  }
  const demoProfile =
    p.id === "C1001" && !["settings", "talk-to-carve"].includes(q("page"));
  const name = demoProfile ? "Giri Naik" : p.name;
  const avatar = (
    <span
      className="gn"
      style={
        s.info?.photo
          ? {
              backgroundImage: "url(" + s.info.photo + ")",
              backgroundSize: "cover",
            }
          : undefined
      }
    >
      {!s.info?.photo &&
        name
          .split(" ")
          .map((n) => n[0])
          .slice(0, 2)
          .join("")}
    </span>
  );
  function profile(full: boolean) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            aria-label={full ? "Profile" : "Account menu"}
            aria-current={full && q("page") === "my-info" ? "page" : undefined}
            className="identity"
            title={name}
          >
            {avatar}
            {full && !compact && (
              <>
                <span>
                  {name}
                  <small>{demoProfile ? "Consultant" : p.job}</small>
                </span>
                <ChevronsUpDown />
              </>
            )}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          side={full ? (mobile ? "top" : "right") : "bottom"}
          className="min-w-56"
        >
          <DropdownMenuLabel>
            {name}
            <span className="block text-xs font-normal text-muted-foreground">
              {p.email}
            </span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link href={workspace}>
              <Building2 />
              Saved workspace · {p.name}
            </Link>
          </DropdownMenuItem>
          {allowed("profile") && (
            <DropdownMenuItem onSelect={() => go("My Info")}>
              <UserRound />
              My Info
            </DropdownMenuItem>
          )}
          <DropdownMenuItem
            onSelect={() => {
              drawer(false);
              open("Switch demo user");
            }}
          >
            <Users /> Switch demo user
          </DropdownMenuItem>
          {allowed("settings") && (
            <DropdownMenuItem onSelect={() => go("Settings")}>
              <Settings2 />
              Settings
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={logout}>
            <LogOut />
            Logout
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }
  const visible = (label: string) =>
    allowed(
      ["My Projects", "My Tasks"].includes(label)
        ? "projects"
        : label === "Attendance"
          ? "attendance"
          : label === "Home"
            ? "dashboard"
            : "my-zone",
    );
  const links = groups
    .flatMap(([, ...items]) => items.map(([label]) => label))
    .filter(visible);
  const available: string[] = [
    ...links,
    ...(allowed("profile") ? ["My Info"] : []),
    ...(allowed("settings") ? ["Settings"] : []),
    ...(allowed("assistant") &&
    db.prefs.organization?.["Demo assistant"] !== "Disabled"
      ? ["Talk to CARVE"]
      : []),
  ];
  const requested = q("page");
  const slug =
    requested === "attendance-report" || requested === "attendance-details"
      ? "attendance"
      : requested;
  const page = slug
    ? (available.find((t) => pageSlug(t) === slug) ?? "Unavailable")
    : "Home";
  const sidebar = (
    <EmployeeSidebar
      groups={groups}
      page={page}
      go={go}
      available={available}
      compact={compact}
      mobile={mobile}
      counts={{ "My Tasks": todo.length, "Action Items": openCount }}
      profile={profile(true)}
      workspace={workspace}
      dismiss={() => drawer(false)}
      switchUser={() => {
        drawer(false);
        open("Switch demo user");
      }}
    />
  );
  const result = [
    ...new Set([
      ...available,
      "My performance",
      ...(allowed("projects") ? projects.map((p) => p.name) : []),
      ...todo,
      ...pending,
      "Settings",
    ]),
  ];
  return (
    <HomeContext.Provider value={{ s, update, show, close, action, log, go }}>
      <div className="employee-home" data-rail={compact}>
        <aside>
          {sidebar}
          <button
            aria-label={compact ? "Expand sidebar" : "Collapse sidebar"}
            tabIndex={-1}
            className="sidebar-edge"
            onClick={toggle}
          />
        </aside>
        <div className="canvas">
          <header>
            <button
              aria-label="Toggle sidebar"
              aria-expanded={mobile || !compact}
              aria-keyshortcuts="Control+b Meta+b"
              title="Toggle sidebar (Ctrl+B)"
              onClick={toggle}
            >
              <PanelLeft />
            </button>
            <strong>
              {["My Projects", "My Tasks", "Action Items"].includes(page) && (
                <span className="hidden md:inline text-muted-foreground font-normal">
                  Workspace　/　
                </span>
              )}
              {["Timesheets", "Leaves & WFH"].includes(page) && (
                <span className="hidden md:inline text-muted-foreground font-normal">
                  Time & Attendance　/　
                </span>
              )}
              {[
                "Recognition",
                "Resource Ratings",
                "Work & Capacity",
                "MRR & Allocation",
              ].includes(page) && (
                <span className="hidden md:inline text-muted-foreground font-normal">
                  Performance　/　
                </span>
              )}
              {page === "My Info" && (
                <span className="hidden md:inline text-muted-foreground font-normal">
                  Profile　/　
                </span>
              )}
              {page === "Attendance" ? (
                <>
                  <span className="hidden md:inline text-muted-foreground font-normal">
                    Time & Attendance　/　Attendance　/　
                  </span>
                  Report
                </>
              ) : (
                page
              )}
            </strong>

            <button
              className="search"
              aria-label="Search"
              onClick={() => find(true)}
            >
              <Search />
              <span>Search…</span>
              <kbd>Ctrl K</kbd>
            </button>
            <button
              aria-label="Theme"
              onClick={() =>
                save((d) => {
                  d.prefs[p.id] = {
                    ...d.prefs[p.id],
                    Appearance: document.documentElement.classList.contains(
                      "dark",
                    )
                      ? "Light"
                      : "Dark",
                  };
                })
              }
            >
              <Moon className="dark:hidden" />
              <Sun className="hidden dark:block" />
            </button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button aria-label="Notifications" className="relative">
                  <Bell />
                  {!!unread.length && <i className="dot" />}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-72">
                <DropdownMenuItem onSelect={() => update({ read: notices })}>
                  Mark all as read ({unread.length})
                </DropdownMenuItem>
                {notices.map((n, i) => (
                  <DropdownMenuItem
                    key={n}
                    onSelect={() => {
                      update({ read: [...s.read, n] });
                      if (i < 3 && !s.done.includes(n)) action(n);
                      else
                        show(
                          n,
                          i === 3
                            ? "GA5 · December 2026"
                            : i === 4
                              ? "Annual leave · 21 December"
                              : "Completed",
                        );
                    }}
                  >
                    <span
                      className={
                        unread.includes(n)
                          ? "font-bold"
                          : "text-muted-foreground"
                      }
                    >
                      {n}
                    </span>
                    <small className="ml-auto">
                      {[5, 15, 30, 45, 55][i]}m ago
                    </small>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            {profile(false)}
          </header>
          <main
            key={page}
            data-role="Employee"
            data-view="/dashboard/employee"
            data-page={page}
          >
            {page !== "Home" ? (
              <EmployeePage page={page} go={go} />
            ) : (
              <>
                <div id="greeting" className="line">
                  <div>
                    <h1>
                      Good afternoon,{" "}
                      {s.info?.["Preferred name"] || name.split(" ")[0]} <Sun />
                    </h1>
                    <time dateTime={keyOf(today)}>
                      {format(today, "EEEE, d MMMM yyyy")}
                    </time>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button className="primary push">
                        <Plus />
                        Quick actions
                        <ChevronDown />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {[
                        "Timesheets",
                        "Attendance",
                        "My Tasks",
                        "Action Items",
                        "Leaves & WFH",
                      ]
                        .filter(visible)
                        .map((t) => (
                          <DropdownMenuItem key={t} onSelect={() => go(t)}>
                            {t}
                          </DropdownMenuItem>
                        ))}
                      <DropdownMenuItem asChild>
                        <Link href={workspace}>Saved workspace · {p.name}</Link>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                <Tabs.Root
                  className="home-tabs"
                  value={tab}
                  onValueChange={change}
                >
                  <Tabs.List aria-label="Home views" className="home-switch">
                    {["Overview", "My Performance", "Project Performance"].map(
                      (t) => (
                        <Tabs.Trigger key={t} value={t}>
                          {t}
                          {tab === t && (
                            <motion.span layoutId="home-underline" />
                          )}
                        </Tabs.Trigger>
                      ),
                    )}
                  </Tabs.List>
                  <Tabs.Content value="Overview" className="overview">
                    <Today />
                    <MonthSummary onOpen={() => change("My Performance")} />
                    {allowed("projects") && (
                      <ProjectPerformance
                        overview={() => change("Project Performance")}
                      />
                    )}
                  </Tabs.Content>
                  <Tabs.Content
                    value="My Performance"
                    className="personal-view"
                  >
                    <Performance />
                  </Tabs.Content>
                  <Tabs.Content value="Project Performance">
                    {allowed("projects") ? (
                      <ProjectPerformance />
                    ) : (
                      <section className="box">
                        Project access is unavailable for this role.
                      </section>
                    )}
                  </Tabs.Content>
                </Tabs.Root>
              </>
            )}
          </main>
        </div>
      </div>
      <DailyDrawer request={request} close={() => openTime(null)} />
      <Sheet open={mobile} onOpenChange={drawer}>
        <SheetContent
          side="left"
          showCloseButton={false}
          className="w-72 max-w-[92vw] gap-0 p-0"
        >
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          {sidebar}
        </SheetContent>
      </Sheet>
      <Dialog open={!!dialog} onOpenChange={(v) => !v && close()}>
        <DialogContent className="max-h-[90dvh] overflow-auto">
          <DialogTitle>{dialog?.title}</DialogTitle>
          <DialogDescription>{name} · Demo records</DialogDescription>
          {dialog?.content}
        </DialogContent>
      </Dialog>
      <Dialog
        open={search}
        onOpenChange={(v) => {
          find(v);
          type("");
        }}
      >
        <DialogContent className="p-2">
          <DialogTitle className="sr-only">Search CARVE</DialogTitle>
          <DialogDescription className="sr-only">
            Find tasks, projects and sections
          </DialogDescription>
          <Command>
            <CommandInput
              placeholder="Search CARVE…"
              value={query}
              onValueChange={type}
            />
            <CommandList>
              <CommandEmpty>No matches</CommandEmpty>
              {result.map((x) => {
                const i = x.toLowerCase().indexOf(query.toLowerCase());
                return (
                  <CommandItem
                    key={x}
                    value={x}
                    onSelect={() => {
                      type("");
                      go(x);
                    }}
                  >
                    {i < 0 || !query ? (
                      x
                    ) : (
                      <span>
                        {x.slice(0, i)}
                        <mark>{x.slice(i, i + query.length)}</mark>
                        {x.slice(i + query.length)}
                      </span>
                    )}
                  </CommandItem>
                );
              })}
            </CommandList>
          </Command>
        </DialogContent>
      </Dialog>
    </HomeContext.Provider>
  );
}
