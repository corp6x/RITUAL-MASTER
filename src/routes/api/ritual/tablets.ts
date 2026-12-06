import { createFileRoute } from "@tanstack/react-router";
import { searchTablets, type TabletQuery } from "@/lib/ritual/tablet-search.server";

export const Route = createFileRoute("/api/ritual/tablets")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const league = url.searchParams.get("league")?.trim();
        if (!league) {
          return Response.json(
            { error: "league is required" },
            { status: 400, headers: cors() },
          );
        }
        const mods = parseMods(url.searchParams.get("mods"));
        try {
          const result = await searchTablets(league, mods);
          const status = result.error ? 502 : 200;
          return Response.json(result, {
            status,
            headers: {
              ...cors(),
              "Cache-Control": result.error ? "no-store" : "public, max-age=60",
            },
          });
        } catch (error) {
          const message = error instanceof Error ? error.message : "Bad query";
          return Response.json({ error: message }, { status: 400, headers: cors() });
        }
      },
    },
  },
});

function parseMods(raw: string | null): TabletQuery[] {
  if (!raw?.trim()) return [{ id: "prayers", min: 1 }];
  return raw.split(",").flatMap((part) => {
    const [id, minRaw] = part.split(":").map((piece) => piece.trim());
    if (!id) return [];
    const min = minRaw ? Number(minRaw) : null;
    return [{ id, min: min != null && Number.isFinite(min) ? min : null }];
  });
}

function cors(): HeadersInit {
  return {
    "Access-Control-Allow-Origin": "*",
    "Cache-Control": "public, max-age=60",
  };
}
