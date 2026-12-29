import { createContext, useContext, type ReactNode } from "react";
import { motion } from "motion/react";
import { pct, type HomeState } from "./model";
export type Preview = (title: string, content: ReactNode) => void;
export const HomeContext = createContext<{
  s: HomeState;
  update: (patch: Partial<HomeState>) => void;
  show: Preview;
  close: () => void;
  go: (label: string) => void;
  action: (title: string) => void;
  log: (day: number, onSaved?: (day: number) => void) => void;
}>(null!);
export const useHome = () => useContext(HomeContext);
export function Ring({
  used,
  total,
  label,
}: {
  used: number;
  total: number;
  label?: string;
}) {
  const value = pct(used, total);
  return (
    <div
      className="progress-ring"
      title={used + " of " + total + " · " + value + "%"}
    >
      <svg viewBox="0 0 100 100" aria-hidden>
        <circle
          cx="50"
          cy="50"
          r="42"
          fill="none"
          stroke="var(--track)"
          strokeWidth="11"
        />
        <motion.circle
          cx="50"
          cy="50"
          r="42"
          fill="none"
          stroke={value > 100 ? "#f97316" : "var(--blue)"}
          strokeWidth="11"
          strokeLinecap="round"
          transform="rotate(-90 50 50)"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: Math.min(value, 100) / 100 }}
          transition={{ duration: 0.55 }}
        />
      </svg>
      <strong>
        {total ? value + "%" : "—"}
        {label && <small>{label}</small>}
      </strong>
    </div>
  );
}
export function Meter({ value }: { value: number }) {
  return (
    <span className="meter">
      <motion.i
        initial={{ width: 0 }}
        animate={{ width: Math.min(value, 100) + "%" }}
      />
    </span>
  );
}
export function Details({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="grid gap-2 text-sm">
      {rows.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-4 border-b pb-2">
          <dt className="text-muted-foreground">{k}</dt>
          <dd className="text-right font-semibold">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
