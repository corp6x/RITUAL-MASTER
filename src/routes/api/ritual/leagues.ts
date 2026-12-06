import { createFileRoute } from "@tanstack/react-router";
import { listLeagues } from "@/lib/ritual/prices.server";

export const Route = createFileRoute("/api/ritual/leagues")({
  server: {
    handlers: {
      GET: async () => {
        try {
          const leagues = await listLeagues();
          return Response.json(leagues, {
            headers: {
              "Access-Control-Allow-Origin": "*",
              "Cache-Control": "public, max-age=120",
            },
          });
        } catch (error) {
          const message = error instanceof Error ? error.message : "Upstream failed";
          return Response.json(
            { error: message },
            {
              status: 502,
              headers: { "Access-Control-Allow-Origin": "*" },
            },
          );
        }
      },
    },
  },
});
