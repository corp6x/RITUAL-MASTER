import { CATALOG, UNIQUE_CATEGORIES, type CatalogRow } from "./catalog";
import { classifyRitual, priceChange, RITUAL_GOODS } from "./classify";
import type {
  LeagueInfo,
  LeagueList,
  PriceSample,
  RitualBoard,
  RitualGroup,
  RitualQuote,
} from "./types";

const SCOUT = "https://api.poe2scout.com";
const REALM = "poe2";
const UA =
  "RitualLedger/1.0 (fan-made ritual price mirror; source api.poe2scout.com)";
const BOARD_TTL_MS = 5 * 60_000;
const LEAGUE_TTL_MS = 5 * 60_000;

const NOTE =
  "Цены биржи poe2scout. Процент — к предыдущему срезу, он приходит примерно раз в 6 часов. Обновление чаще 5 минут новых точек не даёт.";

type CacheEntry<T> = { at: number; value: T };
const leagueCache: { entry: CacheEntry<LeagueInfo[]> | null } = { entry: null };
const boardCache = new Map<string, CacheEntry<RitualBoard>>();

type ScoutLeague = {
  Value?: string;
  ShortName?: string;
  IsCurrent?: boolean;
  DivinePrice?: number | string | null;
  ChaosDivinePrice?: number | string | null;
  BaseCurrencyText?: string;
};

type ScoutLog = {
  Price?: number | string | null;
  Time?: string;
  Quantity?: number | string | null;
};

type ScoutCurrency = {
  ItemId?: number | string;
  CurrencyItemId?: number | string;
  UniqueItemId?: number | string;
  ApiId?: string | null;
  Name?: string | null;
  Text?: string;
  CategoryApiId?: string;
  IconUrl?: string | null;
  CurrentPrice?: number | string | null;
  CurrentQuantity?: number | string | null;
  PriceLogs?: ScoutLog[] | null;
};

type CategoryPage = {
  CurrentPage?: number;
  Pages?: number;
  Total?: number;
  Items?: ScoutCurrency[];
};

function chaosInExalted(divine: number | null, chaosPerDivine: number | null): number | null {
  if (divine == null || chaosPerDivine == null || chaosPerDivine <= 0) return null;
  return divine / chaosPerDivine;
}

function num(value: number | string | null | undefined): number | null {
  if (value == null || value === "") return null;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

async function scoutGet<T>(url: string): Promise<T> {
  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
      "User-Agent": UA,
    },
    signal: AbortSignal.timeout(12_000),
  });
  if (!response.ok) {
    const detail = (await response.text()).slice(0, 180);
    throw new Error(`poe2scout ${response.status} ${detail}`.trim());
  }
  return (await response.json()) as T;
}

function cleanTime(raw: string): string {
  return raw.replace(/(\.\d{3})\d+/, "$1");
}

function toQuote(raw: ScoutCurrency): RitualQuote | null {
  const name = raw.Text?.trim() ?? "";
  const apiId = raw.ApiId?.trim() ?? "";
  const category = raw.CategoryApiId?.trim() ?? "";
  const group = classifyRitual(name, category, apiId);
  if (!group || !name) return null;
  const history: PriceSample[] = (raw.PriceLogs ?? [])
    .map((log) => {
      if (!log) return null;
      const price = num(log.Price);
      if (price == null || !log.Time) return null;
      return { time: cleanTime(log.Time), price, quantity: num(log.Quantity) };
    })
    .filter((sample): sample is PriceSample => sample != null)
    .sort((a, b) => a.time.localeCompare(b.time));
  const price = num(raw.CurrentPrice);
  const change = priceChange(history);
  return {
    id: num(raw.ItemId) ?? num(raw.CurrencyItemId) ?? 0,
    apiId,
    name,
    group,
    section: "omens",
    boss: null,
    note: null,
    category,
    price,
    divine: null,
    chaos: null,
    quantity: num(raw.CurrentQuantity),
    icon: raw.IconUrl ?? null,
    priced: price != null,
    changePct: change?.pct ?? null,
    changeHours: change?.hours ?? null,
    history,
  };
}

export async function listLeagues(): Promise<LeagueList> {
  const now = Date.now();
  let leagues = leagueCache.entry?.value;
  if (!leagues || now - leagueCache.entry!.at > LEAGUE_TTL_MS) {
    const raw = await scoutGet<ScoutLeague[]>(`${SCOUT}/${REALM}/Leagues`);
    leagues = raw
      .filter((league) => league.Value)
      .map((league) => ({
        value: league.Value!,
        shortName: league.ShortName ?? league.Value!,
        current: Boolean(league.IsCurrent),
        divinePrice: num(league.DivinePrice),
        chaosPrice: chaosInExalted(num(league.DivinePrice), num(league.ChaosDivinePrice)),
        baseCurrency: league.BaseCurrencyText || "Exalted Orb",
      }));
    leagueCache.entry = { at: now, value: leagues };
  }
  const defaultLeague =
    leagues.find((league) => league.current && !league.value.startsWith("HC "))
      ?.value ??
    leagues.find((league) => league.current)?.value ??
    leagues[0]?.value ??
    "Standard";
  return { realm: REALM, defaultLeague, leagues };
}

async function fetchRitualCategory(league: string): Promise<ScoutCurrency[]> {
  const rows: ScoutCurrency[] = [];
  for (let page = 1; page <= 6; page += 1) {
    const url = new URL(
      `${SCOUT}/${REALM}/Leagues/${encodeURIComponent(league)}/Currencies/ByCategory`,
    );
    url.searchParams.set("category", "ritual");
    url.searchParams.set("page", String(page));
    url.searchParams.set("perPage", "100");
    url.searchParams.set("dataPoints", "8");
    url.searchParams.set("frequencyHours", "6");
    const data = await scoutGet<CategoryPage>(url.toString());
    rows.push(...(data.Items ?? []));
    if (page >= (data.Pages ?? 1)) break;
  }
  return rows;
}

async function fetchUniqueCategory(league: string, category: string): Promise<ScoutCurrency[]> {
  const rows: ScoutCurrency[] = [];
  for (let page = 1; page <= 4; page += 1) {
    const url = new URL(
      `${SCOUT}/${REALM}/Leagues/${encodeURIComponent(league)}/Uniques/ByCategory`,
    );
    url.searchParams.set("category", category);
    url.searchParams.set("page", String(page));
    url.searchParams.set("perPage", "100");
    url.searchParams.set("dataPoints", "8");
    url.searchParams.set("frequencyHours", "6");
    const data = await scoutGet<CategoryPage>(url.toString());
    rows.push(...(data.Items ?? []));
    if (page >= (data.Pages ?? 1)) break;
  }
  return rows;
}

function historyOf(raw: ScoutCurrency): PriceSample[] {
  return (raw.PriceLogs ?? [])
    .map((log) => {
      if (!log) return null;
      const price = num(log.Price);
      if (price == null || !log.Time) return null;
      return { time: cleanTime(log.Time), price, quantity: num(log.Quantity) };
    })
    .filter((sample): sample is PriceSample => sample != null)
    .sort((a, b) => a.time.localeCompare(b.time));
}

function quoteFromRaw(raw: ScoutCurrency, row: CatalogRow): RitualQuote {
  const history = historyOf(raw);
  const price = num(raw.CurrentPrice);
  const change = priceChange(history);
  const name = row.section === "uniques" ? row.name : raw.Text?.trim() || row.name;
  return {
    id: num(raw.ItemId) ?? num(raw.UniqueItemId) ?? num(raw.CurrencyItemId) ?? 0,
    apiId: raw.ApiId?.trim() || row.apiId || name,
    name,
    group: row.section === "omens" ? "consumables" : "items",
    section: row.section,
    boss: row.boss ?? null,
    note: row.note ?? null,
    category: raw.CategoryApiId?.trim() || row.uniqueCategory || "",
    price,
    divine: null,
    chaos: null,
    quantity: num(raw.CurrentQuantity),
    icon: raw.IconUrl ?? null,
    priced: price != null,
    changePct: change?.pct ?? null,
    changeHours: change?.hours ?? null,
    history,
  };
}

function emptyQuote(row: CatalogRow): RitualQuote {
  return {
    id: 0,
    apiId: row.apiId || row.name,
    name: row.name,
    group: row.section === "omens" ? "consumables" : "items",
    section: row.section,
    boss: row.boss ?? null,
    note: row.note ?? null,
    category: row.uniqueCategory || "",
    price: null,
    divine: null,
    chaos: null,
    quantity: null,
    icon: null,
    priced: false,
    changePct: null,
    changeHours: null,
    history: [],
  };
}

async function fetchTablet(league: string, apiId: string): Promise<ScoutCurrency | null> {
  const url = `${SCOUT}/${REALM}/Leagues/${encodeURIComponent(league)}/Currencies/${encodeURIComponent(apiId)}`;
  try {
    return await scoutGet<ScoutCurrency>(url);
  } catch {
    return null;
  }
}

export async function loadBoard(leagueName?: string): Promise<RitualBoard> {
  const leagueList = await listLeagues();
  const requested = leagueName?.trim();
  const known = requested
    ? leagueList.leagues.find(
        (league) =>
          league.value.toLowerCase() === requested.toLowerCase() ||
          league.shortName.toLowerCase() === requested.toLowerCase(),
      )
    : undefined;
  if (requested && !known) {
    throw new Error(`Unknown league: ${requested}`);
  }
  const league = known ?? leagueList.leagues.find((row) => row.value === leagueList.defaultLeague);
  if (!league) throw new Error("poe2scout returned no leagues");

  const cached = boardCache.get(league.value);
  if (cached && Date.now() - cached.at < BOARD_TTL_MS) return cached.value;

  const categoryRows = await fetchRitualCategory(league.value);
  const present = new Set(
    categoryRows
      .map((row) => row.ApiId?.trim().toLowerCase())
      .filter((id): id is string => Boolean(id)),
  );
  const keyIds = CATALOG.filter((row) => row.section === "keys" && row.apiId).map(
    (row) => row.apiId as string,
  );
  const extras = await Promise.all(
    [...RITUAL_GOODS.map((good) => good.apiId), ...keyIds]
      .filter((apiId, index, all) => all.indexOf(apiId) === index && !present.has(apiId))
      .map((apiId) => fetchTablet(league.value, apiId)),
  );
  const uniqueRows = (
    await Promise.all(
      UNIQUE_CATEGORIES.map((category) => fetchUniqueCategory(league.value, category)),
    )
  ).flat();

  const byApi = new Map<string, ScoutCurrency>();
  const byName = new Map<string, ScoutCurrency>();
  for (const raw of [...categoryRows, ...extras, ...uniqueRows]) {
    if (!raw) continue;
    const apiId = raw.ApiId?.trim().toLowerCase();
    if (apiId) byApi.set(apiId, raw);
    const name = (raw.Name || raw.Text || "").trim().toLowerCase();
    if (name && !byName.has(name)) byName.set(name, raw);
  }

  const divine = league.divinePrice;
  const chaosRate = league.chaosPrice;
  const rows = [
    ...CATALOG,
    {
      section: "bench" as const,
      apiId: "omen-of-chance",
      name: "Omen of Chance",
    },
  ];
  const items = rows.map((row) => {
    const raw =
      (row.apiId ? byApi.get(row.apiId) : undefined) ?? byName.get(row.name.toLowerCase());
    const quote = raw ? quoteFromRaw(raw, row) : emptyQuote(row);
    return {
      ...quote,
      divine:
        quote.price != null && divine != null && divine > 0 ? quote.price / divine : null,
      chaos:
        quote.price != null && chaosRate != null && chaosRate > 0
          ? quote.price / chaosRate
          : null,
    };
  });

  const counts: Record<RitualGroup, number> = {
    items: 0,
    consumables: 0,
    tablets: 0,
  };
  let newestSampleAt: string | null = null;
  for (const item of items) {
    counts[item.group] += 1;
    const last = item.history[item.history.length - 1]?.time ?? null;
    if (last && (!newestSampleAt || last > newestSampleAt)) newestSampleAt = last;
  }

  const board: RitualBoard = {
    source: "poe2scout",
    realm: REALM,
    league: league.value,
    fetchedAt: new Date().toISOString(),
    newestSampleAt,
    numeraire: league.baseCurrency,
    divinePrice: divine,
    chaosPrice: chaosRate,
    note: NOTE,
    counts,
    items,
  };
  boardCache.set(league.value, { at: Date.now(), value: board });
  return board;
}

export function sliceBoard(
  board: RitualBoard,
  group: RitualGroup | "all",
  query: string,
): RitualBoard {
  const q = query.trim().toLowerCase();
  const items = board.items.filter((item) => {
    if (group !== "all" && item.group !== group) return false;
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) || item.apiId.toLowerCase().includes(q)
    );
  });
  return { ...board, items };
}
