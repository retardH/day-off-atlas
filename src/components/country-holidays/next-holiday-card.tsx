import { CalendarClockIcon } from "lucide-react";
import type { Holiday } from "@/lib/holiday-types";
import {
	daysUntil,
	formatHolidayDate,
	relativeDayLabel,
} from "@/lib/holiday-utils";

export function NextHolidayCard({
	holiday,
	today,
}: {
	holiday: Holiday;
	today: string;
}) {
	const days = daysUntil(today, holiday.date);
	return (
		<div className="flex items-center gap-3 border bg-muted/50 p-3">
			<CalendarClockIcon className="size-5 shrink-0 text-muted-foreground" />
			<div className="min-w-0 flex-1">
				<p className="text-[0.7rem] tracking-wide text-muted-foreground uppercase">
					Next holiday
				</p>
				<p className="truncate text-sm font-medium">{holiday.name}</p>
				<p className="text-xs text-muted-foreground">
					{formatHolidayDate(holiday.date, {
						weekday: "long",
						month: "long",
						day: "numeric",
						year: "numeric",
					})}
				</p>
			</div>
			<span className="shrink-0 bg-primary px-2 py-1 text-xs font-medium text-primary-foreground">
				{relativeDayLabel(days)}
			</span>
		</div>
	);
}
