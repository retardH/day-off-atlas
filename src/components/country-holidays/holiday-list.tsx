import { Badge } from "@/components/ui/badge";
import type { Holiday } from "@/lib/holiday-types";
import { formatHolidayDate, groupByMonth } from "@/lib/holiday-utils";
import { cn } from "@/lib/utils";
import { TYPE_LABELS } from "./type-filter";

const MONTHS = Array.from({ length: 12 }, (_, m) =>
  new Intl.DateTimeFormat("en", { month: "long", timeZone: "UTC" }).format(
    new Date(Date.UTC(2000, m, 1)),
  ),
);

export function HolidayList({
  holidays,
  today,
}: {
  holidays: Holiday[];
  today: string | null;
}) {
  const groups = groupByMonth(holidays);

  return (
    <div className="flex flex-col gap-4">
      {[...groups].map(([month, items]) => (
        <section key={month} aria-labelledby={`month-${month}`}>
          <h3
            id={`month-${month}`}
            className="sticky top-0 z-10 bg-popover py-1 text-[0.7rem] font-medium tracking-wide text-muted-foreground uppercase"
          >
            {MONTHS[month]}
          </h3>
          <ul className="divide-y">
            {items.map((h) => {
              const isPast = today !== null && h.date < today;
              const isToday = h.date === today;
              return (
                <li
                  key={`${h.date}-${h.name}-${h.type}`}
                  className={cn(
                    "flex items-start gap-3 py-2",
                    isPast && "opacity-60",
                    isToday && "bg-primary/15",
                  )}
                >
                  <time
                    dateTime={h.date}
                    className="w-20 shrink-0 pt-px text-xs text-muted-foreground tabular-nums"
                  >
                    {formatHolidayDate(h.date)}
                  </time>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm leading-snug">
                      {h.name}
                      {isToday && (
                        <span className="ml-2 text-xs font-medium">Today</span>
                      )}
                    </p>
                    {h.localName && (
                      <p className="text-xs text-muted-foreground">
                        {h.localName}
                      </p>
                    )}
                    {h.note && (
                      <p className="text-xs text-muted-foreground">{h.note}</p>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <Badge
                      variant={h.type === "public" ? "default" : "outline"}
                    >
                      {TYPE_LABELS[h.type]}
                    </Badge>
                    {h.substitute && (
                      <Badge variant="secondary">Substitute</Badge>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
