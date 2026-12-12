import { useQuery } from "@tanstack/react-query";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { regionsQuery } from "@/lib/holiday-queries";

const NATIONAL = "__national";

export function RegionSelect({
	country,
	region,
	onChange,
}: {
	country: string;
	region?: string;
	onChange: (region: string | undefined) => void;
}) {
	const { data: regions } = useQuery(regionsQuery(country));
	if (!regions || regions.length === 0) return null;

	const items = [
		{ value: NATIONAL, label: "National only" },
		...regions.map((r) => ({ value: r.code, label: r.name })),
	];

	return (
		<Select
			items={items}
			value={region ?? NATIONAL}
			onValueChange={(v) =>
				onChange(v && v !== NATIONAL ? String(v) : undefined)
			}
		>
			<SelectTrigger className="w-full sm:w-48" aria-label="Region">
				<SelectValue />
			</SelectTrigger>
			<SelectContent>
				{items.map((item) => (
					<SelectItem key={item.value} value={item.value}>
						{item.label}
					</SelectItem>
				))}
			</SelectContent>
		</Select>
	);
}
