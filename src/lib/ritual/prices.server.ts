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
  ApiId?: string | null;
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
    url.searchParams.set("dataPoints", "7");
    url.searchParams.set("frequencyHours", "24");
    const data = await scoutGet<CategoryPage>(url.toString());
    rows.push(...(data.Items ?? []));
    if (page >= (data.Pages ?? 1)) break;
  }
  return rows;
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
  const extras = await Promise.all(
    RITUAL_GOODS.filter((good) => !present.has(good.apiId)).map((good) =>
      fetchTablet(league.value, good.apiId),
    ),
  );

  const merged = new Map<string, RitualQuote>();
  for (const raw of [...categoryRows, ...extras]) {
    if (!raw) continue;
    const quote = toQuote(raw);
    if (!quote) continue;
    const key = quote.apiId || quote.name;
    if (!merged.has(key)) merged.set(key, quote);
  }

  const divine = league.divinePrice;
  const chaosRate = league.chaosPrice;
  const items = [...merged.values()]
    .map((quote) => ({
      ...quote,
      divine:
        quote.price != null && divine != null && divine > 0 ? quote.price / divine : null,
      chaos:
        quote.price != null && chaosRate != null && chaosRate > 0
          ? quote.price / chaosRate
          : null,
    }))
    .sort((a, b) => (b.divine ?? -1) - (a.divine ?? -1));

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
