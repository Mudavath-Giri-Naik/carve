import { useEffect, useState } from "react";
import { format, parse, addMinutes, isSameDay, isWeekend } from "date-fns";
import { useWork } from "@/components/shared/work";
import { requests, keyOf, tag } from "./time-data";
import { useToday } from "./use-today";
import { useHome } from "./shared";
export const duration = (m: number) =>
  Math.floor(m / 60) + "h" + (m % 60 ? " " + (m % 60) + "m" : "");
export function useAttendance() {
  const { s } = useHome(),
    { db, own } = useWork(),
    localToday = useToday();
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    if (!s.start || s.end) return;
    const id = setInterval(() => tick(Date.now()), 10000);
    return () => clearInterval(id);
  }, [s.start, s.end]);
  const items = requests(
    db.requests.filter((x) => own(x) && x.category !== "Correction"),
    s,
  );
  function record(d: Date) {
    const key = keyOf(d),
      today = isSameDay(d, localToday),
      future = d > localToday;
    const kind = tag(d, items),
      index = (d.getDay() + 6) % 7;
    const holiday =
      kind === "Christmas" || db.holidays.some((x) => x.date === key);
    const leave = items.find(
      (x) =>
        x.status === "Approved" &&
        x.category !== "WFH" &&
        x.date <= key &&
        (x.end || x.date) >= key,
    );
    const punch = today ? s : s.punches?.[key];
    const off =
      punch?.day && punch.day !== "Working"
        ? punch.day
        : punch?.start
          ? ""
          : holiday
            ? "Holiday"
            : leave && leave.amount !== 0.5
              ? "Leave"
              : "";
    const expected =
      off || isWeekend(d) ? 0 : leave?.amount === 0.5 ? 240 : 480;
    const present = !future && !off && (!punch || !!punch.start);
    const unfinished = !!punch?.start && !punch.end;
    const missing =
      !future && ((expected > 0 && !present) || (!today && unfinished));
    const minutes = !present
      ? 0
      : punch
        ? unfinished && !today
          ? 0
          : Math.max(0, Math.floor(((punch.end ?? now) - punch.start!) / 60000))
        : expected === 240
          ? 240
          : ([480, 540, 480, 420, 480][index] ?? 480);
    const start =
      punch?.checkIn ??
      ["9:15 AM", "9:00 AM", "9:00 AM", "9:30 AM", "9:15 AM"][index] ??
      "9:00 AM";
    const status = future
      ? "Upcoming"
      : off ||
        (!present
          ? "Not checked in"
          : unfinished
            ? today
              ? "Working"
              : "Missing check-out"
            : minutes < expected
              ? "Short day"
              : "Complete");
    return {
      date: d,
      key,
      day: format(d, "EEE d MMM"),
      expected,
      minutes,
      present,
      missing,
      status,
      location: present ? (kind === "WFH" ? "WFH" : "Office") : "—",
      in: present ? start : "—",
      out:
        present && !unfinished
          ? format(addMinutes(parse(start, "h:mm a", d), minutes), "h:mm a")
          : "—",
      include: !isWeekend(d) || (!!punch && present),
    };
  }
  return { localToday, record };
}
