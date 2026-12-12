export const HOLIDAY_TYPES = [
	"public",
	"bank",
	"school",
	"optional",
	"observance",
] as const;

export type HolidayType = (typeof HOLIDAY_TYPES)[number];

export interface Holiday {
	/** Local calendar date in the country, `YYYY-MM-DD`. */
	date: string;
	/** English name. */
	name: string;
	/** Name in the country's primary language, only when it differs from `name`. */
	localName?: string;
	type: HolidayType;
	substitute?: boolean;
	note?: string;
}

export interface Country {
	code: string;
	name: string;
}

export interface Region {
	code: string;
	name: string;
}
