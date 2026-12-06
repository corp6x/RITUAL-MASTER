import { createServerFn } from "@tanstack/react-start";
import { searchTablets, type TabletQuery } from "./tablet-search.server";

export const searchRitualTablets = createServerFn({ method: "POST" })
  .validator((data: { league?: string; mods?: TabletQuery[] }) => {
    const league = data?.league?.trim();
    if (!league) throw new Error("Нужна лига");
    const mods = (data.mods ?? []).map((mod) => ({
      id: String(mod.id ?? ""),
      min: mod.min == null ? null : Number(mod.min),
    }));
    return { league, mods };
  })
  .handler(async ({ data }) => {
    return searchTablets(data.league, data.mods);
  });
