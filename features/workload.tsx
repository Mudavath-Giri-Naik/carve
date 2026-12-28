import {
  useWork,
  Pick,
  Metrics,
  Edit,
  choices,
  newEntry,
  Go,
} from "@/components/shared/work";
import { DataTable } from "@/components/shared/records";
import { fiscal, allocation, total } from "@/domain/model";
import { available } from "@/domain/ops";
import { month } from "./personal";
export function Workload() {
  const { p, r, db, people, teams, projects, save, today, q, param, path } =
    useWork();
  const staff = people.filter(
      (x) => x.active && teams.some((t) => t.members.includes(x.id)),
    ),
    period = q("month", today.slice(0, 7));
  const items = staff.map((x) => {
    const review = db.ratings.find(
      (y) => y.owner === x.id && y.date.startsWith(period),
    );
    const m = month(db, x.id, period, today);
    return {
      Employee: x.name,
      ID: x.id,
      Title: x.job,
      Department: x.dept,
      Status: available(db, x.id, today) ? "Available" : "On leave",
      "FTE %": allocation(db, x.id, today),
      "Open tasks": db.tasks.filter(
        (y) => y.owner === x.id && y.status !== "Done",
      ).length,
      Hours: m.Hours,
      Missing: m.Missing,
      "Missed check-ins": m.MissedIn,
      Rating:
        review?.status === "Submitted" ? review.amount! : review?.status || "—",
    };
  });
  return (
    <>
      <Metrics
        items={[
          ["Members", items.length],
          ["On leave", items.filter((x) => x.Status === "On leave").length],
          ["Hours logged", +items.reduce((a, b) => a + b.Hours, 0).toFixed(1)],
          ["Missing entries", items.reduce((a, b) => a + b.Missing, 0)],
        ]}
      />
      <DataTable
        title="Monthly workload"
        tools={
          <Pick
            label="Evaluation month"
            value={period}
            options={fiscal(today).filter((x) => x <= today.slice(0, 7))}
            onChange={(month) => param({ month })}
          />
        }
        rows={items}
        action={(x) => {
          const prev = db.ratings.find(
            (y) => y.owner === x.ID && y.date.startsWith(period),
          );
          if (r !== "Team Lead" || prev?.status === "Submitted")
            return prev?.notes || "—";
          return (
            <Edit
              title="Evaluate"
              fields={{
                Score: "number",
                Grade: ["GA1", "GA2", "GA3"],
                Achievements: "text",
                Feedback: "text",
                Decision: ["Draft", "Submitted"],
              }}
              initial={{
                Grade: prev?.title || "GA1",
                Score: String(prev?.amount || ""),
                Achievements: prev?.notes?.split(" · ")[0] || "",
                Feedback: prev?.notes?.split(" · ")[1] || "",
              }}
              submit={(v) => {
                if (+v.Score < 1 || +v.Score > 5)
                  throw Error("Score must be 1–5");
                return save(
                  (d) => {
                    const a = newEntry(p, period + "-01", v.Grade, {
                      owner: String(x.ID),
                      amount: +v.Score,
                      by: p.id,
                      status: v.Decision,
                      notes: v.Achievements + " · " + v.Feedback,
                    });
                    if (prev)
                      Object.assign(
                        d.ratings.find((y) => y.id === prev.id)!,
                        a,
                        { id: prev.id },
                      );
                    else d.ratings.push(a);
                  },
                  v.Decision === "Draft" ? "Draft saved" : "Rating submitted",
                );
              }}
            />
          );
        }}
      />
    </>
  );
}
