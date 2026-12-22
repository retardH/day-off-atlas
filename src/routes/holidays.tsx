import { createFileRoute, Link } from "@tanstack/react-router";
import { calendarParams, featuredCalendarYears } from "@/lib/calendar";
import { countriesQuery } from "@/lib/holiday-queries";
import { pageHead, SITE_NAME } from "@/lib/seo";

export const Route = createFileRoute("/holidays")({
  loader: async ({ context: { queryClient } }) => ({
    countries: await queryClient.query(countriesQuery()),
    years: featuredCalendarYears(),
  }),
  head: () =>
    pageHead({
      title: `Holidays by Country | ${SITE_NAME}`,
      description:
        "Browse national holiday calendars by country. Find holiday dates, local names, and substitute days for the current and upcoming year.",
      path: "/holidays",
    }),
  component: HolidayDirectory,
});

function HolidayDirectory() {
  const { countries, years } = Route.useLoaderData();

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <header className="space-y-2">
        <Link
          className="text-sm underline underline-offset-4 text-muted-foreground hover:text-accent-foreground"
          to="/"
        >
          World map
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Public holidays by country
        </h1>
        <p className="text-sm text-muted-foreground">
          Choose a country and year to view its national public holidays.
        </p>
      </header>
      <ul className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
        {countries.map(({ code, name }) => (
          <li key={code} className="space-y-2 border-t pt-3">
            <h2 className="text-sm font-medium">{name}</h2>
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              {years.map((year) => (
                <Link
                  key={year}
                  to="/holidays/$country/$year"
                  params={calendarParams(code, year)}
                  aria-label={`${name} public holidays in ${year}`}
                  className="text-sm underline underline-offset-4"
                >
                  {year}
                </Link>
              ))}
            </div>
          </li>
        ))}
      </ul>
      {/*<p className="text-sm text-muted-foreground">
				<a href="/llms.txt" className="underline underline-offset-4">
					Holiday data API guide
				</a>
			</p>*/}
    </main>
  );
}
