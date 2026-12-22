import { createFileRoute } from "@tanstack/react-router";
import { calendarPath, featuredCalendarYears } from "@/lib/calendar";
import { getCountryHolidays, listCountries } from "@/lib/holidays.server";
import { siteUrl } from "@/lib/seo";

export const Route = createFileRoute("/sitemap.xml")({
	server: {
		handlers: {
			GET: () => {
				const paths = ["/", "/holidays"];
				for (const year of featuredCalendarYears()) {
					for (const { code } of listCountries()) {
						const holidays = getCountryHolidays({ country: code, year });
						if (holidays.some(({ type }) => type === "public")) {
							paths.push(calendarPath(code, year));
						}
					}
				}

				const urls = paths.map(
					(path) => `  <url><loc>${siteUrl(path)}</loc></url>`,
				);
				const xml = [
					'<?xml version="1.0" encoding="UTF-8"?>',
					'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
					...urls,
					"</urlset>",
				].join("\n");

				return new Response(xml, {
					headers: {
						"Content-Type": "application/xml; charset=utf-8",
						"Cache-Control": "public, max-age=300",
					},
				});
			},
		},
	},
});
