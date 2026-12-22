import { createFileRoute } from "@tanstack/react-router";
import { countriesResponse } from "@/lib/holiday-api.server";

export const Route = createFileRoute("/api/v1/countries")({
	server: { handlers: { GET: countriesResponse } },
});
