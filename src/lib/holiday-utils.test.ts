import { describe, expect, it } from "vitest";
import type { Holiday } from "./holiday-types";
import {
	daysUntil,
	filterByTypes,
	findNextHoliday,
	flagEmoji,
	formatHolidayDate,
	groupByMonth,
	relativeDayLabel,
	todayISO,
} from "./holiday-utils";

const h = (date: string, type: Holiday["type"] = "public"): Holiday => ({
	date,
	name: date,
	type,
});

describe("todayISO", () => {
	it("uses local calendar fields, zero-padded", () => {
		expect(todayISO(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
	});
});

describe("daysUntil", () => {
	it("counts whole days", () => {
		expect(daysUntil("2026-12-11", "2026-12-25")).toBe(14);
		expect(daysUntil("2026-12-11", "2026-12-11")).toBe(0);
		expect(daysUntil("2026-12-11", "2026-12-10")).toBe(-1);
	});
	it("crosses year boundaries and DST", () => {
		expect(daysUntil("2026-12-31", "2027-01-01")).toBe(1);
		expect(daysUntil("2026-03-01", "2026-04-01")).toBe(31);
	});
});

describe("findNextHoliday", () => {
	const list = [h("2026-01-01"), h("2026-05-01"), h("2026-12-25")];
	it("includes today", () => {
		expect(findNextHoliday(list, "2026-05-01")?.date).toBe("2026-05-01");
	});
	it("returns the next future one", () => {
		expect(findNextHoliday(list, "2026-05-02")?.date).toBe("2026-12-25");
	});
	it("returns undefined after the last one", () => {
		expect(findNextHoliday(list, "2026-12-26")).toBeUndefined();
	});
});

describe("filterByTypes", () => {
	const list = [
		h("2026-01-01"),
		h("2026-01-02", "bank"),
		h("2026-02-14", "observance"),
	];
	it("keeps only selected types", () => {
		expect(filterByTypes(list, ["bank"]).map((x) => x.date)).toEqual([
			"2026-01-02",
		]);
	});
	it("returns all when no type selected", () => {
		expect(filterByTypes(list, [])).toHaveLength(3);
	});
});

describe("formatting helpers", () => {
	it("relativeDayLabel", () => {
		expect(relativeDayLabel(0)).toBe("Today");
		expect(relativeDayLabel(1)).toBe("Tomorrow");
		expect(relativeDayLabel(5)).toBe("In 5 days");
	});
	it("groupByMonth", () => {
		const g = groupByMonth([h("2026-01-01"), h("2026-01-06"), h("2026-03-01")]);
		expect([...g.keys()]).toEqual([0, 2]);
		expect(g.get(0)).toHaveLength(2);
	});
	it("flagEmoji", () => {
		expect(flagEmoji("JP")).toBe("🇯🇵");
		expect(flagEmoji("jp")).toBe("");
	});
	it("formatHolidayDate does not shift by timezone", () => {
		expect(formatHolidayDate("2026-01-01")).toBe("Thu, Jan 1");
	});
});
