import { useId, type ReactNode } from "react";
import Link from "next/link";
import { Collapsible } from "radix-ui";
import { toast } from "sonner";
import {
  ChevronsUpDown,
  ChevronRight,
  LayoutGrid,
  CalendarDays,
  ChartNoAxesCombined,
  Check,
  Users,
  Building2,
  Folder,
  Link2,
  PinOff,
  Ellipsis,
  Frame,
  ChartPie,
  Compass,
  Sparkles,
  Settings2,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tip } from "@/components/shared/movement";
import {
  Highlight,
  HighlightItem,
} from "@/components/animate-ui/primitives/effects/highlight";
import { projects } from "./model";
import { useHome } from "./shared";
import "./sidebar.css";

const groupIcons = [LayoutGrid, CalendarDays, ChartNoAxesCombined];
const projectIcons = [Frame, ChartPie, Compass];
type Section = readonly [string, ...(readonly [string, LucideIcon])[]];
type Props = {
  groups: readonly Section[];
  available: string[];
  page: string;
  go: (label: string) => void;
  counts: Record<string, number>;
  compact: boolean;
  mobile: boolean;
  profile: ReactNode;
  switchUser: () => void;
  dismiss: () => void;
  workspace: string;
};
export function EmployeeSidebar({
  groups,
  available,
  page,
  go,
  counts,
  compact,
  mobile,
  profile,
  switchUser,
  dismiss,
  workspace,
}: Props) {
  const { s, update } = useHome();
  const id = useId();
  const hidden = s.unpinned ?? [];
  const side = mobile ? "bottom" : "right";
  async function copy(name: string) {
    const url = new URL("/dashboard/employee", location.origin);
    url.searchParams.set("page", "my-projects");
    url.searchParams.set("project", name);
    try {
      await navigator.clipboard.writeText(url.href);
      toast.success("Project link copied");
    } catch {
      window.prompt("Copy project link", url.href);
    }
  }
  function item(label: string, Icon: LucideIcon) {
    const button = (
      <button
        aria-label={label}
        aria-current={label === page ? "page" : undefined}
        onClick={() => go(label)}
      >
        <Icon />
        {!compact && (
          <>
            {label}
            {counts[label] > 0 && <em>{counts[label]}</em>}
          </>
        )}
      </button>
    );
    return (
      <HighlightItem key={label} value={label}>
        <div>{compact ? <Tip label={label}>{button}</Tip> : button}</div>
      </HighlightItem>
    );
  }
  return (
    <div className="employee-menu carve-nav" data-compact={compact}>
      <div className="workspace-switch">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button aria-label="Switch workspace user">
              <span className="carve-stamp">
                <svg viewBox="0 0 32 32" aria-hidden>
                  <path
                    fill="currentColor"
                    d="M10 2h20l-6 9H13l-4 5 4 5h11l6 9H10L1 16Z"
                  />
                </svg>
              </span>
              {!compact && (
                <>
                  <span>
                    CARVE<small>Employee</small>
                  </span>
                  <ChevronsUpDown />
                </>
              )}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side={side} align="start" className="w-56">
            <DropdownMenuLabel>Workspaces</DropdownMenuLabel>
            <DropdownMenuItem onSelect={() => go("Home")}>
              <LayoutGrid />
              Employee demo
              <Check className="ml-auto" />
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href={workspace}>
                <Building2 />
                Saved workspace
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={switchUser}>
              <Users />
              Switch demo user
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        {mobile && (
          <button aria-label="Close sidebar" onClick={dismiss}>
            <X />
          </button>
        )}
      </div>
      <nav aria-label="Workspace">
        <Highlight
          hover
          controlledItems
          mode="parent"
          containerClassName="relative"
          className="rounded-md bg-foreground/[0.07] pointer-events-none"
        >
          {!compact && <h4>Platform</h4>}
          {groups.map(([title, ...all], i) => {
            const links = all.filter(([label]) => available.includes(label));
            if (!links.length) return null;
            const Icon = groupIcons[i],
              current = links.some(([label]) => label === page);
            return compact ? (
              <DropdownMenu key={title}>
                <Tip label={title}>
                  <DropdownMenuTrigger asChild>
                    <button aria-label={title} data-active={current}>
                      <Icon />
                    </button>
                  </DropdownMenuTrigger>
                </Tip>
                <DropdownMenuContent side="right" align="start">
                  <DropdownMenuLabel>{title}</DropdownMenuLabel>
                  {links.map(([label, Symbol]) => (
                    <DropdownMenuItem key={label} onSelect={() => go(label)}>
                      <Symbol />
                      {label}
                      {label === page && <Check className="ml-auto" />}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Collapsible.Root key={title} defaultOpen>
                <HighlightItem value={id + title}>
                  <div>
                    <Collapsible.Trigger
                      className="section-trigger"
                      data-active={current}
                    >
                      <Icon />
                      {title}
                      <ChevronRight />
                    </Collapsible.Trigger>
                  </div>
                </HighlightItem>
                <Collapsible.Content className="sidebar-branch">
                  <div>
                    {links.map(([label, Symbol]) => item(label, Symbol))}
                  </div>
                </Collapsible.Content>
              </Collapsible.Root>
            );
          })}
          {!compact && available.includes("My Projects") && (
            <div className="shortcuts">
              <h4>Projects</h4>
              {projects.map(({ name }, i) => {
                const Icon = projectIcons[i];
                return hidden.includes(name) ? null : (
                  <HighlightItem key={name} value={name}>
                    <div className="shortcut">
                      <button
                        onClick={() => go(name)}
                        data-selected={
                          page === "My Projects" && s.project === i
                        }
                      >
                        <Icon />
                        {name}
                      </button>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button aria-label={"Options for " + name}>
                            <Ellipsis />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent side={side} align="start">
                          <DropdownMenuItem onSelect={() => go(name)}>
                            <Folder />
                            View project
                          </DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => copy(name)}>
                            <Link2 />
                            Copy project link
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onSelect={() =>
                              update({ unpinned: [...hidden, name] })
                            }
                          >
                            <PinOff />
                            Unpin shortcut
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </HighlightItem>
                );
              })}
              {hidden.length > 0 && (
                <button onClick={() => update({ unpinned: [] })}>
                  <Ellipsis />
                  Restore shortcuts
                </button>
              )}
            </div>
          )}
        </Highlight>
      </nav>
      <footer>
        {available.includes("Talk to CARVE") && (
          <button
            aria-label="Talk to CARVE"
            aria-current={page === "Talk to CARVE" ? "page" : undefined}
            onClick={() => go("Talk to CARVE")}
            title="Talk to CARVE"
          >
            <Sparkles />
            {!compact && "Talk to CARVE"}
          </button>
        )}
        {available.includes("Settings") && (
          <button
            aria-label="Settings"
            aria-current={page === "Settings" ? "page" : undefined}
            title="Settings"
            onClick={() => go("Settings")}
          >
            <Settings2 />
            {!compact && "Settings"}
          </button>
        )}
        {profile}
      </footer>
    </div>
  );
}
