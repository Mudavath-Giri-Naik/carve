import { personalAttendance } from "@/domain/ops";
import {
  useWork,
  Pick,
  Panel,
  Metrics,
  Go,
  row,
} from "@/components/shared/work";
import { days, shift, work, total } from "@/domain/model";
import { month } from "../personal";
import { DataTable } from "@/components/shared/records";
import { Input } from "@/components/ui/input";
import { useState } from "react";
export function Attendance() {
  const { db, p, today, own } = useWork(),
    [period, set] = useState(today.slice(0, 7)),
    m = month(db, p.id, period, today);
  const end = shift(period + "-01", 31).slice(0, 7) + "-01";
  const attendance = personalAttendance(db, p.id);
  const rows = days(period + "-01", shift(end, -1)).map((Date) => {
    const att = attendance.filter((x) => own(x) && x.date === Date),
      req = db.requests.find(
        (x) =>
          own(x) &&
          x.status === "Approved" &&
          x.date <= Date &&
          x.end &&
          x.end >= Date,
      );
    return {
      Date,
      Status:
        att.at(-1)?.status ||
        req?.category ||
        db.holidays.find((x) => x.date === Date)?.title ||
        (!work(db, Date) ? "Weekend" : Date < today ? "Missing" : "Upcoming"),
      Minutes: total(att),
      "Logged hours": +(
        total(db.logs.filter((x) => own(x) && x.date === Date)) / 60
      ).toFixed(2),
    };
  });
  return (
    <>
      <Metrics
        items={[
          ["Hours logged", m.Hours],
          ["Missing check-ins", m.MissedIn],
          ["Open shifts", m.MissedOut],
          ["Leave days", m.Leave],
        ]}
      />
      <DataTable
        title="Attendance history"
        rows={rows}
        tools={
          <Input
            className="w-fit"
            aria-label="Attendance month"
            type="month"
            value={period}
            onChange={(e) => {
              if (e.target.value) set(e.target.value);
            }}
          />
        }
        action={(x) => <Go href={"/my-zone?date=" + x.Date}>Timesheet</Go>}
      />
    </>
  );
}
