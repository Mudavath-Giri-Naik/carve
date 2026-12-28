import { Search, Ellipsis } from "lucide-react";
import { motion } from "motion/react";
import { Tabs } from "radix-ui";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { projects } from "./model";
export function Mark({ i, large = false }: { i: number; large?: boolean }) {
  return (
    <span
      aria-hidden
      className={large ? "project-mark big" : "project-mark"}
      data-i={i}
    >
      {projects[i].name[0]}
    </span>
  );
}
export function Find({
  label,
  value,
  set,
}: {
  label: string;
  value: string;
  set: (s: string) => void;
}) {
  return (
    <label className="work-search">
      <Search />
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  );
}
export function Menu({
  title,
  items,
}: {
  title: string;
  items: Record<string, () => void>;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="more" aria-label={"Options for " + title}>
          <Ellipsis />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {Object.entries(items).map(([k, v]) => (
          <DropdownMenuItem key={k} onSelect={v}>
            {k}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
export function WorkTabs({
  items,
  value,
  set,
}: {
  items: Record<string, number | null>;
  value: string;
  set: (s: string) => void;
}) {
  return (
    <Tabs.Root value={value} onValueChange={set}>
      <Tabs.List className="work-tabs" aria-label="Sections">
        {Object.entries(items).map(([label, count]) => (
          <Tabs.Trigger value={label} key={label}>
            {label}
            {count !== null && <small>{count}</small>}
            {value === label && <motion.i layoutId="work-selection" />}
          </Tabs.Trigger>
        ))}
      </Tabs.List>
    </Tabs.Root>
  );
}
export const projectNames = ["All projects", ...projects.map((p) => p.name)];
export function Badge({ value }: { value: string }) {
  return (
    <span className="work-badge" data-status={value}>
      {value}
    </span>
  );
}
