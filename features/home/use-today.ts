import { useEffect, useState } from "react";
import { addDays, startOfDay } from "date-fns";

export function useToday() {
  const [today, setToday] = useState(() => startOfDay(new Date()));
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function refresh() {
      const now = new Date(),
        day = startOfDay(now);
      setToday((old) => (old.getTime() === day.getTime() ? old : day));
      clearTimeout(timer);
      timer = setTimeout(
        refresh,
        addDays(day, 1).getTime() - now.getTime() + 100,
      );
    }
    refresh();
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  return today;
}
