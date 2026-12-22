import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";
import { z } from "zod";
import { CountryHolidaysDialog } from "@/components/country-holidays/country-holidays-dialog";
import { CountrySearch } from "@/components/country-search";
import { ThemeToggle } from "@/components/theme-toggle";
import { TodayHolidayDialog } from "@/components/today-holiday-dialog";
import { LocationPinIcon } from "@/components/world-map/location-pin";
import {
  WorldMap,
  type WorldMapHandle,
} from "@/components/world-map/world-map";
import { useUserCountry } from "@/hooks/use-user-country";
import { MAX_HOLIDAY_YEAR, MIN_HOLIDAY_YEAR } from "@/lib/calendar";
import { countriesQuery, countryHolidaysQuery } from "@/lib/holiday-queries";
import { pageHead, SITE_NAME } from "@/lib/seo";

const searchSchema = z.object({
  country: z
    .string()
    .toUpperCase()
    .regex(/^[A-Z]{2}$/)
    .optional()
    .catch(undefined),
  year: z.coerce
    .number()
    .int()
    .min(MIN_HOLIDAY_YEAR)
    .max(MAX_HOLIDAY_YEAR)
    .optional()
    .catch(undefined),
  region: z.string().min(1).max(10).optional().catch(undefined),
});

const currentYear = () => new Date().getFullYear();

export const Route = createFileRoute("/")({
  validateSearch: searchSchema,
  loaderDeps: ({ search: { country, year, region } }) => ({
    country,
    year,
    region,
  }),
  loader: async ({ context: { queryClient }, deps }) => {
    const countries = await queryClient.query(countriesQuery());
    // Preload data for the dialog opened by a shared map link.
    if (deps.country && countries.some((c) => c.code === deps.country)) {
      await queryClient.query(
        countryHolidaysQuery(
          deps.country,
          deps.year ?? currentYear(),
          deps.region,
        ),
      );
    }
    return {
      filtered: [deps.country, deps.year, deps.region].some(
        (value) => value !== undefined,
      ),
    };
  },
  head: ({ loaderData }) =>
    pageHead({
      title: `World Holidays Map | ${SITE_NAME}`,
      description:
        "Explore holidays around the world on an interactive map. Find national and regional holidays or browse calendars by country and year.",
      path: loaderData?.filtered ? undefined : "/",
      noindex: loaderData?.filtered,
    }),
  component: Home,
});

function Home() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const mapRef = useRef<WorldMapHandle>(null);
  const userCountry = useUserCountry();
  const { data: countries = [] } = useQuery(countriesQuery());

  // Decided once per page load: don't greet users who arrived on a country link.
  const [arrivedWithCountry] = useState(() => !!search.country);

  const names = useMemo(
    () => new Map(countries.map((c) => [c.code, c.name])),
    [countries],
  );
  const supportedCodes = useMemo(
    () => (countries.length ? new Set(names.keys()) : undefined),
    [countries.length, names],
  );

  function openCountry(code: string, { zoom = false } = {}) {
    navigate({ search: { country: code } });
    if (zoom) mapRef.current?.zoomTo(code);
  }

  const selection = search.country
    ? {
        country: search.country,
        year: search.year ?? currentYear(),
        region: search.region,
      }
    : undefined;

  return (
    <div className="mx-auto flex min-h-dvh max-w-7xl flex-col gap-4 px-4 py-4 sm:py-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl md:text-3xl font-semibold tracking-tight">
            Day <span className="text-primary">Off</span> Atlas
          </h1>
          <p className="text-base text-muted-foreground">
            Click a country or search to see its holidays.
          </p>
          <Link
            to="/holidays"
            className="text-sm text-muted-foreground underline underline-offset-5 hover:text-foreground"
          >
            Browse calendars by country
          </Link>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex-1 sm:flex-none">
            <CountrySearch
              countries={countries}
              value={search.country}
              onSelect={(code) => openCountry(code, { zoom: true })}
              disabled={countries.length === 0}
            />
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="flex flex-1 flex-col justify-center">
        <p className="sr-only">
          The world map below is for pointer users. Use the country search to
          open any country's holidays with a keyboard.
        </p>
        <WorldMap
          ref={mapRef}
          selected={search.country}
          userCountry={userCountry}
          supportedCodes={supportedCodes}
          names={names}
          onSelect={(code) => openCountry(code)}
        />
      </main>

      <footer className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <Legend swatch="bg-foreground/20" label="Has holiday data" />
        <Legend swatch="bg-foreground/[0.07]" label="No data" />
        {userCountry && (
          <Legend
            icon={<LocationPinIcon />}
            label={`Your location${names.get(userCountry) ? ` (${names.get(userCountry)})` : ""}`}
          />
        )}
        <span className="ml-auto">
          Data:{" "}
          <a
            className="underline underline-offset-2"
            href="https://github.com/commenthol/date-holidays"
            target="_blank"
            rel="noreferrer"
          >
            date-holidays
          </a>
        </span>
      </footer>

      <CountryHolidaysDialog
        selection={selection}
        getCountryName={(code) => (countries.length ? names.get(code) : code)}
        onClose={() => navigate({ search: {} })}
        onChange={(patch) =>
          navigate({
            search: (prev) => ({ ...prev, ...patch }),
            replace: true,
          })
        }
      />

      <TodayHolidayDialog
        userCountry={userCountry}
        countryName={userCountry ? names.get(userCountry) : undefined}
        suppressed={arrivedWithCountry}
        onSeeAll={(code) => openCountry(code, { zoom: true })}
      />
    </div>
  );
}

function Legend({
  swatch,
  icon,
  label,
}: {
  swatch?: string;
  icon?: React.ReactNode;
  label: string;
}) {
  return (
    <span className="flex items-center gap-1.5">
      {icon ?? <span aria-hidden="true" className={`size-3 ${swatch}`} />}
      {label}
    </span>
  );
}
