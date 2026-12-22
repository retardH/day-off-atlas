import { createFileRoute } from "@tanstack/react-router";
import { holidayDataSource } from "@/lib/calendar";
import { siteUrl } from "@/lib/seo";

const guide = `# Day Off Atlas

> National public holiday calendars and a read-only JSON API for national and regional holiday data.

## Calendars

- [Public holidays by country](${siteUrl("/holidays")}): Choose a country and year.
- [Japan public holidays in 2027](${siteUrl("/holidays/jp/2027")}): Example of a calendar to cite for national public holiday dates.
- [Sitemap](${siteUrl("/sitemap.xml")}): Calendars for the current and next years.

## JSON API

- [Supported countries](${siteUrl("/api/v1/countries")}): Returns country codes and names.
- [US regions](${siteUrl("/api/v1/countries/US/regions")}): Replace US with a supported country code to list its subdivisions.
- [National holidays](${siteUrl("/api/v1/holidays?country=JP&year=2027")}): Requires a two-letter country code and a year from 1970 to 2100.
- [Regional holidays](${siteUrl("/api/v1/holidays?country=DE&year=2027&region=BY")}): Optionally pass a subdivision code from that country's regions endpoint. The list includes holidays applicable in that region.

Dates are local calendar dates in YYYY-MM-DD format. Filter for type "public" when asked about public holidays. Other types are "bank", "school", "optional", and "observance". A record with substitute=true represents a substitute day. An empty list means no entries are available in the data for the selection. Invalid input returns HTTP 400. Unknown countries or regions return HTTP 404.

For national public holidays, cite the HTML page given by nationalPublicCalendarPath. For regional results or other holiday types, cite the specific API URL and identify the region or type used.

## Data source

- [${holidayDataSource.name}](${holidayDataSource.url})
- [Upstream attribution](${holidayDataSource.attributionUrl})
- [${holidayDataSource.license}](${holidayDataSource.licenseUrl})

${holidayDataSource.changes}
`;

export const Route = createFileRoute("/llms.txt")({
	server: {
		handlers: {
			GET: () =>
				new Response(guide, {
					headers: {
						"Content-Type": "text/plain; charset=utf-8",
						"Cache-Control": "public, max-age=300",
					},
				}),
		},
	},
});
