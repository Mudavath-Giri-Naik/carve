import { useState, useEffect } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock3,
  LogIn,
  LogOut,
  LoaderCircle,
  ArrowUpRight,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { useWork, Badge, Button, newEntry } from "@/components/shared/work";
import { elapsed } from "@/domain/model";
import styles from "./coast.module.css";
import { Coast } from "./coast";

const time = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: "Asia/Kolkata",
});
const pad = (n: number) => String(n).padStart(2, "0");
function Duration({
  start,
  end,
  minutes,
}: {
  start?: number;
  end?: number;
  minutes: number;
}) {
  const [now, tick] = useState(() => Date.now());
  useEffect(() => {
    if (!start || end) return;
    const timer = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [start, end]);
  const s = start
    ? Math.max(0, Math.floor(((end ?? now) - start) / 1000))
    : minutes * 60;
  return (
    <div
      role="timer"
      aria-label="Working time"
      className="flex items-baseline gap-0.5 text-[2.15rem] font-semibold leading-none tracking-[-.045em] sm:text-[2.65rem]"
    >
      {pad(Math.floor(s / 3600))}
      <span className="text-blue-500/70">:</span>
      {pad(Math.floor(s / 60) % 60)}
      <span className="text-blue-500/70">:</span>
      {pad(s % 60)}
    </div>
  );
}
export function Shift() {
  const { db, p, today, own, save } = useWork();
  const [pending, setPending] = useState(false);
  const record =
    db.attendance.find((x) => own(x) && x.status === "Open") ??
    db.attendance.find((x) => own(x) && x.date === today);
  const running = record?.status === "Open",
    finished = !!record && !running,
    late = running && record.date !== today;
  const start = record?.planned,
    end =
      record?.endedAt ??
      (finished && start ? start + (record.amount ?? 0) * 60000 : undefined);
  const status = late
    ? "Missed checkout"
    : running
      ? "Checked in"
      : finished
        ? "Checked out"
        : "Not checked in";
  async function change() {
    if (pending || finished) return;
    setPending(true);
    try {
      await save(
        (d) => {
          const now = Date.now();
          if (running) {
            const shift = d.attendance.find(
              (x) => x.id === record.id && own(x) && x.status === "Open",
            );
            if (!shift?.planned) throw Error("Check-in time missing");
            shift.amount = elapsed(shift.planned, now);
            shift.endedAt = now;
            shift.end = today;
            shift.status = "Closed";
          } else {
            if (
              d.attendance.some(
                (x) => own(x) && (x.status === "Open" || x.date === today),
              )
            )
              throw Error("Attendance already recorded");
            d.attendance.unshift(
              newEntry(p, today, "Office", { planned: now }),
            );
          }
        },
        running ? "Checked out" : "Checked in",
      );
    } finally {
      setPending(false);
    }
  }
  const Icon = pending
    ? LoaderCircle
    : finished
      ? CheckCircle2
      : running
        ? LogOut
        : LogIn;
  return (
    <Card
      data-shift=""
      className={
        styles.scene +
        " relative isolate overflow-hidden rounded-2xl border-blue-200/60 p-4 text-[#112a4a] shadow-none sm:p-6 dark:border-blue-300/15 dark:text-blue-50"
      }
    >
      <Coast active={running} />
      <div className="relative flex flex-col items-start gap-5">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="hidden items-center gap-2 font-semibold min-[761px]:flex">
            <Clock3 className="size-4" />
            Attendance
          </h2>
          <Badge
            variant="outline"
            key={status}
            role="status"
            className={
              styles.arrival +
              " gap-2 rounded-full border-blue-200/60 bg-white/80 px-3 py-1 text-xs text-slate-700 dark:border-white/10 dark:bg-slate-950/60 dark:text-slate-100"
            }
          >
            <span
              className={
                "size-2 rounded-full " +
                (late
                  ? "bg-amber-500"
                  : running
                    ? "bg-emerald-500 ring-4 ring-emerald-400/20 motion-safe:animate-pulse"
                    : finished
                      ? "bg-blue-500"
                      : "bg-slate-400")
              }
            />
            {status}
          </Badge>
        </div>
        <div className="flex w-full flex-col gap-6 min-[761px]:w-auto min-[761px]:flex-row min-[761px]:items-center">
          <div>
            <Duration start={start} end={end} minutes={record?.amount ?? 0} />
            <p className="mt-1.5 text-xs text-slate-600 dark:text-blue-200">
              Working time{late ? " · " + record.date : ""}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4 min-[761px]:border-l min-[761px]:border-blue-300/50 min-[761px]:pl-6 min-[761px]:gap-6">
            {[
              [start, "Checked in"],
              [end, "Checked out"],
            ].map(([value, label], i) => (
              <div key={i}>
                <p className="text-xs text-slate-600 dark:text-blue-200">
                  {i ? "Clock out" : "Clock in"} · IST
                </p>
                <p className="mt-1 font-semibold" aria-label={String(label)}>
                  {typeof value === "number" ? time.format(value) : "—"}
                </p>
              </div>
            ))}
          </div>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 min-[761px]:w-auto">
          <Button
            className="h-11 flex-1 rounded-xl bg-blue-600 px-5 text-white shadow-md shadow-blue-700/15 transition-all hover:bg-blue-700 disabled:opacity-80 motion-safe:active:scale-95 min-[761px]:min-w-36 dark:bg-blue-500 dark:hover:bg-blue-600"
            disabled={pending || finished}
            aria-busy={pending}
            onClick={change}
          >
            <Icon
              key={status}
              className={pending ? "motion-safe:animate-spin" : styles.arrival}
            />
            {pending
              ? "Saving…"
              : running
                ? "Check out"
                : finished
                  ? "Day complete"
                  : "Check in"}
          </Button>
          <Button
            asChild
            variant="ghost"
            className="h-11 rounded-xl px-2 text-xs hover:bg-white/60 sm:px-4 sm:text-sm dark:hover:bg-blue-950"
          >
            <Link href="/reports">
              Attendance report
              <ArrowUpRight />
            </Link>
          </Button>
        </div>
      </div>
    </Card>
  );
}
