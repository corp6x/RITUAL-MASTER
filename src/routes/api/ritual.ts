import { createFileRoute } from "@tanstack/react-router";
import { RITUAL_GROUPS, type RitualGroup } from "@/lib/ritual/types";
import { loadBoard, sliceBoard } from "@/lib/ritual/prices.server";

function isGroup(value: string | null): value is RitualGroup | "all" {
  return value == null || value === "" || value === "all" || RITUAL_GROUPS.includes(value as RitualGroup);
}

export const Route = createFileRoute("/api/ritual")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const groupParam = url.searchParams.get("group");
        if (!isGroup(groupParam)) {
          return Response.json(
            { error: "group must be items, consumables, tablets, or all" },
            { status: 400, headers: cors() },
          );
        }
        try {
          const board = await loadBoard(url.searchParams.get("league") ?? undefined);
          const sliced = sliceBoard(
            board,
            (groupParam || "all") as RitualGroup | "all",
            url.searchParams.get("q") ?? "",
          );
          return Response.json(sliced, { headers: cors() });
        } catch (error) {
          const message = error instanceof Error ? error.message : "Upstream failed";
          const status = message.startsWith("Unknown league") ? 404 : 502;
          return Response.json({ error: message }, { status, headers: cors() });
        }
      },
    },
  },
});

function cors(): HeadersInit {
  return {
    "Access-Control-Allow-Origin": "*",
    "Cache-Control": "public, max-age=60",
  };
}
