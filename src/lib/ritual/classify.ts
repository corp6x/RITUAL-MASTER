import type { RitualGroup } from "./types";

/** Tradeable ritual omens. Alchemy, coronation and greater annulment are excluded. */
export const RITUAL_GOODS: { apiId: string; group: RitualGroup }[] = [
  { apiId: "omen-of-refreshment", group: "consumables" },
  { apiId: "omen-of-resurgence", group: "consumables" },
  { apiId: "omen-of-amelioration", group: "consumables" },
  { apiId: "omen-of-whittling", group: "consumables" },
  { apiId: "omen-of-sinistral-erasure", group: "consumables" },
  { apiId: "omen-of-dextral-erasure", group: "consumables" },
  { apiId: "omen-of-greater-exaltation", group: "consumables" },
  { apiId: "omen-of-sinistral-exaltation", group: "consumables" },
  { apiId: "omen-of-dextral-exaltation", group: "consumables" },
  { apiId: "omen-of-sinistral-annulment", group: "consumables" },
  { apiId: "omen-of-dextral-annulment", group: "consumables" },
];

const BY_ID = new Map(RITUAL_GOODS.map((row) => [row.apiId, row.group]));
const BY_NAME = new Map(
  RITUAL_GOODS.map((row) => [row.apiId.replaceAll("-", " "), row.group]),
);

export function classifyRitual(
  name: string,
  _category: string,
  apiId: string,
): RitualGroup | null {
  const id = apiId.trim().toLowerCase();
  if (BY_ID.has(id)) return BY_ID.get(id) ?? null;
  return BY_NAME.get(name.trim().toLowerCase()) ?? null;
}

export function priceChange(
  history: { price: number; time: string }[],
): { pct: number; hours: number } | null {
  if (history.length < 2) return null;
  const prev = history[history.length - 2];
  const last = history[history.length - 1];
  if (!prev || !last || prev.price === 0) return null;
  const hours = (Date.parse(last.time) - Date.parse(prev.time)) / 3_600_000;
  if (!Number.isFinite(hours) || hours <= 0) return null;
  return { pct: ((last.price - prev.price) / prev.price) * 100, hours };
}
