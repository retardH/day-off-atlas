import { useQuery } from "@tanstack/react-query";
import { PartyPopperIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { useToday } from "@/hooks/use-today";
import { publicHolidaysOnQuery } from "@/lib/holiday-queries";
import { flagEmoji, formatHolidayDate } from "@/lib/holiday-utils";

const storageKey = (date: string, country: string) =>
	`holiday-popup:${date}:${country}`;

function hasSeen(key: string): boolean {
	try {
		return localStorage.getItem(key) !== null;
	} catch {
		return false;
	}
}

function markSeen(key: string) {
	try {
		localStorage.setItem(key, "1");
	} catch {
		// Storage unavailable (private mode etc.) — popup may show again; acceptable.
	}
}

interface Props {
	userCountry: string | null;
	countryName?: string;
	/** Skip the popup for this page load (e.g. arrived via a shared country link). */
	suppressed: boolean;
	onSeeAll: (code: string) => void;
}

/**
 * Once per day, if today is a public holiday in the visitor's country,
 * greet them with a dialog. Runs only in the browser after hydration.
 */
export function TodayHolidayDialog({
	userCountry,
	countryName,
	suppressed,
	onSeeAll,
}: Props) {
	const today = useToday();
	const [open, setOpen] = useState(false);
	const [done, setDone] = useState(false);

	const key = today && userCountry ? storageKey(today, userCountry) : null;
	const enabled = !!key && !suppressed && !done && !hasSeen(key);

	const { data: holidays } = useQuery({
		...publicHolidaysOnQuery(userCountry ?? "", today ?? ""),
		enabled,
	});

	useEffect(() => {
		if (enabled && key && holidays && holidays.length > 0) {
			markSeen(key);
			setDone(true);
			setOpen(true);
		}
	}, [enabled, key, holidays]);

	if (!userCountry || !today || !holidays?.length) return null;

	const [first, ...others] = holidays;
	const place = countryName ?? userCountry;

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogContent className="sm:max-w-md">
				<DialogHeader className="items-center text-center">
					<PartyPopperIcon className="mb-1 size-8 text-primary" />
					<DialogTitle className="text-xl leading-tight text-balance">Today is {first.name}</DialogTitle>
					<DialogDescription>
						<span aria-hidden="true">{flagEmoji(userCountry)} </span>A public
						holiday in {place} ·{" "}
						{formatHolidayDate(today, {
							weekday: "long",
							month: "long",
							day: "numeric",
						})}
					</DialogDescription>
				</DialogHeader>

				{first.localName && (
					<p className="text-center text-sm text-muted-foreground">
						{first.localName}
					</p>
				)}

				{others.length > 0 && (
					<p className="text-center text-xs text-muted-foreground">
						Also today: {others.map((h) => h.name).join(", ")}
					</p>
				)}

				<DialogFooter>
					<Button variant="outline" onClick={() => setOpen(false)}>
						Dismiss
					</Button>
					<Button
						onClick={() => {
							setOpen(false);
							onSeeAll(userCountry);
						}}
					>
						See all holidays
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
