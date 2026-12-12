import { cn } from "@/lib/utils";

/**
 * Teardrop map pin drawn with its tip at (0, 0) so it can be placed directly
 * on a point. The head is a circle centred at (0, -11) with radius 6.
 */
export const PIN_PATH =
	"M0 0C-1.2-3.5-6-6.8-6-11a6 6 0 1 1 12 0c0 4.2-4.8 7.5-6 11Z";
export const PIN_HOLE = { cx: 0, cy: -11, r: 2.6 } as const;
/**
 * High-contrast body (foreground colour) so the pin stays visible on grey
 * countries and on the green hover/selected fill alike.
 */
export const PIN_BODY_CLASS =
	"fill-foreground stroke-background [stroke-width:1] [stroke-linejoin:round]";
export const PIN_HOLE_CLASS = "fill-primary";

/** Standalone pin icon (e.g. for the map legend), matching the map marker. */
export function LocationPinIcon({ className }: { className?: string }) {
	return (
		<svg
			viewBox="-7 -18 14 19"
			aria-hidden="true"
			className={cn("h-4 w-3", className)}
		>
			<path d={PIN_PATH} className={PIN_BODY_CLASS} />
			<circle {...PIN_HOLE} className={PIN_HOLE_CLASS} />
		</svg>
	);
}
