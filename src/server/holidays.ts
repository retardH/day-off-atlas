import * as Sentry from "@sentry/tanstackstart-react";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { MAX_HOLIDAY_YEAR, MIN_HOLIDAY_YEAR } from "@/lib/calendar";
import {
	getCountryHolidays,
	getPublicHolidaysOn,
	listCountries,
	listRegions,
} from "@/lib/holidays.server";

const countryCode = z
	.string()
	.regex(/^[A-Z]{2}$/, "Expected an ISO 3166-1 alpha-2 code");

export const fetchCountries = createServerFn({ method: "GET" }).handler(() =>
	Sentry.startSpan({ name: "holidays.listCountries" }, () => listCountries()),
);

const countryHolidaysInput = z.object({
	country: countryCode,
	year: z.number().int().min(MIN_HOLIDAY_YEAR).max(MAX_HOLIDAY_YEAR),
	region: z.string().min(1).max(10).optional(),
});

export const fetchCountryHolidays = createServerFn({ method: "GET" })
	.validator((data: z.input<typeof countryHolidaysInput>) =>
		countryHolidaysInput.parse(data),
	)
	.handler(({ data }) =>
		Sentry.startSpan(
			{
				name: "holidays.getCountryHolidays",
				attributes: { country: data.country, year: data.year },
			},
			() => getCountryHolidays(data),
		),
	);

const regionsInput = z.object({ country: countryCode });

export const fetchRegions = createServerFn({ method: "GET" })
	.validator((data: z.input<typeof regionsInput>) => regionsInput.parse(data))
	.handler(({ data }) =>
		Sentry.startSpan(
			{ name: "holidays.listRegions", attributes: { country: data.country } },
			() => listRegions(data.country),
		),
	);

const holidaysOnInput = z.object({
	country: countryCode,
	date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const fetchPublicHolidaysOn = createServerFn({ method: "GET" })
	.validator((data: z.input<typeof holidaysOnInput>) =>
		holidaysOnInput.parse(data),
	)
	.handler(({ data }) =>
		Sentry.startSpan(
			{
				name: "holidays.getPublicHolidaysOn",
				attributes: { country: data.country },
			},
			() => getPublicHolidaysOn(data),
		),
	);
