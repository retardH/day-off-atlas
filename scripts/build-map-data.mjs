/**
 * Builds the slimmed world map used by the app from world-atlas' 50m countries.
 *
 *   pnpm build:map            # default detail
 *   pnpm build:map -- 0.5     # keep more detail (higher = more detail, larger file)
 *
 * Why: the raw 50m file is ~756 KB (~205 KB brotli) and takes ~75 ms to turn
 * into SVG paths. Simplifying the shapes and re-quantizing keeps all 241
 * countries/territories while cutting size and render work roughly 3×.
 * Each country also gets its ISO 3166-1 alpha-2 code baked in as
 * `properties.code`, so the app needs no code-mapping library at runtime.
 *
 * The output is committed, so this only needs re-running to change detail.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { brotliCompressSync, gzipSync } from "node:zlib";
import countries from "i18n-iso-countries";
import { quantize } from "topojson-client";
import { presimplify, quantile, simplify } from "topojson-simplify";

const require = createRequire(import.meta.url);
const SOURCE = require.resolve("world-atlas/countries-50m.json");
const OUTPUT = new URL("../src/assets/world-countries.json", import.meta.url);

/**
 * Roughly the fraction of points kept (by importance): 0.3 kept ~32% of the
 * path data in testing, 0.5 ~50%. Higher = more detail and a larger file.
 */
const DETAIL_QUANTILE = Number(process.argv[2] ?? 0.3);
/** Coordinate grid; 1e4 ≈ 0.036° steps, under ~2 px even at max zoom. */
const QUANTIZATION = 1e4;

/** Disputed areas with no numeric id that date-holidays still covers. */
const NAME_OVERRIDES = { Kosovo: "XK" };

/** world-atlas ids are ISO 3166-1 numeric codes ("392" → "JP"). */
function alpha2(id, name) {
	if (id !== undefined && id !== null && id !== "") {
		const code = countries.numericToAlpha2(String(id).padStart(3, "0"));
		if (code) return code;
	}
	return NAME_OVERRIDES[name] ?? null;
}

const source = JSON.parse(readFileSync(SOURCE, "utf8"));
const before = source.objects.countries.geometries.length;

const unmapped = [];
for (const geometry of source.objects.countries.geometries) {
	const name = geometry.properties?.name ?? "Unknown";
	const code = alpha2(geometry.id, name);
	if (!code) unmapped.push(name);
	geometry.properties = { name, code };
}

const pre = presimplify(source);
const simplified = simplify(pre, quantile(pre, DETAIL_QUANTILE));
// The app only draws countries; the merged "land" outline is unused.
delete simplified.objects.land;
const output = quantize(simplified, QUANTIZATION);

const after = output.objects.countries.geometries.length;
if (after !== before) {
	throw new Error(`Lost features while simplifying: ${before} → ${after}`);
}

const json = JSON.stringify(output);
writeFileSync(OUTPUT, json);

console.log(`No ISO code (not clickable): ${unmapped.join(", ") || "none"}`);
const kb = (n) => `${(n / 1024).toFixed(0)} KB`;
console.log(
	`Wrote ${OUTPUT.pathname} — ${after} features, ${kb(json.length)} raw, ` +
		`${kb(gzipSync(json).length)} gzip, ${kb(brotliCompressSync(json).length)} brotli`,
);
