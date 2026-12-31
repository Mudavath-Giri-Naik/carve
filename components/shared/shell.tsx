"use client";
import { useEffect, useState, useRef } from "react";
import {
  motion,
  MotionConfig,
  AnimatePresence,
  LayoutGroup,
} from "motion/react";
import {
  Highlight,
  HighlightItem,
} from "@/components/animate-ui/primitives/effects/highlight";
import { TooltipProvider } from "@/components/animate-ui/components/animate/tooltip";
import { Tip, UserPresenceAvatar } from "./movement";
import { ChevronRight } from "lucide-react";
import { Pages } from "./pages";
import { usePathname, useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import desktop from "./desktop.module.css";
import Image from "next/image";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import {
  PanelLeft,
  Search,
  Bell,
  Moon,
  Sun,
  AudioLines,
  LayoutDashboard,
  CalendarDays,
  FolderKanban,
  Users,
  Shield,
  Settings,
  UserRound,
  Network,
  Building2,
  Inbox,
  ChartColumn,
  ChevronsUpDown,
  LogOut,
  Repeat2,
} from "lucide-react";
import { toast } from "sonner";
import {
  Button,
  Face,
  Pick,
  row,
  grid,
  muted,
  Workspace,
  useWork,
  newEntry,
} from "./work";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Command,
  CommandInput,
  CommandList,
  CommandItem,
  CommandEmpty,
} from "@/components/ui/command";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAppearance } from "./appearance";
import {
  tab,
  changes,
  repo,
  login,
  logout,
  activate,
  session,
  reset,
} from "@/data/repo";
import { DB, Role, clock, home, scope } from "@/domain/model";
import Loading from "@/app/loading";
import { Dashboard } from "@/features/dashboards";
import { Zone } from "@/features/personal";
import { Projects } from "@/features/projects";
import { People, Reports } from "@/features/people";
import { Portfolio, Admin } from "@/features/organization";
import { Approvals } from "@/features/leave";
import { Assistant, Profile, Preferences } from "@/features/account";
import {
  permitted,
  publish,
  roleName,
  landing,
  validateAccess,
} from "@/domain/ops";
import { roles } from "@/domain/model";
import { EmployeeHome } from "@/features/home/home";
import { Employee } from "@/features/employee";
import { Attendance } from "@/features/attendance/history";
import { Developer } from "@/features/development";
import { Quality } from "@/features/quality";
import { Workload } from "@/features/workload";
import { Planning } from "@/features/planning";
import { Resources } from "@/features/resources";
import { Delivery } from "@/features/delivery";
import { Employment } from "@/features/employment";
import { Finance } from "@/features/finance";
import { Business } from "@/features/business";
import { Executive } from "@/features/executive";
import { Access } from "@/features/access";
export const modules = [
  ["access", "Roles & permissions", Shield, AccessPage, ["Admin"]],

  ["business", "Business overview", ChartColumn, Business, ["CEO"]],
  ["departments", "Departments", Building2, Executive, ["CEO"]],

  ["workforce", "Workforce", Users, Business, ["Vice President", "CEO"]],
  [
    "matrix",
    "Performance matrix",
    ChartColumn,
    Business,
    ["Vice President", "CEO"],
  ],

  [
    "billing",
    "Revenue & MRR",
    ChartColumn,
    Finance,
    ["Finance Manager", "CEO", "Vice President", "Delivery Manager"],
  ],
  [
    "contributions",
    "Employee credits",
    Users,
    Finance,
    ["Finance Manager", "Resource Manager", "Manager"],
  ],
  ["compensation", "Compensation", Shield, Finance, ["Finance Manager"]],

  ["employment", "Employment", Users, Employment, ["HR"]],
  ["evaluations", "Performance records", ChartColumn, Employment, ["HR"]],

  [
    "portfolio",
    "Delivery portfolio",
    FolderKanban,
    Delivery,
    ["Delivery Manager", "Vice President", "CEO"],
  ],
  [
    "risks",
    "Risks & quality",
    Shield,
    Delivery,
    ["Manager", "Delivery Manager", "Vice President", "CEO"],
  ],
  [
    "effort",
    "SOW & effort",
    ChartColumn,
    Delivery,
    ["Manager", "Delivery Manager", "Vice President", "CEO"],
  ],
  [
    "milestones",
    "Milestones",
    CalendarDays,
    Delivery,
    ["Manager", "Delivery Manager", "Vice President", "CEO"],
  ],

  [
    "allocations",
    "Allocation planner",
    CalendarDays,
    Resources,
    ["Resource Manager"],
  ],
  ["bench", "Bench & capacity", Users, Resources, ["Resource Manager"]],
  ["utilization", "Utilization", ChartColumn, Resources, ["Resource Manager"]],

  ["planning", "Managed projects", FolderKanban, Planning, ["Manager"]],
  ["iterations", "Sprints", CalendarDays, Planning, ["Manager"]],

  ["workload", "Workload & ratings", Users, Workload, ["Team Lead", "Manager"]],

  ["verification", "Testing queue", Inbox, Quality, ["QA Engineer"]],
  ["defects", "Defect tracker", Shield, Quality, ["QA Engineer"]],
  ["quality-report", "QA reports", ChartColumn, Quality, ["QA Engineer"]],

  ["sprints", "Sprint overview", CalendarDays, Developer, ["Developer"]],
  ["fixes", "My bugs", Inbox, Developer, ["Developer"]],

  [
    "personal",
    "My dashboard",
    LayoutDashboard,
    Employee,
    roles.filter((x) => x !== "Employee" && x !== "Admin"),
  ],
  ["attendance", "My attendance", CalendarDays, Attendance],

  ["my-zone", "My Zone", CalendarDays, Zone],
  [
    "projects",
    "My Project Performance",
    FolderKanban,
    Projects,
    roles.filter((k) => k !== "Admin"),
  ],
  ["people", "People", Users, People, ["HR"]],
  ["approvals", "Approvals", Inbox, Approvals, ["Manager", "HR", "Team Lead"]],
  ["teams", "Teams", Network, Portfolio, ["Manager", "CEO", "Team Lead"]],
  ["clients", "Clients", Building2, Portfolio, ["Manager", "CEO"]],
  ["reports", "Reports", ChartColumn, Reports],
  ["admin", "Administration", Shield, Admin, ["Admin"]],
  ["profile", "My Profile", UserRound, Profile],
  ["settings", "Settings", Settings, Preferences],
  ["assistant", "Talk to CARVE", AudioLines, Assistant],
] as const;
function AccessPage() {
  return <Access catalog={modules} />;
}
export default function Shell() {
  const [client] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: false } } }),
  );
  const [s, set] = useState<ReturnType<typeof session>>(null);
  useEffect(() => {
    function check() {
      if (!session() && location.pathname === home("Employee")) {
        activate("C1001", "Employee");
      }
      const v = session();
      if (!v) location.replace("/login");
      else set(v);
    }
    check();
    window.addEventListener("pageshow", check);
    window.addEventListener("carve-identity", check);
    return () => {
      window.removeEventListener("pageshow", check);
      window.removeEventListener("carve-identity", check);
    };
  }, []);
  return (
    <QueryClientProvider client={client}>
      {s ? <Page key={s.id + s.role} {...s} client={client} /> : <Loading />}
    </QueryClientProvider>
  );
}
function Page({
  id,
  role: r,
  client,
}: {
  id: string;
  role: Role;
  client: QueryClient;
}) {
  const path = usePathname(),
    params = useSearchParams(),
    busy = useRef(false);
  const [today, setDate] = useState(() => clock());
  useEffect(() => {
    const id = setInterval(() => setDate(clock()), 15000);
    return () => clearInterval(id);
  }, []);
  const queryKey = ["workspace", id, r],
    { data: db, error, refetch } = useQuery({ queryKey, queryFn: repo.read });
  useEffect(() => {
    const channel = changes();
    if (!channel) return;
    channel.onmessage = () => void refetch();
    return () => channel.close();
  }, [refetch]);
  if (error)
    return (
      <div className="p-10">
        Unable to load workspace{" "}
        <Button onClick={() => refetch()}>Retry</Button>
        <Button onClick={reset}>Reset demo data</Button>
      </div>
    );
  if (!db) return <Loading />;
  const p = db.people.find((x) => x.id === id);
  if (!p?.active || !p.roles.includes(r))
    return (
      <div className="p-10">
        Access unavailable <Button onClick={logout}>Sign out</Button>
      </div>
    );
  async function save(fn: (d: DB) => void, label = "Changes saved") {
    if (!db || !p || busy.current) return false;
    busy.current = true;
    try {
      if (tab.getItem("fail")) {
        tab.removeItem("fail");
        throw Error("Simulated failure. Retry to save.");
      }
      const d = structuredClone(db);
      fn(d);
      validateAccess(db, d, r, path);
      publish(db, d);
      d.rev++;
      d.audit.unshift(
        newEntry(p, clock(), label, {
          notes: new Date().toISOString(),
          status: r,
        }),
      );
      await repo.save(d, db.rev);
      const channel = changes();
      channel?.postMessage(d.rev);
      channel?.close();
      client.setQueryData(queryKey, d);
      toast.success(label);
      return true;
    } catch (e) {
      toast.error((e as Error).message);
      return false;
    } finally {
      busy.current = false;
    }
  }
  return (
    <Workspace.Provider
      value={{
        db,
        p,
        r,
        path,
        today,
        save,
        ...scope(db, p, r),
        name: (id) => db.people.find((x) => x.id === id)?.name || "Unassigned",
        q: (k, f = "") => params.get(k) ?? f,
        param: (v) => {
          const u = new URLSearchParams(location.search);
          Object.entries(v).forEach(([k, s]) =>
            s ? u.set(k, s) : u.delete(k),
          );
          history.replaceState(null, "", path + "?" + u);
        },
      }}
    >
      <MotionConfig reducedMotion="user">
        <TooltipProvider openDelay={180} closeDelay={80}>
          <Frame />
        </TooltipProvider>
      </MotionConfig>
    </Workspace.Provider>
  );
}
function Frame() {
  const { db, p, r, path, save, projects, q, own } = useWork(),
    [expanded, expand] = useState(() =>
      path === home(r) && r === "Employee" ? "/my-zone" : "",
    ),
    [modal, open] = useState(""),
    [rail, toggle] = useState(() => innerWidth < 1240),
    [term, search] = useState(""),
    router = useRouter();
  useEffect(() => {
    const m = matchMedia("(max-width:1239px)");
    function update() {
      toggle(m.matches);
    }
    m.addEventListener("change", update);
    return () => m.removeEventListener("change", update);
  }, []);
  const activeTab = q("tab");
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    document.querySelectorAll("main > [data-slot=tabs] ~ *").forEach((el) =>
      el.animate(
        [
          { opacity: 0.55, transform: "translateY(4px)" },
          { opacity: 1, transform: "translateY(0)" },
        ],
        { duration: 210, easing: "ease-out" },
      ),
    );
  }, [activeTab, path]);
  const prefs = db.prefs[p.id] || {},
    theme = prefs.Appearance || "Dark";
  useAppearance(theme, prefs["Color palette"]);
  const preview =
    r === "Employee" &&
    path === home(r) &&
    q("workspace") !== "live" &&
    permitted(db, r, "dashboard");
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        if (preview) return;
        open("Search");
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [preview]);
  useEffect(() => {
    open("");
    search("");
  }, [path]);
  const nav = modules.filter(
      (m) =>
        permitted(db, r, m[0]) &&
        (m[0] !== "assistant" ||
          db.prefs.organization?.["Demo assistant"] !== "Disabled") &&
        (!m[4] || (m[4] as readonly Role[]).includes(r)),
    ),
    current = nav.find((m) => "/" + m[0] === path),
    Content =
      path === home(r)
        ? permitted(db, r, "dashboard")
          ? Dashboard
          : undefined
        : current?.[3];
  const alerts = db.alerts.filter(
    (x) => x.owner === p.id && x.status === "Open",
  );
  const links = [
    ...(permitted(db, r, "dashboard")
      ? [[home(r), "Dashboard", LayoutDashboard] as const]
      : []),
    ...nav.map(
      ([url, label, icon]) =>
        [
          "/" + url,
          url === "projects"
            ? r === "Employee"
              ? "My projects"
              : r === "Manager"
                ? "Goals & tasks"
                : "Project board"
            : label,
          icon,
        ] as const,
    ),
  ];

  const group = (url: string) =>
    ["/profile", "/settings", "/assistant"].includes(url)
      ? "Account"
      : ["/attendance", "/my-zone", "/personal"].includes(url)
        ? "Personal"
        : url === home(r)
          ? "Overview"
          : url === "/reports"
            ? "Insights"
            : roleName(r);
  links.sort(
    (a, b) =>
      ["Overview", roleName(r), "Personal", "Insights", "Account"].indexOf(
        group(a[0]),
      ) -
      ["Overview", roleName(r), "Personal", "Insights", "Account"].indexOf(
        group(b[0]),
      ),
  );
  const assistantEnabled = nav.some((m) => m[0] === "assistant");
  const pending = db.requests.filter(
    (x) =>
      x.status === "Pending" &&
      x.owner !== p.id &&
      (r === "HR" ||
        (x.category !== "Correction" &&
          db.teams.some(
            (t) =>
              t.members.includes(x.owner) && [t.manager, t.lead].includes(p.id),
          ))),
  ).length;
  const profile = (small: boolean) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          className="h-12 w-full justify-start px-1"
          aria-label="Profile"
        >
          <UserPresenceAvatar
            active={db.attendance.some((x) => own(x) && x.status === "Open")}
          >
            <Face name={p.name} />
          </UserPresenceAvatar>
          {!small && (
            <>
              <span className="min-w-0 flex-1 text-left">
                <strong className="block truncate">{p.name}</strong>
                <span className="block truncate text-xs font-normal text-muted-foreground">
                  {p.email}
                </span>
              </span>
              <ChevronsUpDown />
            </>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem
          onSelect={() => {
            search("");
            open("Switch demo user");
          }}
        >
          <Repeat2 />
          Switch demo user
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => router.push("/profile")}>
          My Profile
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => router.push("/settings")}>
          Settings
        </DropdownMenuItem>
        <DropdownMenuItem variant="destructive" onSelect={logout}>
          <LogOut />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
  const sections: Record<string, string[]> = {
    "/my-zone": [
      "Timesheet",
      "Leaves",
      "Action Items",
      "Resource Rating",
      "MRR Credit Allocation",
      "Overview",
    ],
    "/projects": ["Goals", "Task board", "Performance", "Bugs"],
    "/people": ["Directory", "Hierarchy", "Assets", "Holidays", "Balances"],
    "/admin": [
      "Users",
      "Teams",
      "Departments",
      "Team types",
      "Clients",
      "Projects",
      "Allocations",
      "Audit",
    ],
    "/profile": ["My Info", "Org Chart"],
  };
  const sidebar = (small: boolean) => (
    <div className="flex h-full flex-col bg-sidebar px-3 py-2 text-sidebar-foreground">
      <Button
        variant="ghost"
        className="h-12 shrink-0 justify-start px-1"
        aria-label="Switch workspace user"
        onClick={() => {
          search("");
          open("Switch demo user");
        }}
      >
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-foreground">
          <Image src="/icon.svg" unoptimized width={23} height={23} alt="" />
        </span>
        {!small && (
          <>
            <span className="grid text-left">
              <strong>{db.prefs.organization?.Organization || "CARVE"}</strong>
              <span className="text-xs font-normal">{roleName(r)}</span>
            </span>
            <ChevronsUpDown className="ml-auto" />
          </>
        )}
      </Button>
      <div className="flex shrink-0 flex-wrap items-center">
        <Tip label="Search workspace">
          <Button
            variant="ghost"
            className="my-1 flex-1 shrink-0 justify-start px-3 text-muted-foreground"
            aria-label="Search"
            onClick={() => open("Search")}
          >
            <Search />
            {!small && (
              <>
                Search <kbd className="ml-auto text-xs">⌘ K</kbd>
              </>
            )}
          </Button>
        </Tip>
        <Tip label="Open assistant">
          <Button
            size="icon"
            variant="ghost"
            className="hidden md:inline-flex mx-auto"
            aria-label="Open assistant"
            disabled={!assistantEnabled}
            onClick={() => open("Talk to CARVE")}
          >
            <AudioLines />
          </Button>
        </Tip>
      </div>
      <nav
        className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden [scrollbar-width:thin]"
        aria-label="Workspace"
      >
        <LayoutGroup id={small ? "rail" : "workspace"}>
          <Highlight
            hover
            controlledItems
            mode="parent"
            containerClassName="relative flex flex-col gap-0.5"
            className="pointer-events-none rounded-lg bg-foreground/7"
            transition={{ type: "spring", stiffness: 420, damping: 36 }}
          >
            {links.map(([url, label, Icon], i) => {
              const children = sections[url],
                show = !small && expanded === url;
              const link = (
                <Link
                  href={url}
                  aria-label={label}
                  aria-current={path === url ? "page" : undefined}
                  onClick={() => open("")}
                  className="relative flex h-9 min-w-0 flex-1 items-center gap-2 rounded-lg pl-3 pr-0 text-[13px]"
                >
                  <Icon className="size-4 shrink-0" />
                  {!small && <span className="leading-tight">{label}</span>}
                  {!small && url === "/approvals" && pending > 0 && (
                    <span className="ml-auto rounded-full bg-blue-500/15 px-2 text-xs text-blue-600 dark:text-blue-300">
                      {pending}
                    </span>
                  )}
                </Link>
              );
              return (
                <div key={url}>
                  {!small &&
                    (i === 0 || group(url) !== group(links[i - 1][0])) && (
                      <p className="px-3 py-1 text-xs font-medium text-muted-foreground">
                        {group(url)}
                      </p>
                    )}
                  <HighlightItem value={url}>
                    <div className="relative flex items-center">
                      {path === url && (
                        <motion.span
                          layoutId="current-page"
                          className="pointer-events-none absolute inset-0 rounded-lg bg-foreground/10"
                          transition={{
                            type: "spring",
                            stiffness: 400,
                            damping: 36,
                          }}
                        />
                      )}
                      {small ? <Tip label={label}>{link}</Tip> : link}
                      {!small && children && (
                        <button
                          aria-expanded={show}
                          aria-label={"Toggle " + label + " links"}
                          className="relative grid size-7 shrink-0 place-items-center rounded-md hover:bg-foreground/10"
                          onClick={() => expand(show ? "" : url)}
                        >
                          <ChevronRight
                            className={
                              "size-4 transition-transform " +
                              (show ? "rotate-90" : "")
                            }
                          />
                        </button>
                      )}
                    </div>
                  </HighlightItem>
                  <AnimatePresence initial={false}>
                    {show && children && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="ml-5 border-l pl-2">
                          {children.map((name, j) => {
                            const v =
                              url === "/profile" ? (j ? "org" : "") : name;
                            return (
                              <HighlightItem key={name} value={url + name}>
                                <Link
                                  className="relative flex h-8 items-center rounded-md px-2 text-xs aria-current:font-bold"
                                  aria-current={
                                    path === url &&
                                    q(
                                      "tab",
                                      url === "/profile" ? "" : children[0],
                                    ) === v
                                      ? "page"
                                      : undefined
                                  }
                                  href={url + "?tab=" + encodeURIComponent(v)}
                                  onClick={() => open("")}
                                >
                                  {name}
                                </Link>
                              </HighlightItem>
                            );
                          })}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </Highlight>
        </LayoutGroup>
      </nav>
      <div className="mt-1 shrink-0">{profile(small)}</div>
    </div>
  );
  function switchUser(email: string) {
    const user = login(db, email);
    if (user) router.replace(landing(db, user.view));
    else location.replace("/login");
  }
  const users = db.people.filter(
    (x) =>
      x.active &&
      x.roles.length &&
      [
        x.name,
        x.email,
        x.dept,
        ...x.roles,
        ...db.teams
          .filter(
            (t) =>
              t.members.includes(x.id) || t.lead === x.id || t.manager === x.id,
          )
          .map((t) => t.name),
      ]
        .join(" ")
        .toLowerCase()
        .includes(term.toLowerCase()),
  );
  return (
    <div
      className={
        (preview ? "" : desktop.frame) +
        " flex min-h-svh " +
        (prefs.Density === "Compact" ? "[&_main]:text-xs " : "")
      }
    >
      {preview ? (
        <EmployeeHome key={p.id} open={open} />
      ) : (
        <>
          <aside
            className={
              "sticky top-0 hidden h-svh shrink-0 border-r md:block motion-safe:transition-[width] motion-safe:duration-250 " +
              (rail ? "w-16" : "w-60 2xl:w-64")
            }
          >
            {sidebar(rail)}
          </aside>
          <div className="min-w-0 flex-1">
            <header className="sticky top-0 z-20 flex h-14 max-sm:[&_[data-picker]]:max-w-[25vw] max-sm:[&_button]:px-1 max-sm:[&_button]:shrink items-center gap-1 border-b bg-background px-2 md:px-4">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Toggle sidebar"
                onClick={() =>
                  innerWidth < 768 ? open("Navigation") : toggle(!rail)
                }
              >
                <PanelLeft />
              </Button>
              {r === "Employee" && (
                <Link
                  className="text-sm font-semibold text-blue-600 dark:text-blue-400"
                  href={home(r)}
                >
                  Home
                </Link>
              )}
              <span className="mr-2 hidden border-l pl-4 text-muted-foreground lg:block">
                Workspace <ChevronRight className="mx-2 inline size-4" />{" "}
                <span className="text-foreground">
                  {current?.[1] || roleName(r)}
                </span>
              </span>
              {p.roles.length > 1 && (
                <Pick
                  label="Switch view"
                  value={r}
                  options={p.roles}
                  onChange={(v) => {
                    activate(p.id, v as Role);
                    router.replace(landing(db, v as Role));
                  }}
                />
              )}
              <Button
                className="ml-auto px-2"
                variant="ghost"
                aria-label="Talk to CARVE"
                disabled={!assistantEnabled}
                onClick={() => open("Talk to CARVE")}
              >
                <AudioLines />
                <span className="hidden lg:inline">Talk to CARVE</span>
              </Button>
              <Button
                size="icon"
                aria-label="Notifications"
                variant="ghost"
                className="relative"
                onClick={() => open("Notifications")}
              >
                <Bell />
                {!!alerts.length && (
                  <span
                    aria-hidden
                    className="absolute right-0 top-0 grid min-w-4 place-items-center rounded-full bg-blue-600 px-1 text-[10px] text-white"
                  >
                    {alerts.length > 99 ? "99+" : alerts.length}
                  </span>
                )}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Theme"
                className="max-sm:size-8"
                onClick={() =>
                  save((d) => {
                    d.prefs[p.id] = {
                      ...prefs,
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
              </Button>
              <div className="md:hidden">{profile(true)}</div>
            </header>
            <main
              data-view={path}
              data-tab={q("tab")}
              key={path}
              data-role={r}
              className={
                grid +
                " p-4 pb-24 [overflow-wrap:anywhere] max-sm:[&_button]:min-h-11 max-sm:[&_a]:min-h-11"
              }
            >
              {path !== home(r) && (
                <div className={row}>
                  <Button variant="link" asChild className="px-0">
                    <Link
                      href={
                        permitted(db, r, "dashboard") ? home(r) : landing(db, r)
                      }
                    >
                      Back to dashboard
                    </Link>
                  </Button>{" "}
                  / <h1 className="text-lg font-semibold">{current?.[1]}</h1>
                </div>
              )}
              {Content ? <Content /> : <p>Access unavailable</p>}
            </main>
          </div>
        </>
      )}
      <Dialog
        open={["Switch demo user", "Search"].includes(modal)}
        onOpenChange={(v) => !v && open("")}
      >
        <DialogContent className="lg:max-w-3xl">
          <DialogTitle>{modal}</DialogTitle>
          <DialogDescription>
            {modal === "Search"
              ? "Open a workspace page"
              : "Preview a role or choose a fictional identity"}
          </DialogDescription>
          {modal === "Switch demo user" && (
            <Pick
              label="Preview role"
              options={{
                "": "Select a workspace",
                ...Object.fromEntries(roles.map((k) => [k, roleName(k)])),
              }}
              value=""
              onChange={(v) => {
                const role = v as Role;
                const actor =
                  db.people.find(
                    (x) =>
                      x.active && x.view === role && x.roles.includes(role),
                  ) ||
                  db.people.find((x) => x.active && x.roles.includes(role));
                if (!actor) {
                  toast.error("No active user for this role");
                  return;
                }
                open("");
                activate(actor.id, role);
                router.replace(landing(db, role));
              }}
            />
          )}
          <Command shouldFilter={modal === "Search"}>
            <CommandInput placeholder="Search…" onValueChange={search} />
            <CommandList className="max-h-[65vh] lg:[&_[cmdk-list-sizer]]:grid lg:[&_[cmdk-list-sizer]]:grid-cols-2 lg:[&_nav]:col-span-2">
              <CommandEmpty>No matches</CommandEmpty>
              {modal === "Search" ? (
                [
                  ...links.map(([u, l]) => [u, l]),
                  ...(nav.some((m) => m[0] === "projects")
                    ? ["Manager", "Team Lead"].includes(r)
                      ? projects
                      : scope(db, p, "Employee").projects
                    : []
                  ).map((x) => ["/projects?project=" + x.id, x.name]),
                ].map(([url, label]) => (
                  <CommandItem
                    key={url}
                    onSelect={() => {
                      open("");
                      router.push(url);
                    }}
                  >
                    {label}
                  </CommandItem>
                ))
              ) : (
                <Pages
                  key={term}
                  items={users}
                  size={12}
                  height={33}
                  reserve={250}
                >
                  {(x) => (
                    <CommandItem
                      key={x.id}
                      value={x.email}
                      onSelect={() => switchUser(x.email)}
                    >
                      <Face name={x.name} />
                      <div>
                        {x.name} · {x.roles.join(", ")}
                        <p className={muted}>
                          {x.email} ·{" "}
                          {db.teams.find(
                            (t) =>
                              t.members.includes(x.id) ||
                              t.lead === x.id ||
                              t.manager === x.id,
                          )?.name || x.dept}
                        </p>
                      </div>
                    </CommandItem>
                  )}
                </Pages>
              )}
            </CommandList>
          </Command>
        </DialogContent>
      </Dialog>
      <Sheet
        open={!!modal && !["Switch demo user", "Search"].includes(modal)}
        onOpenChange={(v) => !v && open("")}
      >
        <SheetContent
          side={modal === "Navigation" ? "left" : "right"}
          className="overflow-auto p-5"
        >
          <SheetTitle>{modal}</SheetTitle>
          <SheetDescription>
            {p.name} · {r}
          </SheetDescription>
          {modal === "Navigation" ? (
            sidebar(false)
          ) : modal === "Notifications" ? (
            <>
              <Pages items={alerts} height={58}>
                {(x) => (
                  <motion.div
                    key={x.id}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      delay: Math.min(alerts.indexOf(x), 5) * 0.04,
                    }}
                    whileHover={{ x: 3 }}
                  >
                    <Button
                      asChild
                      className="h-auto w-full justify-start whitespace-normal py-3 text-left"
                      variant="outline"
                    >
                      <Link
                        onClick={() => open("")}
                        href={x.project || "/my-zone"}
                      >
                        <Bell className="text-muted-foreground" />
                        {x.title}
                      </Link>
                    </Button>
                  </motion.div>
                )}
              </Pages>
              {alerts.length ? (
                <Button
                  onClick={() =>
                    save((d) => {
                      d.alerts
                        .filter((x) => x.owner === p.id)
                        .forEach((x) => (x.status = "Read"));
                    })
                  }
                >
                  Mark all as read
                </Button>
              ) : (
                <p>No unread notifications</p>
              )}
            </>
          ) : (
            <Assistant />
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
