"use client";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import {
  Tabs,
  TabsList,
  TabsTrigger,
} from "@/components/animate-ui/components/animate/tabs";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/animate-ui/components/animate/tooltip";
import {
  AvatarGroup,
  AvatarGroupTooltip,
} from "@/components/animate-ui/components/animate/avatar-group";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Tip({
  label,
  children,
}: {
  label: string;
  children: React.ReactElement;
}) {
  return (
    <Tooltip side="right">
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
export function ViewTabs({
  value,
  options,
  base,
  onChange,
}: {
  value: string;
  options: string[];
  base?: string;
  onChange?: (value: string) => void;
}) {
  const router = useRouter();
  return (
    <Tabs
      data-slot="tabs"
      value={value}
      onValueChange={(v) =>
        onChange
          ? onChange(v)
          : router.push(base + "?tab=" + encodeURIComponent(v))
      }
    >
      <TabsList
        aria-label="Views"
        className="h-auto max-w-full flex-wrap md:p-0.5 justify-start [&>div]:flex-none"
        onKeyDown={(e) => {
          const keys = ["ArrowLeft", "ArrowRight", "Home", "End"];
          if (!keys.includes(e.key)) return;
          e.preventDefault();
          const list = Array.from(
            e.currentTarget.querySelectorAll<HTMLButtonElement>("[role=tab]"),
          );
          const i = list.indexOf(e.target as HTMLButtonElement);
          list[
            e.key === "Home"
              ? 0
              : e.key === "End"
                ? list.length - 1
                : (i + (e.key === "ArrowLeft" ? -1 : 1) + list.length) %
                  list.length
          ]?.focus();
        }}
      >
        {options.map((v) => (
          <TabsTrigger key={v} value={v} className="text-xs">
            {v === "Leaves" ? "Leaves & Time Off" : v}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
export function UserPresenceAvatar({
  active,
  children,
}: {
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <span className="relative shrink-0">
      {children}
      <motion.span
        key={String(active)}
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        title={active ? "Checked in" : "Off shift"}
        className={
          "absolute bottom-0 right-0 size-2.5 rounded-full ring-2 ring-sidebar " +
          (active ? "bg-emerald-500" : "bg-zinc-400")
        }
      />
    </span>
  );
}
export function TeamFaces({
  people,
}: {
  people: { name: string; id: string }[];
}) {
  return (
    <AvatarGroup className="h-8 -space-x-2">
      {people.map((x) => (
        <Avatar
          key={x.id}
          tabIndex={0}
          aria-label={x.name}
          className="border-2 border-card"
        >
          <AvatarFallback className="bg-blue-100 text-xs text-blue-950">
            {x.name
              .split(" ")
              .slice(0, 2)
              .map((n) => n[0])}
          </AvatarFallback>
          <AvatarGroupTooltip>{x.name}</AvatarGroupTooltip>
        </Avatar>
      ))}
    </AvatarGroup>
  );
}
export function ManagementBar({
  count,
  clear,
  children,
}: {
  count: number;
  clear: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-1 rounded-lg">
      <AnimatePresence>
        {count > 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="flex items-center gap-1 rounded-lg bg-muted pl-2 text-xs"
          >
            <motion.span
              aria-live="polite"
              key={count}
              initial={{ y: 4 }}
              animate={{ y: 0 }}
            >
              {count} selected
            </motion.span>
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label="Clear selection"
              onClick={clear}
            >
              <X />
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
      {children}
    </div>
  );
}
