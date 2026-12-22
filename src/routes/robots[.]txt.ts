import { createFileRoute } from "@tanstack/react-router";
import { siteUrl } from "@/lib/seo";

const robots = `User-agent: *
Allow: /

User-agent: GPTBot
User-agent: ClaudeBot
User-agent: Google-Extended
Disallow: /

Sitemap: ${siteUrl("/sitemap.xml")}
`;

export const Route = createFileRoute("/robots.txt")({
	server: {
		handlers: {
			GET: () =>
				new Response(robots, {
					headers: {
						"Content-Type": "text/plain; charset=utf-8",
						"Cache-Control": "public, max-age=300",
					},
				}),
		},
	},
});
