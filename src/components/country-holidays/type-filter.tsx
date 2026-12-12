import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { HOLIDAY_TYPES, type HolidayType } from "@/lib/holiday-types";

export const TYPE_LABELS: Record<HolidayType, string> = {
	public: "Public",
	bank: "Bank",
	school: "School",
	optional: "Optional",
	observance: "Observance",
};

export function TypeFilter({
	value,
	counts,
	onChange,
}: {
	value: HolidayType[];
	counts: Partial<Record<HolidayType, number>>;
	onChange: (value: HolidayType[]) => void;
}) {
	// Only offer types that actually occur for this country/year.
	const available = HOLIDAY_TYPES.filter((t) => (counts[t] ?? 0) > 0);
	if (available.length <= 1) return null;

	return (
		<ToggleGroup
			multiple
			variant="outline"
			size="sm"
			spacing={1}
			value={value}
			onValueChange={(v) => onChange(v as HolidayType[])}
			aria-label="Filter by holiday type"
			className="flex-wrap"
		>
			{available.map((t) => (
				<ToggleGroupItem key={t} value={t}>
					{TYPE_LABELS[t]}
					<span className="text-muted-foreground tabular-nums">
						{counts[t]}
					</span>
				</ToggleGroupItem>
			))}
		</ToggleGroup>
	);
}
