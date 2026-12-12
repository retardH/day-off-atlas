import { useQuery } from "@tanstack/react-query";
import { fetchUserCountry } from "@/server/location";

/** Region from the browser locale, e.g. "en-GB" → "GB". Client only. */
function countryFromLocale(): string | null {
	try {
		const region = new Intl.Locale(navigator.language).maximize().region;
		return region && /^[A-Z]{2}$/.test(region) ? region : null;
	} catch {
		return null;
	}
}

/**
 * The visitor's country: Vercel IP header → DEV_COUNTRY → browser locale.
 * Not prefetched during SSR, so the locale fallback only ever runs in the browser.
 */
export function useUserCountry(): string | null {
	const { data } = useQuery({
		queryKey: ["user-country"],
		queryFn: async () => (await fetchUserCountry()) ?? countryFromLocale(),
		staleTime: Number.POSITIVE_INFINITY,
		retry: 1,
	});
	return data ?? null;
}
