/**
 * Server-only wrapper around `date-holidays`.
 * The library ships a large data bundle, so never import this from client code;
 * use a server function or a server route to access it.
 */
import Holidays from "date-holidays";
import type { Country, Holiday, HolidayType, Region } from "./holiday-types";

type RawHoliday = ReturnType<Holidays["getHolidays"]>[number];

let countryCache: Country[] | null = null;
let countryCodes: Set<string> | null = null;

export function listCountries(): Country[] {
	if (!countryCache) {
		const raw = new Holidays().getCountries("en");
		countryCache = Object.entries(raw)
			.map(([code, name]) => ({ code, name }))
			.sort((a, b) => a.name.localeCompare(b.name, "en"));
		countryCodes = new Set(countryCache.map((c) => c.code));
	}
	return countryCache;
}

export function isSupportedCountry(code: string): boolean {
	listCountries();
	return countryCodes?.has(code) ?? false;
}

export function listRegions(country: string): Region[] {
	if (!isSupportedCountry(country)) return [];
	const raw = new Holidays().getStates(country, "en") ?? {};
	return Object.entries(raw)
		.map(([code, name]) => ({ code, name }))
		.sort((a, b) => a.name.localeCompare(b.name, "en"));
}

const key = (h: RawHoliday) => `${h.date}|${h.rule}|${h.type}`;

function normalize(en: RawHoliday, local?: RawHoliday): Holiday {
	const holiday: Holiday = {
		date: en.date.slice(0, 10),
		name: en.name,
		type: en.type as HolidayType,
	};
	if (local && local.name !== en.name) holiday.localName = local.name;
	if (en.substitute) holiday.substitute = true;
	// `note` is present at runtime for some rules but missing from the typings.
	const note = (en as RawHoliday & { note?: string }).note;
	if (note) holiday.note = note;
	return holiday;
}

const holidayCache = new Map<string, Holiday[]>();
const MAX_CACHED_CALENDARS = 512;

export function getCountryHolidays({
	country,
	year,
	region,
}: {
	country: string;
	year: number;
	region?: string;
}): Holiday[] {
	if (!isSupportedCountry(country)) return [];
	const cacheKey = `${country}:${region ?? ""}:${year}`;
	const cached = holidayCache.get(cacheKey);
	if (cached) {
		holidayCache.delete(cacheKey);
		holidayCache.set(cacheKey, cached);
		return cached;
	}

	// Separate instances: a lang argument on getHolidays can leak into later calls.
	const english = new Holidays(country, region ?? "").getHolidays(year, "en");
	// No lang argument → the country's own primary language.
	const local = new Holidays(country, region ?? "").getHolidays(year);
	const localByKey = new Map(local.map((h) => [key(h), h]));

	const result = english
		.map((h) => normalize(h, localByKey.get(key(h))))
		.sort((a, b) => a.date.localeCompare(b.date));

	holidayCache.set(cacheKey, result);
	if (holidayCache.size > MAX_CACHED_CALENDARS) {
		const oldest = holidayCache.keys().next();
		if (!oldest.done) holidayCache.delete(oldest.value);
	}
	return result;
}

/** Public holidays on a given local date (`YYYY-MM-DD`). National level only. */
export function getPublicHolidaysOn({
	country,
	date,
}: {
	country: string;
	date: string;
}): Holiday[] {
	const year = Number(date.slice(0, 4));
	return getCountryHolidays({ country, year }).filter(
		(h) => h.date === date && h.type === "public",
	);
}
