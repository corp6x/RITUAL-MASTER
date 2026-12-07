import { findTabletMod, TABLET_MODS, type TabletMod } from "./tablet-mods";

const TRADE = "https://www.pathofexile.com/api/trade2";
const UA = "OAuth ritual-ledger/1.0 (contact: ritual-ledger.local) RitualLedger";
const CACHE_MS = 90_000;
const MAX_MODS = 4;
const MAX_LISTINGS = 10;

export type TabletQuery = { id: string; min: number | null };

export type TabletListing = {
  id: string;
  name: string;
  base: string;
  ilvl: number | null;
  priceAmount: number | null;
  priceCurrency: string | null;
  mods: string[];
  indexed: string | null;
};

export type TabletSearchResult = {
  league: string;
  mods: { id: string; label: string; min: number | null; text: string }[];
  total: number;
  fetchedAt: string;
  tradeUrl: string | null;
  listings: TabletListing[];
  error: string | null;
};

type CacheEntry = { at: number; value: TabletSearchResult };
const cache = new Map<string, CacheEntry>();

type SearchResponse = {
  id?: string;
  total?: number;
  result?: string[];
  error?: { message?: string; code?: number };
};

type FetchResponse = {
  result?: RawHit[];
  error?: { message?: string };
};

type RawHit = {
  id?: string;
  listing?: {
    indexed?: string;
    price?: { amount?: number; currency?: string };
    account?: { name?: string };
  };
  item?: {
    name?: string;
    typeLine?: string;
    ilvl?: number;
    explicitMods?: string[];
    implicitMods?: string[];
  };
};

export function parseTabletQuery(raw: TabletQuery[]): { mod: TabletMod; min: number | null }[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new Error("Выбери хотя бы один модификатор");
  }
  if (raw.length > MAX_MODS) {
    throw new Error(`Не больше ${MAX_MODS} модификаторов за запрос`);
  }
  return raw.map((row) => {
    const mod = findTabletMod(row.id);
    if (!mod) throw new Error(`Неизвестный модификатор: ${row.id}`);
    let min = row.min;
    if (min != null && !Number.isFinite(min)) min = null;
    if (min != null) {
      min = Math.max(mod.floor, min);
      if (mod.cap != null) min = Math.min(mod.cap, min);
    }
    return { mod, min };
  });
}

function cacheKey(league: string, mods: { mod: TabletMod; min: number | null }[]): string {
  return `${league}|${mods.map((row) => `${row.mod.id}:${row.min ?? ""}`).join(",")}`;
}

async function trade(url: string, init?: RequestInit): Promise<Response> {
  return fetch(url, {
    ...init,
    headers: {
      Accept: "application/json",
      "User-Agent": UA,
      Origin: "https://www.pathofexile.com",
      Referer: "https://www.pathofexile.com/trade2",
      ...(init?.headers ?? {}),
    },
    signal: AbortSignal.timeout(12_000),
  });
}

function tradeUrl(league: string, searchId: string | undefined): string | null {
  if (!searchId) return null;
  return `https://www.pathofexile.com/trade2/search/poe2/${encodeURIComponent(league)}/${searchId}`;
}

export async function searchTablets(
  league: string,
  rawMods: TabletQuery[],
): Promise<TabletSearchResult> {
  const mods = parseTabletQuery(rawMods);
  const key = cacheKey(league, mods);
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.value;

  const described = mods.map((row) => ({
    id: row.mod.id,
    label: row.mod.label,
    min: row.min,
    text: row.mod.text,
  }));

  const body = {
    query: {
      status: { option: "securable" },
      type: "Ritual Tablet",
      stats: [
        {
          type: "and",
          filters: mods.map((row) => ({
            id: row.mod.stat,
            disabled: false,
            ...(row.min != null ? { value: { min: row.min } } : {}),
          })),
        },
      ],
    },
    sort: { price: "asc" },
  };

  const searchResponse = await trade(
    `${TRADE}/search/poe2/${encodeURIComponent(league)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
  );
  const searchJson = (await searchResponse.json().catch(() => ({}))) as SearchResponse;
  if (!searchResponse.ok) {
    const message =
      searchResponse.status === 403
        ? "Торговый сайт отклонил запрос с этого сервера. Моды выбраны верно, но лоты GGG отсюда не отдал."
        : searchResponse.status === 429
          ? "Лимит торгового сайта. Подожди минуту и повтори."
          : (searchJson.error?.message ?? `Торговый сайт ответил ${searchResponse.status}`);
    const failed: TabletSearchResult = {
      league,
      mods: described,
      total: 0,
      fetchedAt: new Date().toISOString(),
      tradeUrl: null,
      listings: [],
      error: message,
    };
    cache.set(key, { at: Date.now(), value: failed });
    return failed;
  }

  const ids = (searchJson.result ?? []).slice(0, MAX_LISTINGS);
  let listings: TabletListing[] = [];
  if (ids.length && searchJson.id) {
    const fetchResponse = await trade(
      `${TRADE}/fetch/${ids.join(",")}?query=${encodeURIComponent(searchJson.id)}`,
    );
    if (fetchResponse.ok) {
      const fetched = (await fetchResponse.json()) as FetchResponse;
      listings = (fetched.result ?? []).map(toListing);
    }
  }

  const result: TabletSearchResult = {
    league,
    mods: described,
    total: searchJson.total ?? ids.length,
    fetchedAt: new Date().toISOString(),
    tradeUrl: tradeUrl(league, searchJson.id),
    listings,
    error: null,
  };
  cache.set(key, { at: Date.now(), value: result });
  return result;
}

export async function searchDecodedTablets(
  league: string,
  filters: { id: string; min: number | null }[],
): Promise<TabletSearchResult> {
  const clean = filters
    .map((row) => ({ id: row.id.trim(), min: row.min }))
    .filter((row) => row.id.startsWith("explicit.") || row.id.startsWith("implicit."))
    .slice(0, MAX_MODS);
  if (clean.length === 0) {
    throw new Error("В ссылке нет модификаторов");
  }
  const described = clean.map((row) => {
    const known = TABLET_MODS.find((mod) => mod.stat === row.id);
    return {
      id: row.id,
      label: known?.label ?? row.id,
      min: row.min,
      text: known?.text ?? row.id,
    };
  });
  const key = `${league}|link|${clean.map((row) => `${row.id}:${row.min ?? ""}`).join(",")}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.value;

  const body = {
    query: {
      status: { option: "securable" },
      type: "Ritual Tablet",
      stats: [
        {
          type: "and",
          filters: clean.map((row) => ({
            id: row.id,
            disabled: false,
            ...(row.min != null ? { value: { min: row.min } } : {}),
          })),
        },
      ],
    },
    sort: { price: "asc" },
  };

  const searchResponse = await trade(`${TRADE}/search/poe2/${encodeURIComponent(league)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const searchJson = (await searchResponse.json().catch(() => ({}))) as SearchResponse;
  if (!searchResponse.ok) {
    const message =
      searchResponse.status === 403
        ? "Торговый сайт отклонил запрос с этого сервера."
        : searchResponse.status === 429
          ? "Лимит торгового сайта. Подожди минуту и повтори."
          : (searchJson.error?.message ?? `Торговый сайт ответил ${searchResponse.status}`);
    const failed: TabletSearchResult = {
      league,
      mods: described,
      total: 0,
      fetchedAt: new Date().toISOString(),
      tradeUrl: null,
      listings: [],
      error: message,
    };
    cache.set(key, { at: Date.now(), value: failed });
    return failed;
  }
  const ids = (searchJson.result ?? []).slice(0, MAX_LISTINGS);
  let listings: TabletListing[] = [];
  if (ids.length && searchJson.id) {
    const fetchResponse = await trade(
      `${TRADE}/fetch/${ids.join(",")}?query=${encodeURIComponent(searchJson.id)}`,
    );
    if (fetchResponse.ok) {
      const fetched = (await fetchResponse.json()) as FetchResponse;
      listings = (fetched.result ?? []).map(toListing);
    }
  }
  const result: TabletSearchResult = {
    league,
    mods: described,
    total: searchJson.total ?? ids.length,
    fetchedAt: new Date().toISOString(),
    tradeUrl: tradeUrl(league, searchJson.id),
    listings,
    error: null,
  };
  cache.set(key, { at: Date.now(), value: result });
  return result;
}

function toListing(hit: RawHit): TabletListing {
  const price = hit.listing?.price;
  return {
    id: hit.id ?? "",
    name: hit.item?.name || hit.item?.typeLine || "Ritual Precursor Tablet",
    base: hit.item?.typeLine || "Ritual Precursor Tablet",
    ilvl: hit.item?.ilvl ?? null,
    priceAmount: price?.amount ?? null,
    priceCurrency: price?.currency ?? null,
    mods: hit.item?.explicitMods ?? [],
    indexed: hit.listing?.indexed ?? null,
  };
}
