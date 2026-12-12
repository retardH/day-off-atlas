import { useQuery } from "@tanstack/react-query";
import type { Feature, Geometry } from "geojson";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";

export interface CountryFeature {
	/** Stable key for React. */
	key: string;
	/** ISO alpha-2, or null for areas without one (not clickable). */
	code: string | null;
	name: string;
	geo: Feature<Geometry>;
}

type CountriesTopology = Topology<{
	/** `code` (ISO alpha-2) is added by scripts/build-map-data.mjs. */
	countries: GeometryCollection<{ name: string; code: string | null }>;
}>;

/**
 * The map data is imported as a lazily loaded module rather than fetched from
 * a URL: the bundler gives it its own content-hashed chunk (long-lived caching)
 * and it resolves the same way in dev and production builds.
 */
let topologyPromise: Promise<CountriesTopology> | undefined;

function loadTopology(): Promise<CountriesTopology> {
	topologyPromise ??= import("@/assets/world-countries.json")
		.then((m) => m.default as unknown as CountriesTopology)
		.catch((error: unknown) => {
			topologyPromise = undefined; // let a retry start a fresh request
			throw error;
		});
	return topologyPromise;
}

// Start downloading as soon as this module runs in the browser, before the
// map component mounts, so the request overlaps with hydration.
if (typeof window !== "undefined") void loadTopology();

async function loadFeatures(): Promise<CountryFeature[]> {
	const topo = await loadTopology();
	const collection = feature(topo, topo.objects.countries);
	return collection.features.map((f, i) => {
		const name = f.properties?.name ?? "Unknown";
		return {
			key: `${f.id ?? "x"}-${i}`,
			code: f.properties?.code ?? null,
			name,
			geo: f,
		};
	});
}

export function useWorldFeatures() {
	return useQuery({
		queryKey: ["world-features"],
		queryFn: loadFeatures,
		staleTime: Number.POSITIVE_INFINITY,
		gcTime: Number.POSITIVE_INFINITY,
	});
}
