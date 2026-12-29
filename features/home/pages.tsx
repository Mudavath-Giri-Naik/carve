import { AttendanceReport } from "./attendance-report";
import { MyInfo } from "./my-info";
import { Insights } from "./reports";
import { ArrowLeft } from "lucide-react";
import { useWork } from "@/components/shared/work";
import { Preferences, Assistant } from "../account";
import { TimePages } from "./time-pages";
import { WorkPages } from "./work-pages";
import "./pages.css";

export const pageSlug = (label: string) =>
  label.toLowerCase().replace(/ & /g, "-").replaceAll(" ", "-");
type Go = (label: string) => void;
export function EmployeePage({ page, go }: { page: string; go: Go }) {
  const { p } = useWork();
  if (page === "Attendance") return <AttendanceReport />;
  if (page === "My Info") return <MyInfo />;
  if (["My Projects", "My Tasks", "Action Items"].includes(page))
    return <WorkPages page={page} go={go} />;
  if (["Timesheets", "Leaves & WFH"].includes(page))
    return <TimePages page={page} />;
  if (
    [
      "Recognition",
      "Resource Ratings",
      "Work & Capacity",
      "MRR & Allocation",
    ].includes(page)
  )
    return <Insights key={page} page={page} />;
  const saved = ["Settings", "Leaves & WFH", "Talk to CARVE"].includes(page);
  return (
    <div className="employee-detail">
      <div className="detail-heading">
        <div>
          <h1>{page}</h1>
          <p>
            {saved
              ? p.name + " · Saved workspace"
              : "Employee demo · December 2026"}
          </p>
        </div>
        <button className="link" onClick={() => go("Home")}>
          <ArrowLeft />
          Home
        </button>
      </div>
      {page === "Settings" ? (
        <Preferences />
      ) : page === "Talk to CARVE" ? (
        <Assistant />
      ) : page === "Unavailable" ? (
        <p>This page is unavailable for your role.</p>
      ) : null}
    </div>
  );
}
