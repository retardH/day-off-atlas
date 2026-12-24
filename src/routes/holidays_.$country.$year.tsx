import {
  createFileRoute,
  Link,
  notFound,
  redirect,
} from "@tanstack/react-router";
import { z } from "zod";
import {
  calendarParams,
  calendarPath,
  holidayDataSource,
  MAX_HOLIDAY_YEAR,
  MIN_HOLIDAY_YEAR,
  parseCalendarYear,
} from "@/lib/calendar";
import { countriesQuery, countryHolidaysQuery } from "@/lib/holiday-queries";
import { filterByTypes, formatHolidayDate } from "@/lib/holiday-utils";
import { pageHead, SITE_NAME } from "@/lib/seo";

const yearSelection = z.object({
  year: z.coerce
    .string()
    .transform(parseCalendarYear)
    .optional()
    .catch(undefined),
});

export const Route = createFileRoute("/holidays_/$country/$year")({
  validateSearch: yearSelection,
  loaderDeps: ({ search }) => ({ selectedYear: search.year }),
  loader: async ({ params, deps, context: { queryClient } }) => {
    const year = parseCalendarYear(params.year);
    if (year === undefined || !/^[a-z]{2}$/i.test(params.country)) {
      throw notFound();
    }

    const countries = await queryClient.query(countriesQuery());
    const country = countries.find(
      (candidate) => candidate.code === params.country.toUpperCase(),
    );
    if (!country) throw notFound();

    if (deps.selectedYear !== undefined) {
      throw redirect({
        to: "/holidays/$country/$year",
        params: calendarParams(country.code, deps.selectedYear),
        replace: true,
      });
    }
    if (params.country !== country.code.toLowerCase()) {
      throw redirect({
        to: "/holidays/$country/$year",
        params: calendarParams(country.code, year),
        statusCode: 308,
      });
    }

    const holidays = await queryClient.query(
      countryHolidaysQuery(country.code, year),
    );
    return { country, year, holidays: filterByTypes(holidays, ["public"]) };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const { country, year, holidays } = loaderData;
    return pageHead({
      title: `${country.name} Holidays ${year} | ${SITE_NAME}`,
      description: `View national holidays in ${country.name} in ${year}, with local calendar dates, holiday names, and substitute days where available.`,
      path: calendarPath(country.code, year),
      noindex: holidays.length === 0,
    });
  },
  component: CountryCalendar,
});

function CountryCalendar() {
  const { country, year, holidays } = Route.useLoaderData();

  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8 sm:px-6">
      <header className="space-y-3">
        <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <Link to="/holidays" className="hover:text-foreground">
                Calendars
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>{country.name}</li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-foreground">
              {year}
            </li>
          </ol>
        </nav>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h1 className="font-heading text-2xl leading-tight font-medium tracking-tight text-balance sm:text-3xl">
            {country.name} public holidays in {year}
          </h1>
          <Link
            to="/"
            search={{ country: country.code, year }}
            className="text-sm underline underline-offset-4 text-muted-foreground hover:text-foreground"
          >
            View on map
          </Link>
        </div>
      </header>
      <form
        key={year}
        action={calendarPath(country.code, year)}
        method="get"
        className="flex flex-wrap items-center gap-2 text-sm"
      >
        <label htmlFor="calendar-year">Year</label>
        <input
          id="calendar-year"
          name="year"
          type="number"
          min={MIN_HOLIDAY_YEAR}
          max={MAX_HOLIDAY_YEAR}
          defaultValue={year}
          required
          className="h-9 w-24 border bg-background px-2"
        />
        <button type="submit" className="h-9 border px-3 hover:bg-accent">
          View year
        </button>
      </form>
      {holidays.length > 0 ? (
        <table className="w-full text-left text-sm">
          <thead className="border-y bg-muted/50">
            <tr>
              <th scope="col" className="px-3 py-2 font-medium">
                Local date
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                Public holiday
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {holidays.map((holiday) => (
              <tr
                key={`${holiday.date}-${holiday.name}-${holiday.localName}-${holiday.note}-${holiday.substitute}`}
              >
                <td className="whitespace-nowrap px-3 py-2 align-top tabular-nums">
                  <time dateTime={holiday.date}>
                    {formatHolidayDate(holiday.date)}
                  </time>
                </td>
                <td className="px-3 py-2 align-top">
                  {holiday.name}
                  {holiday.substitute && (
                    <span className="ml-2 text-xs text-muted-foreground">
                      Substitute day
                    </span>
                  )}
                  {holiday.localName && (
                    <p className="text-xs text-muted-foreground">
                      {holiday.localName}
                    </p>
                  )}
                  {holiday.note && (
                    <p className="text-xs text-muted-foreground">
                      {holiday.note}
                    </p>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="border-y py-4 text-sm text-muted-foreground">
          No national public holidays are available in the data for {year}.
        </p>
      )}
      <footer className="space-y-2 text-xs text-muted-foreground">
        <p>
          Source:{" "}
          <a
            href={holidayDataSource.url}
            className="underline underline-offset-4"
          >
            {holidayDataSource.name}
          </a>
          {/*{" · "}
					<a
						href={holidayDataSource.attributionUrl}
						className="underline underline-offset-4"
					>
						Attribution
					</a>
					{" · "}
					<a
						href={holidayDataSource.licenseUrl}
						className="underline underline-offset-4"
					>
						{holidayDataSource.license}
					</a>*/}
        </p>
        <p>{holidayDataSource.changes}</p>
      </footer>
    </main>
  );
}
