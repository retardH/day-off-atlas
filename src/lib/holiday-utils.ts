import type { Holiday, HolidayType } from "./holiday-types";

/** Today's date in the browser's local timezone, `YYYY-MM-DD`. */
export function todayISO(now: Date = new Date()): string {
	const y = now.getFullYear();
	const m = String(now.getMonth() + 1).padStart(2, "0");
	const d = String(now.getDate()).padStart(2, "0");
	return `${y}-${m}-${d}`;
}

/** Whole days from `fromISO` to `toISO` (negative if in the past). DST-safe. */
export function daysUntil(fromISO: string, toISO: string): number {
	const toUTC = (iso: string) => {
		const [y, m, d] = iso.split("-").map(Number);
		return Date.UTC(y, m - 1, d);
	};
	return Math.round((toUTC(toISO) - toUTC(fromISO)) / 86_400_000);
}

/** First holiday on or after `todayISO`. Assumes `holidays` sorted by date. */
export function findNextHoliday(
	holidays: Holiday[],
	today: string,
): Holiday | undefined {
	return holidays.find((h) => h.date >= today);
}

export function filterByTypes(
	holidays: Holiday[],
	types: readonly HolidayType[],
): Holiday[] {
	if (types.length === 0) return holidays;
	const set = new Set(types);
	return holidays.filter((h) => set.has(h.type));
}

export function relativeDayLabel(days: number): string {
	if (days === 0) return "Today";
	if (days === 1) return "Tomorrow";
	if (days === -1) return "Yesterday";
	return days > 0 ? `In ${days} days` : `${-days} days ago`;
}

/** Group holidays by month index (0–11), preserving order. */
export function groupByMonth(holidays: Holiday[]): Map<number, Holiday[]> {
	const groups = new Map<number, Holiday[]>();
	for (const h of holidays) {
		const month = Number(h.date.slice(5, 7)) - 1;
		const list = groups.get(month);
		if (list) list.push(h);
		else groups.set(month, [h]);
	}
	return groups;
}

/** 🇯🇵 from "JP". Returns empty string for invalid codes. */
export function flagEmoji(code: string): string {
	if (!/^[A-Z]{2}$/.test(code)) return "";
	return String.fromCodePoint(
		...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65),
	);
}

/** Format a `YYYY-MM-DD` as a calendar date without timezone shifting. */
export function formatHolidayDate(
	iso: string,
	options: Intl.DateTimeFormatOptions = {
		weekday: "short",
		month: "short",
		day: "numeric",
	},
): string {
	const [y, m, d] = iso.split("-").map(Number);
	return new Intl.DateTimeFormat("en", { ...options, timeZone: "UTC" }).format(
		new Date(Date.UTC(y, m - 1, d)),
	);
}
