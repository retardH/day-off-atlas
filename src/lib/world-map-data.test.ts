import { describe, expect, it } from "vitest";
import world from "@/assets/world-countries.json";
import { listCountries } from "./holidays.server";

// Guards the generated file from scripts/build-map-data.mjs.
const geometries = (
	world as unknown as {
		objects: {
			countries: {
				geometries: {
					id?: string;
					properties: { name: string; code: string | null };
				}[];
			};
		};
	}
).objects.countries.geometries;

const codeOf = (name: string) =>
	geometries.find((g) => g.properties.name === name)?.properties.code;

describe("world map data", () => {
	it("keeps every country and territory", () => {
		expect(geometries).toHaveLength(241);
	});

	it("has ISO alpha-2 codes baked in", () => {
		expect(codeOf("Japan")).toBe("JP");
		expect(codeOf("Singapore")).toBe("SG");
		expect(codeOf("Australia")).toBe("AU"); // numeric id "036"
		expect(codeOf("Kosovo")).toBe("XK"); // no numeric id; name override
		expect(codeOf("Somaliland")).toBeNull();
	});

	it("gives every feature with a numeric id a valid code", () => {
		for (const g of geometries.filter((g) => g.id)) {
			expect(g.properties.code, g.properties.name).toMatch(/^[A-Z]{2}$/);
		}
	});

	it("covers nearly every country that has holiday data", () => {
		const onMap = new Set(geometries.map((g) => g.properties.code));
		const missing = listCountries().filter((c) => !onMap.has(c.code));
		// Tiny territories absent from the 50m map stay reachable via search.
		expect(missing.length).toBeLessThan(15);
	});
});
