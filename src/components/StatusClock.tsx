import { useEffect, useState } from "react";
import { StatusDot } from "@/components/micro/status-dot";
import { site } from "../content";

const format = new Intl.DateTimeFormat("en-GB", {
  timeZone: site.timeZone,
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

/** Local time where Afif is, on Fader UI's StatusDot. The label swaps when the minute turns. */
export function StatusClock() {
  const [time, setTime] = useState(() => format.format(new Date()));

  useEffect(() => {
    const id = window.setInterval(() => setTime(format.format(new Date())), 15_000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
      <span className="label hidden sm:inline">{site.location}</span>
      <StatusDot
        status="online"
        size="sm"
        label={`${time} IST`}
        // The time changes every minute. Screen readers should not announce each change.
        aria-live="off"
        aria-label={`Local time in ${site.location}: ${time} IST`}
        className="h-8 border-line bg-transparent px-3 font-mono text-[11px] font-normal tracking-[0.08em] text-muted uppercase shadow-none"
      />
    </span>
  );
}
