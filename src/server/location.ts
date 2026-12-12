import * as Sentry from "@sentry/tanstackstart-react";
import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";

/**
 * Best-effort country of the visitor, from Vercel's IP geolocation header.
 * Falls back to DEV_COUNTRY for local development. Returns null if unknown.
 */
export const fetchUserCountry = createServerFn({ method: "GET" }).handler(() =>
	Sentry.startSpan({ name: "location.getUserCountry" }, () => {
		const header = getRequestHeader("x-vercel-ip-country")?.toUpperCase();
		if (header && /^[A-Z]{2}$/.test(header)) return header;
		const dev = process.env.DEV_COUNTRY?.toUpperCase();
		if (dev && /^[A-Z]{2}$/.test(dev)) return dev;
		return null;
	}),
);
