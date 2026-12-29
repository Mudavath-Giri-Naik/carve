import {
  addDays,
  format,
  parseISO,
  isWeekend,
  differenceInCalendarDays,
} from "date-fns";
import {
  basic,
  projects,
  sum,
  categories,
  type HomeState,
  type Log,
} from "./model";
import type { Entry } from "@/domain/model";
export const monday = parseISO("2026-12-14");
export const dayDate = (i: number) => addDays(monday, i);
export const keyOf = (date: Date) => format(date, "yyyy-MM-dd");
export const offset = (date: Date) => differenceInCalendarDays(date, monday);
export const samples: Entry[] = [
  ["22", "Annual", "Winter break", "Approved"],
  ["24", "Annual", "Family event", "Pending"],
  ["16", "WFH", "Home appointment", "Approved"],
  ["09", "WFH", "Remote work", "Approved"],
  ["04", "Casual", "Personal", "Cancelled"],
].map(([day, category, title, status]) => ({
  id: "sample-" + day,
  date: "2026-12-" + day,
  end: "2026-12-" + day,
  category,
  title,
  status,
  amount: 1,
  owner: "demo",
}));
export function requests(saved: Entry[], s: HomeState) {
  return [
    ...saved,
    ...samples
      .filter(
        (x) =>
          !saved.some((y) => y.date <= x.date && (y.end || y.date) >= x.date),
      )
      .map((x) =>
        s.cancelledSamples?.includes(x.id) ? { ...x, status: "Cancelled" } : x,
      ),
  ].sort((a, b) => b.date.localeCompare(a.date));
}
export function entries(s: HomeState, day: number) {
  return [
    ...(s.hiddenDays?.includes(day) ? [] : basic(day)),
    ...s.logs.filter((l) => l.day === day),
  ];
}
export const logged = (s: HomeState, day: number) =>
  sum(entries(s, day).map((l) => l.hours));
export const description = (l: Log) =>
  (l.title || categories[l.category]) + " · " + projects[l.project].name;
export function tag(date: Date, items: Entry[]) {
  const key = keyOf(date),
    request = items.find(
      (x) =>
        x.date <= key &&
        (x.end || x.date) >= key &&
        ["Pending", "Approved"].includes(x.status),
    );
  return key.endsWith("-12-25")
    ? "Christmas"
    : request?.status === "Pending"
      ? "Pending"
      : request?.category === "WFH"
        ? "WFH"
        : request
          ? "Leave"
          : isWeekend(date)
            ? "Weekend"
            : "";
}
