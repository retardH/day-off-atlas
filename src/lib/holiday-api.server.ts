import { calendarPath, holidayDataSource, parseCalendarYear } from "./calendar";
import {
  getCountryHolidays,
  listCountries,
  listRegions,
} from "./holidays.server";

function apiResponse(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": status === 200 ? "public, max-age=300" : "no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}

function apiError(code: string, message: string, status: 400 | 404) {
  return apiResponse({ error: { code, message } }, status);
}

function findCountry(code: string) {
  return listCountries().find((country) => country.code === code.toUpperCase());
}

export function countriesResponse() {
  return apiResponse({ countries: listCountries() });
}

export function regionsResponse(code: string) {
  if (!/^[a-z]{2}$/i.test(code)) {
    return apiError("invalid_country", "Use a two-letter country code.", 400);
  }
  const country = findCountry(code);
  if (!country) {
    return apiError("unknown_country", "Country is not supported.", 404);
  }

  return apiResponse({ country, regions: listRegions(country.code) });
}

export function holidaysResponse(request: Request) {
  const search = new URL(request.url).searchParams;
  if (
    ["country", "year", "region"].some((key) => search.getAll(key).length > 1)
  ) {
    return apiError("duplicate_parameter", "Supply each parameter once.", 400);
  }

  const countryCode = search.get("country");
  const year = parseCalendarYear(search.get("year"));
  const regionCode = search.get("region");

  if (!countryCode || !/^[a-z]{2}$/i.test(countryCode)) {
    return apiError("invalid_country", "Use a two-letter country code.", 400);
  }
  if (year === undefined) {
    return apiError(
      "invalid_year",
      "Use a four-digit year from 1970 to 2100.",
      400,
    );
  }
  if (regionCode !== null && !/^[a-z0-9-]{1,10}$/i.test(regionCode)) {
    return apiError(
      "invalid_region",
      "Use a subdivision code such as CA.",
      400,
    );
  }

  const country = findCountry(countryCode);
  if (!country) {
    return apiError("unknown_country", "Country is not supported.", 404);
  }
  const region =
    regionCode === null
      ? null
      : listRegions(country.code).find(
          (candidate) => candidate.code === regionCode.toUpperCase(),
        );
  if (region === undefined) {
    return apiError(
      "unknown_region",
      "Region is not supported in this country.",
      404,
    );
  }

  return apiResponse({
    country,
    year,
    region,
    holidays: getCountryHolidays({
      country: country.code,
      year,
      region: region?.code,
    }),
    nationalPublicCalendarPath: calendarPath(country.code, year),
    source: holidayDataSource,
  });
}
