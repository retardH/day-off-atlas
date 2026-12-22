import { createFileRoute } from "@tanstack/react-router";
import { holidaysResponse } from "@/lib/holiday-api.server";

export const Route = createFileRoute("/api/v1/holidays")({
	server: { handlers: { GET: ({ request }) => holidaysResponse(request) } },
});
