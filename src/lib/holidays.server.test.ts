import { describe, expect, it } from "vitest";
import {
	getCountryHolidays,
	getPublicHolidaysOn,
	isSupportedCountry,
	listCountries,
	listRegions,
} from "./holidays.server";

describe("holidays.server", () => {
	it("lists ~200 countries sorted by name", () => {
		const countries = listCountries();
		expect(countries.length).toBeGreaterThan(150);
		const names = countries.map((c) => c.name);
		expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "en")));
	});

	it("knows supported and unsupported codes", () => {
		expect(isSupportedCountry("JP")).toBe(true);
		expect(isSupportedCountry("ZZ")).toBe(false);
		expect(getCountryHolidays({ country: "ZZ", year: 2026 })).toEqual([]);
	});

	it("normalizes dates and adds local names", () => {
		const jp = getCountryHolidays({ country: "JP", year: 2027 });
		const newYear = jp.find((x) => x.date === "2027-01-01");
		expect(newYear).toMatchObject({ type: "public", localName: "元日" });
		expect(newYear?.name).toMatch(/New Year/);
		expect(jp.every((x) => /^\d{4}-\d{2}-\d{2}$/.test(x.date))).toBe(true);
	});

	it("omits localName when identical to English", () => {
		const us = getCountryHolidays({ country: "US", year: 2026 });
		expect(us.find((x) => x.date === "2026-12-25")?.localName).toBeUndefined();
	});

	it("includes regional holidays for a region", () => {
		const national = getCountryHolidays({ country: "DE", year: 2026 });
		const bavaria = getCountryHolidays({
			country: "DE",
			year: 2026,
			region: "BY",
		});
		const epiphany = (list: typeof national) =>
			list.find((x) => x.date === "2026-01-06" && x.type === "public");
		expect(epiphany(national)).toBeUndefined();
		expect(epiphany(bavaria)).toBeDefined();
	});

	it("lists regions", () => {
		expect(listRegions("US").map((r) => r.code)).toContain("CA");
		expect(listRegions("ZZ")).toEqual([]);
	});

	it("finds public holidays on a date", () => {
		const xmas = getPublicHolidaysOn({ country: "US", date: "2026-12-25" });
		expect(xmas.map((x) => x.name)).toContain("Christmas Day");
		expect(getPublicHolidaysOn({ country: "US", date: "2026-12-11" })).toEqual(
			[],
		);
	});
});
