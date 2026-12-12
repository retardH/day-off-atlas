# World map loading optimization

How the world map's data was made smaller and faster to load, step by step,
including the two problems found along the way.

All measurements come from a local production build (`pnpm build`, then
`node .output/server/index.mjs`) in Chromium, with no network throttling.
Real devices on mobile networks will see bigger differences than shown here.

## Summary

| | Before | After |
| --- | --- | --- |
| Map data, uncompressed | 756 KB | 251 KB |
| Map data, gzip / brotli | 230 KB / 205 KB | 73 KB / 62 KB |
| Countries and territories on the map | 241 | 241 |
| Time to build SVG paths | ~75 ms | ~24 ms |
| Download starts | ~141 ms (after hydration) | ~40 ms (as soon as the map code runs) |
| Repeat visits | downloaded again (no cache headers) | from browser cache, 0 bytes (`immutable`) |
| Runtime country-code library | `i18n-iso-countries` (server and client) | none (codes baked into the data) |

---

## Step 1: Measure the baseline

Before changing anything, find out where the time actually goes.

**File size.** The app used `world-atlas/countries-50m.json`, served from `public/world/`.

| Version | Raw | gzip | brotli |
| --- | --- | --- | --- |
| `countries-50m.json` | 756,420 B | 230,118 B | 205,190 B |

**Load timing** (from `performance.getEntriesByType("resource")`, first visit):

- JavaScript finished loading at ~27 ms.
- The map JSON request started at **~141 ms**. It waited for hydration and for
  the map component to mount before calling `fetch()`. That waterfall is the
  biggest avoidable delay.
- The local server sent the file **uncompressed** (`content-length: 756420`)
  with **no `cache-control` header**.

**Render cost** (measured in Node with the same projection):

- TopoJSON → GeoJSON (`topojson.feature`): ~1–10 ms.
- GeoJSON → SVG path strings (`d3.geoPath`): **~47–75 ms**, producing ~1.5
  million characters of path data for the browser to parse and paint.

**Conclusion:** the file is larger than needed, the download starts late, and
turning it into paths costs real main-thread time. All three are fixable.

## Step 2: Rule out the easy option

`world-atlas` also ships a lighter `countries-110m.json`:

| Version | Raw | gzip | Features |
| --- | --- | --- | --- |
| `countries-50m.json` | 756 KB | 230 KB | 241 |
| `countries-110m.json` | 108 KB | 38 KB | 177 |

It's 6× smaller, but **64 countries and territories are missing**, including
Vatican City, Micronesia, the Marshall Islands, Guam, American Samoa and
Anguilla. They would become unclickable on the map, so this was rejected.

## Step 3: Simplify shapes while keeping every country

Use `topojson-simplify` on the 50m data: drop the least important points
along each border and keep every feature.

**First attempt: the file got bigger.** `presimplify` stores coordinates as
absolute decimal numbers, losing TopoJSON's compact integer (quantized,
delta-encoded) form. The simplified output was 1.7–2.75 MB raw.

**Fix: re-quantize after simplifying** with `topojson-client`'s
`quantize(topology, n)`, which turns coordinates back into compact integers.

Options compared (`q` ≈ fraction of points kept; `Q` = coordinate grid size):

| Option | Raw | gzip | brotli | Path build | Path chars |
| --- | --- | --- | --- | --- | --- |
| Original | 756 KB | 229 KB | 206 KB | 75 ms | 1,527,678 |
| q=0.3, Q=1e4 | 254 KB | 72 KB | 63 KB | 24 ms | 487,602 |
| q=0.3, Q=3e4 | 279 KB | 87 KB | 76 KB | 21 ms | 487,842 |
| q=0.5, Q=1e4 | 357 KB | 94 KB | 83 KB | 31 ms | 758,661 |
| q=0.5, Q=3e4 | 400 KB | 118 KB | 105 KB | 27 ms | 758,943 |
| q=0.7, Q=1e4 | 458 KB | 112 KB | 98 KB | 38 ms | 1,045,234 |
| q=0.7, Q=3e4 | 511 KB | 145 KB | 129 KB | 41 ms | 1,046,113 |

All options kept all 241 features, and none rendered as an empty path.

**Chosen: q=0.3, Q=1e4.**

- `Q=1e4` gives ~0.036° steps across the map's width, which is under ~2 px
  even at the map's maximum zoom (12×). The finer `3e4` grid cost 15–30% more
  size with no visible gain.
- `q=0.3` was checked visually: the full world view looks unchanged, and
  Europe zoomed in keeps small countries and borders intact. At maximum zoom,
  coastlines are slightly more angular (visible around Borneo), but small
  countries like Singapore are still present.

Also removed: the unused `land` object (the app draws only countries).

## Step 4: Make it repeatable

The simplification lives in a script, `scripts/build-map-data.mjs`, run with:

```sh
pnpm build:map            # default detail (0.3)
pnpm build:map -- 0.5     # more detail, larger file (~83 KB brotli)
```

It writes `src/assets/world-countries.json` (committed), prints the resulting
sizes, and **fails if any feature is lost** during simplification. It only
needs re-running to change the detail level or update `world-atlas`.

## Step 5: Start the download earlier and cache it

**Attempt (later reverted):** import the file with Vite's `?url` suffix to get
a content-hashed URL, and add `<link rel="preload" as="fetch">` to the page
head.

- On the production build: the download started at **12 ms** instead of
  141 ms, was downloaded only once (the `fetch()` reused the preload), and
  came from cache on the second visit.
- **But it broke `pnpm dev`:** in the dev server, `/src/assets/world-countries.json`
  returned **404**. The dev server routed the request to the app's router
  instead of serving the file, so the map showed an error. This was missed
  because only the production build had been tested.

**Final approach: lazy module import.**

```ts
topologyPromise ??= import("@/assets/world-countries.json").then((m) => m.default);
// Start as soon as this module runs in the browser:
if (typeof window !== "undefined") void loadTopology();
```

- Vite bundles the data into its own content-hashed chunk
  (`world-countries-<hash>.js`), which works the same in dev and production.
- The server sends it with `cache-control: public, max-age=31536000, immutable`,
  so repeat visits download nothing.
- The download starts when the map module runs (~40 ms): later than the 12 ms
  preload, but well before the original 141 ms, and with no dev/prod mismatch.
- A failed load clears the cached promise, so the map's "Try again" button
  starts a fresh request.

## Step 6: Fix a server-rendering crash found while verifying

Checking the production **server log** (not only the browser) showed that
every page render had been failing since the first build:

```
Error in renderToReadableStream: Error: Cannot find module './langs/br.json'
  .output/server/_libs/i18n-iso-countries.mjs
```

The browser logged React error #419. React quietly fell back to client-side
rendering, so the page still looked fine. Effects:

- Every visit logged a server error (it would flood Sentry once connected).
- Shared links like `/?country=JP` lost server rendering of the holiday list.

**Cause:** `i18n-iso-countries`, used only to convert the map's numeric IDs
(`"392"`) to ISO alpha-2 codes (`"JP"`), loads its language files in a way
the server bundle didn't include.

**Fix:** do the conversion once in `scripts/build-map-data.mjs` and store the
result in each feature as `properties.code`. The app reads the code directly,
and `i18n-iso-countries` is now only a dev dependency used by the script.
The data grew by only ~1 KB compressed. The four areas without an ISO code
(Somaliland, N. Cyprus, Indian Ocean Ter., Siachen Glacier) stay
non-clickable, as before. Kosovo is mapped to `XK` by name.

After the fix, the server log is clean, and `/?country=JP` returns the
holiday list in the server-rendered HTML.

## Step 7: Guard it with tests

`src/lib/world-map-data.test.ts` checks the generated file:

- All 241 features are present.
- Codes are correct: Japan → `JP`, Singapore → `SG`, Australia → `AU`
  (numeric id `036`), Kosovo → `XK`, Somaliland → none.
- Every feature with a numeric id has a valid two-letter code.
- Nearly every country with holiday data appears on the map; the few tiny
  territories that don't are still reachable through search.

## Lessons

1. **Measure first.** The biggest delay was the request starting late, not
   the file size alone.
2. **Test both `pnpm dev` and the production build.** Asset handling differs
   between them; the preload approach worked in production but 404'd in dev.
3. **Read the server log, not just the browser.** A crash that React recovers
   from on the client is invisible in the UI.
4. **Move work to build time.** Simplification and code mapping run once in a
   script instead of on every visit.

## Not yet verified

- Compression and caching headers on the **Vercel** deployment. Vercel
  normally compresses and long-caches hashed assets, but this was only
  confirmed on the local Node server. Check a preview deployment.
- Timing on throttled or real mobile networks.
