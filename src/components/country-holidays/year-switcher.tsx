import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MAX_HOLIDAY_YEAR, MIN_HOLIDAY_YEAR } from "@/lib/calendar";

export function YearSwitcher({
	year,
	onChange,
}: {
	year: number;
	onChange: (year: number) => void;
}) {
	return (
		<div className="flex items-center gap-1">
			<Button
				variant="outline"
				size="icon-sm"
				onClick={() => onChange(year - 1)}
				disabled={year <= MIN_HOLIDAY_YEAR}
				aria-label="Previous year"
			>
				<ChevronLeftIcon />
			</Button>
			<span className="w-12 text-center text-sm font-medium tabular-nums">
				{year}
			</span>
			<Button
				variant="outline"
				size="icon-sm"
				onClick={() => onChange(year + 1)}
				disabled={year >= MAX_HOLIDAY_YEAR}
				aria-label="Next year"
			>
				<ChevronRightIcon />
			</Button>
		</div>
	);
}
