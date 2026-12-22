export const MIN_HOLIDAY_YEAR = 1970;
export const MAX_HOLIDAY_YEAR = 2100;

export function parseCalendarYear(value: string | null): number | undefined {
	if (!value || !/^\d{4}$/.test(value)) return;
	const year = Number(value);
	if (year >= MIN_HOLIDAY_YEAR && year <= MAX_HOLIDAY_YEAR) return year;
}

export function featuredCalendarYears(now = new Date()): number[] {
	const year = now.getUTCFullYear();
	return [year, year + 1].filter(
		(value) => value >= MIN_HOLIDAY_YEAR && value <= MAX_HOLIDAY_YEAR,
	);
}

export function calendarParams(country: string, year: number) {
	return { country: country.toLowerCase(), year: String(year) };
}

export function calendarPath(country: string, year: number) {
	const params = calendarParams(country, year);
	return `/holidays/${params.country}/${params.year}`;
}

export const holidayDataSource = {
	name: "date-holidays",
	url: "https://github.com/commenthol/date-holidays",
	attributionUrl:
		"https://github.com/commenthol/date-holidays/blob/v4.0.1/LICENSE",
	license: "CC BY-SA 4.0",
	licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
	changes: "Holiday rules evaluated and records normalized by Day Off Atlas.",
};
