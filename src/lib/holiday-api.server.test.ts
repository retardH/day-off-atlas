import { describe, expect, it } from "vitest";
import { featuredCalendarYears } from "./calendar";
import {
	countriesResponse,
	holidaysResponse,
	regionsResponse,
} from "./holiday-api.server";

function requestHolidays(query: string) {
	return holidaysResponse(
		new Request(`https://example.com/api/v1/holidays?${query}`),
	);
}

describe("public holiday API", () => {
	it("discovers the supported country and region codes", async () => {
		const countries = await countriesResponse().json();
		expect(countries.countries).toContainEqual({ code: "DE", name: "Germany" });
		const regions = await regionsResponse("de").json();
		expect(regions.regions).toContainEqual({ code: "BY", name: "Bayern" });
	});

	it("returns local dates and distinguishes national data from regional data", async () => {
		const national = await requestHolidays("country=DE&year=2026").json();
		const regional = await requestHolidays(
			"country=de&year=2026&region=by",
		).json();
		const epiphany = { date: "2026-01-06", type: "public" };
		expect(national.region).toBeNull();
		expect(national.holidays).not.toContainEqual(
			expect.objectContaining(epiphany),
		);
		expect(regional.region).toEqual({ code: "BY", name: "Bayern" });
		expect(regional.holidays).toContainEqual(expect.objectContaining(epiphany));
		expect(regional.nationalPublicCalendarPath).toBe("/holidays/de/2026");
	});

	it.each([
		["country=DE", 400, "invalid_year"],
		["country=DE&year=2026.0", 400, "invalid_year"],
		["country=DE&year=2101", 400, "invalid_year"],
		["country=DE&year=2027&year=2028", 400, "duplicate_parameter"],
		["country=DE&year=2027&region=", 400, "invalid_region"],
		["country=ZZ&year=2027", 404, "unknown_country"],
		["country=DE&year=2027&region=CA", 404, "unknown_region"],
	])("returns the expected error for %s", async (query, status, code) => {
		const response = requestHolidays(query);
		expect(response.status).toBe(status);
		expect(await response.json()).toMatchObject({ error: { code } });
	});
});

it("rolls over the featured years at UTC midnight and caps the range", () => {
	expect(featuredCalendarYears(new Date("2026-12-31T23:59:59Z"))).toEqual([
		2026, 2027,
	]);
	expect(featuredCalendarYears(new Date("2027-01-01T00:00:00Z"))).toEqual([
		2027, 2028,
	]);
	expect(featuredCalendarYears(new Date("2100-01-01T00:00:00Z"))).toEqual([
		2100,
	]);
});
