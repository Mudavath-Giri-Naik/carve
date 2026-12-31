import { useEffect, useRef, useState, type ReactNode } from "react";
import { startSea } from "./ocean-water";
import "./ocean.css";

const moments = [
  { hour: 3, scene: 3 },
  { hour: 5.8, scene: 0 },
  { hour: 9, scene: 1 },
  { hour: 15, scene: 1 },
  { hour: 17, scene: 0 },
  { hour: 18.8, scene: 2 },
  { hour: 21, scene: 3 },
  { hour: 27, scene: 3 },
];
const messages = [
  "A fresh start, one task at a time.",
  "Make room for your most important work.",
  "Take a moment to see how far you’ve come.",
  "Close the day at your own pace.",
];
export function OceanHero({
  name,
  toolbar,
  children,
}: {
  name: string;
  toolbar: ReactNode;
  children: ReactNode;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [now, setNow] = useState<Date | null>(null);
  const hour = now ? now.getHours() + now.getMinutes() / 60 : 12;
  const light = useRef(12);
  useEffect(() => {
    light.current = hour;
  }, [hour]);
  useEffect(() => {
    const preview =
      process.env.NODE_ENV === "development" &&
      new URLSearchParams(location.search).get("oceanTime");
    const origin = performance.now();
    function update() {
      const date = new Date();
      if (preview === "cycle")
        date.setHours(
          0,
          (((performance.now() - origin) / 60000) * 1440) % 1440,
        );
      else if (preview && /^([01]\d|2[0-3]):[0-5]\d$/.test(preview))
        date.setHours(...(preview.split(":").map(Number) as [number, number]));
      setNow(date);
    }
    update();
    const timer = setInterval(update, preview === "cycle" ? 150 : 15000);
    const stop =
      canvas.current && startSea(canvas.current, () => light.current);
    return () => {
      clearInterval(timer);
      stop?.();
    };
  }, []);
  const h = hour < 3 ? hour + 24 : hour;
  const next = moments.findIndex((m) => m.hour > h);
  const a = moments[next - 1],
    b = moments[next];
  const blend = (h - a.hour) / (b.hour - a.hour);
  const greeting =
    hour < 5 || hour >= 22
      ? "Working late"
      : hour < 12
        ? "Good morning"
        : hour < 16
          ? "Good afternoon"
          : hour < 19.5 ? "Good evening" : "Welcome back";
  const period = hour < 5 || hour >= 21 ? 3 : hour < 11 ? 0 : hour < 17 ? 1 : 2;
  return (
    <section id="greeting" className="line ocean-hero">
      {[a, b].map((m, i) => (
        <div
          key={i}
          aria-hidden="true"
          className="ocean-photo"
          style={{
            backgroundImage: "url(/ocean/" + m.scene + ".webp)",
            opacity: i ? blend : 1,
          }}
        />
      ))}
      <canvas ref={canvas} aria-hidden="true" />
      {hour >= 5 && hour < 20 && <div className="ocean-birds" aria-hidden="true"><i/><i/></div>}
      <div className="ocean-yacht" aria-hidden="true">
        <i />
        <b />
        <span />
      </div>
      {toolbar}
      <div className="ocean-copy">
        <h1>
          {now ? greeting : "Welcome"}
          {name && ", " + name}{greeting === "Working late" ? "?" : ""}
        </h1>
        {now && (
          <time>
            {now.toLocaleDateString(undefined, {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </time>
        )}
        <p>{messages[period]}</p>
      </div>
      {children}
    </section>
  );
}
