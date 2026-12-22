export const SITE_NAME = "Day Off Atlas";
export const SITE_ORIGIN = "https://day-off-atlas.vercel.app";

export function siteUrl(path: string) {
	return new URL(path, SITE_ORIGIN).href;
}

export function pageHead({
	title,
	description,
	path,
	noindex = false,
}: {
	title: string;
	description: string;
	path?: string;
	noindex?: boolean;
}) {
	const canonical = path === undefined ? undefined : siteUrl(path);
	return {
		meta: [
			{ title },
			{ name: "description", content: description },
			{ property: "og:site_name", content: SITE_NAME },
			{ property: "og:type", content: "website" },
			{ property: "og:title", content: title },
			{ property: "og:description", content: description },
			...(canonical ? [{ property: "og:url", content: canonical }] : []),
			...(noindex ? [{ name: "robots", content: "noindex,follow" }] : []),
		],
		links: canonical ? [{ rel: "canonical", href: canonical }] : [],
	};
}
