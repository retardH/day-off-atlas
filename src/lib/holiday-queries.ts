import { queryOptions } from "@tanstack/react-query";
import {
	fetchCountries,
	fetchCountryHolidays,
	fetchPublicHolidaysOn,
	fetchRegions,
} from "@/server/holidays";

// Holiday data is static for a given input, so never refetch.
const STATIC = { staleTime: Number.POSITIVE_INFINITY, gcTime: 30 * 60_000 };

export const countriesQuery = () =>
	queryOptions({
		queryKey: ["countries"],
		queryFn: () => fetchCountries(),
		...STATIC,
	});

export const countryHolidaysQuery = (
	country: string,
	year: number,
	region?: string,
) =>
	queryOptions({
		queryKey: ["holidays", country, year, region ?? null],
		queryFn: () => fetchCountryHolidays({ data: { country, year, region } }),
		...STATIC,
	});

export const regionsQuery = (country: string) =>
	queryOptions({
		queryKey: ["regions", country],
		queryFn: () => fetchRegions({ data: { country } }),
		...STATIC,
	});

export const publicHolidaysOnQuery = (country: string, date: string) =>
	queryOptions({
		queryKey: ["holidays-on", country, date],
		queryFn: () => fetchPublicHolidaysOn({ data: { country, date } }),
		...STATIC,
	});
