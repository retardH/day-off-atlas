import { useEffect, useState } from "react";
import { todayISO } from "@/lib/holiday-utils";

/**
 * The browser's local date (`YYYY-MM-DD`), or null during SSR and the first
 * client render, so server and client markup always match.
 */
export function useToday(): string | null {
	const [today, setToday] = useState<string | null>(null);
	useEffect(() => {
		setToday(todayISO());
	}, []);
	return today;
}
