import { useEffect, useRef, useState } from "react";
import { CalendarClock } from "lucide-react";
import {
  formatRealtimeDateParts,
  getInputDateFromDate,
} from "@/lib/surat-utils";

interface RealtimeClockProps {
  compact?: boolean;
  onDateChange?: (isoDate: string) => void;
}

export function RealtimeClock({ compact = false, onDateChange }: RealtimeClockProps) {
  const [now, setNow] = useState<Date>(() => new Date());
  const lastDateRef = useRef<string>(getInputDateFromDate(new Date()));
  const onDateChangeRef = useRef(onDateChange);

  useEffect(() => {
    onDateChangeRef.current = onDateChange;
  }, [onDateChange]);

  useEffect(() => {
    const sync = () => {
      const current = new Date();
      setNow(current);
      const dateKey = getInputDateFromDate(current);
      if (dateKey !== lastDateRef.current) {
        lastDateRef.current = dateKey;
        onDateChangeRef.current?.(dateKey);
      }
    };

    const timer = window.setInterval(sync, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const display = formatRealtimeDateParts(now);

  return (
    <div
      className="inline-flex items-center gap-2 rounded-2xl bg-baby-blue/15 border border-baby-blue/30 px-3 py-1.5 text-xs font-semibold text-foreground"
      aria-label="Tanggal dan waktu saat ini"
    >
      <CalendarClock size={14} className="text-pink-pastel shrink-0" />
      <span>{compact ? display.shortDate : display.fullDate}</span>
      <span className="text-muted-foreground/50">|</span>
      <span className="font-mono font-bold tabular-nums text-foreground">
        {compact ? display.timeShort : display.timeWithSeconds}
      </span>
    </div>
  );
}
