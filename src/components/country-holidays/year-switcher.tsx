import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

const MIN_YEAR = 1970;
const MAX_YEAR = 2100;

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
				disabled={year <= MIN_YEAR}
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
				disabled={year >= MAX_YEAR}
				aria-label="Next year"
			>
				<ChevronRightIcon />
			</Button>
		</div>
	);
}
