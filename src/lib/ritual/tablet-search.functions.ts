import { createServerFn } from "@tanstack/react-start";
import { searchDecodedTablets, searchTablets, type TabletQuery } from "./tablet-search.server";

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

export const searchDecodedRitualTablets = createServerFn({ method: "POST" })
  .validator((data: { league?: string; filters?: { id?: string; min?: number | null }[] }) => {
    const league = data?.league?.trim();
    if (!league) throw new Error("Нужна лига");
    const filters = (data.filters ?? []).map((row) => ({
      id: String(row.id ?? ""),
      min: row.min == null || Number.isNaN(Number(row.min)) ? null : Number(row.min),
    }));
    return { league, filters };
  })
  .handler(async ({ data }) => {
    return searchDecodedTablets(data.league, data.filters);
  });
