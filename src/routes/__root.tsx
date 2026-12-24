import { TanStackDevtools } from "@tanstack/react-devtools";
import type { QueryClient } from "@tanstack/react-query";
import {
	createRootRouteWithContext,
	HeadContent,
	Link,
	Scripts,
	useMatchRoute,
} from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import { SiteHeader } from "@/components/site-header";
import { SITE_NAME } from "@/lib/seo";
import TanStackQueryDevtools from "../integrations/tanstack-query/devtools";
import headingFont from "@fontsource/dm-serif-display/files/dm-serif-display-latin-400-normal.woff2?url";
import appCss from "../styles.css?url";

interface MyRouterContext {
	queryClient: QueryClient;
}

// Runs before paint so the correct theme is applied without a flash.
const themeScript = `(function(){try{var t=localStorage.getItem('theme');var d=t==='dark'||(t!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d);}catch(e){}})();`;

export const Route = createRootRouteWithContext<MyRouterContext>()({
	head: () => ({
		meta: [
			{ charSet: "utf-8" },
			{ name: "viewport", content: "width=device-width, initial-scale=1" },
			{ title: SITE_NAME },
			// Browser UI colour, matching --background in styles.css.
			{
				name: "theme-color",
				media: "(prefers-color-scheme: light)",
				content: "#ffffff",
			},
			{
				name: "theme-color",
				media: "(prefers-color-scheme: dark)",
				content: "#09090b",
			},
		],
		links: [
			{ rel: "stylesheet", href: appCss },
			// The page title is the first thing seen; load its font early.
			{
				rel: "preload",
				as: "font",
				type: "font/woff2",
				href: headingFont,
				crossOrigin: "anonymous",
			},
			{ rel: "icon", href: "/favicon.ico", sizes: "any" },
			{
				rel: "icon",
				type: "image/png",
				sizes: "32x32",
				href: "/favicon-32x32.png",
			},
			{
				rel: "icon",
				type: "image/png",
				sizes: "16x16",
				href: "/favicon-16x16.png",
			},
			{
				rel: "apple-touch-icon",
				sizes: "180x180",
				href: "/apple-touch-icon.png",
			},
			{ rel: "manifest", href: "/site.webmanifest" },
		],
	}),
	notFoundComponent: () => (
		<main className="mx-auto w-full max-w-4xl space-y-3 px-4 py-8">
			<h1 className="font-heading text-2xl font-medium tracking-tight">Page not found</h1>
			<Link to="/holidays" className="underline underline-offset-4">
				Browse public holidays by country
			</Link>
		</main>
	),
	shellComponent: RootDocument,
});

function RootDocument({ children }: { children: React.ReactNode }) {
	const isHome = !!useMatchRoute()({ to: "/" });

	return (
		<html lang="en" suppressHydrationWarning>
			<head>
				{/* biome-ignore lint/security/noDangerouslySetInnerHtml: static inline theme script */}
				<script dangerouslySetInnerHTML={{ __html: themeScript }} />
				<HeadContent />
			</head>
			<body className="bg-background text-foreground antialiased">
				<div className="flex min-h-dvh flex-col">
					{!isHome && <SiteHeader />}
					{children}
				</div>
				{import.meta.env.DEV && (
					<TanStackDevtools
						config={{ position: "bottom-right" }}
						plugins={[
							{
								name: "Tanstack Router",
								render: <TanStackRouterDevtoolsPanel />,
							},
							TanStackQueryDevtools,
						]}
					/>
				)}
				<Scripts />
			</body>
		</html>
	);
}
