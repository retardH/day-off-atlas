import { createFileRoute } from "@tanstack/react-router";
import { regionsResponse } from "@/lib/holiday-api.server";

export const Route = createFileRoute("/api/v1/countries/$country/regions")({
	server: {
		handlers: { GET: ({ params }) => regionsResponse(params.country) },
	},
});
