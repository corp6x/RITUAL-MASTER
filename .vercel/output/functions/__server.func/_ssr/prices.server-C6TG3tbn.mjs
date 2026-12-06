//#region node_modules/.nitro/vite/services/ssr/assets/prices.server-C6TG3tbn.js
/**
* Tradeable goods that the Ritual page actually awards.
* Source: https://poe2db.tw/us/Ritual (Ritual Item, Ritual Unique).
* Quest turn-ins, atlas books and non-ritual currency tagged "ritual" are excluded.
*/
var RITUAL_GOODS = [
	{
		apiId: "omen-of-refreshment",
		group: "consumables"
	},
	{
		apiId: "omen-of-resurgence",
		group: "consumables"
	},
	{
		apiId: "omen-of-amelioration",
		group: "consumables"
	},
	{
		apiId: "omen-of-whittling",
		group: "consumables"
	},
	{
		apiId: "omen-of-sinistral-erasure",
		group: "consumables"
	},
	{
		apiId: "omen-of-dextral-erasure",
		group: "consumables"
	},
	{
		apiId: "omen-of-sinistral-alchemy",
		group: "consumables"
	},
	{
		apiId: "omen-of-dextral-alchemy",
		group: "consumables"
	},
	{
		apiId: "omen-of-sinistral-coronation",
		group: "consumables"
	},
	{
		apiId: "omen-of-dextral-coronation",
		group: "consumables"
	},
	{
		apiId: "omen-of-greater-exaltation",
		group: "consumables"
	},
	{
		apiId: "omen-of-sinistral-exaltation",
		group: "consumables"
	},
	{
		apiId: "omen-of-dextral-exaltation",
		group: "consumables"
	},
	{
		apiId: "omen-of-greater-annulment",
		group: "consumables"
	},
	{
		apiId: "omen-of-sinistral-annulment",
		group: "consumables"
	},
	{
		apiId: "omen-of-dextral-annulment",
		group: "consumables"
	},
	{
		apiId: "call-of-the-shadows",
		group: "items"
	},
	{
		apiId: "head-of-the-king",
		group: "items"
	},
	{
		apiId: "ritual-precursor-tablet",
		group: "tablets"
	}
];
var BY_ID = new Map(RITUAL_GOODS.map((row) => [row.apiId, row.group]));
var BY_NAME = new Map(RITUAL_GOODS.map((row) => [row.apiId.replaceAll("-", " "), row.group]));
function classifyRitual(name, _category, apiId) {
	const id = apiId.trim().toLowerCase();
	if (BY_ID.has(id)) return BY_ID.get(id) ?? null;
	const normalized = name.trim().toLowerCase();
	if (normalized === "ritual tablet" || normalized === "ritual precursor tablet") return "tablets";
	return BY_NAME.get(normalized) ?? null;
}
function changePct(history) {
	if (history.length < 2) return null;
	const prev = history[history.length - 2]?.price;
	const last = history[history.length - 1]?.price;
	if (prev == null || last == null || prev === 0) return null;
	return (last - prev) / prev * 100;
}
var SCOUT = "https://api.poe2scout.com";
var REALM = "poe2";
var UA = "RitualLedger/1.0 (fan-made ritual price mirror; source api.poe2scout.com)";
var BOARD_TTL_MS = 9e4;
var LEAGUE_TTL_MS = 3e5;
var NOTE = "Currency-exchange aggregates from poe2scout, in the league's base currency (Exalted Orb). Not trade-site asking prices. Ritual tablets often have no single exchange price.";
var leagueCache = { entry: null };
var boardCache = /* @__PURE__ */ new Map();
function num(value) {
	if (value == null || value === "") return null;
	const n = typeof value === "number" ? value : Number(value);
	return Number.isFinite(n) ? n : null;
}
async function scoutGet(url) {
	const response = await fetch(url, {
		headers: {
			Accept: "application/json",
			"User-Agent": UA
		},
		signal: AbortSignal.timeout(12e3)
	});
	if (!response.ok) {
		const detail = (await response.text()).slice(0, 180);
		throw new Error(`poe2scout ${response.status} ${detail}`.trim());
	}
	return await response.json();
}
function toQuote(raw) {
	const name = raw.Text?.trim() ?? "";
	const apiId = raw.ApiId?.trim() ?? "";
	const category = raw.CategoryApiId?.trim() ?? "";
	const group = classifyRitual(name, category, apiId);
	if (!group || !name) return null;
	const history = (raw.PriceLogs ?? []).map((log) => {
		if (!log) return null;
		const price = num(log.Price);
		if (price == null || !log.Time) return null;
		return {
			time: log.Time,
			price,
			quantity: num(log.Quantity)
		};
	}).filter((sample) => sample != null);
	const price = num(raw.CurrentPrice);
	return {
		id: num(raw.ItemId) ?? num(raw.CurrencyItemId) ?? 0,
		apiId,
		name,
		group,
		category,
		price,
		divine: null,
		quantity: num(raw.CurrentQuantity),
		icon: raw.IconUrl ?? null,
		priced: price != null,
		changePct: changePct(history),
		history
	};
}
async function listLeagues() {
	const now = Date.now();
	let leagues = leagueCache.entry?.value;
	if (!leagues || now - leagueCache.entry.at > LEAGUE_TTL_MS) {
		leagues = (await scoutGet(`${SCOUT}/${REALM}/Leagues`)).filter((league) => league.Value).map((league) => ({
			value: league.Value,
			shortName: league.ShortName ?? league.Value,
			current: Boolean(league.IsCurrent),
			divinePrice: num(league.DivinePrice),
			baseCurrency: league.BaseCurrencyText || "Exalted Orb"
		}));
		leagueCache.entry = {
			at: now,
			value: leagues
		};
	}
	return {
		realm: REALM,
		defaultLeague: leagues.find((league) => league.current && !league.value.startsWith("HC "))?.value ?? leagues.find((league) => league.current)?.value ?? leagues[0]?.value ?? "Standard",
		leagues
	};
}
async function fetchRitualCategory(league) {
	const rows = [];
	for (let page = 1; page <= 6; page += 1) {
		const url = new URL(`${SCOUT}/${REALM}/Leagues/${encodeURIComponent(league)}/Currencies/ByCategory`);
		url.searchParams.set("category", "ritual");
		url.searchParams.set("page", String(page));
		url.searchParams.set("perPage", "100");
		url.searchParams.set("dataPoints", "7");
		url.searchParams.set("frequencyHours", "24");
		const data = await scoutGet(url.toString());
		rows.push(...data.Items ?? []);
		if (page >= (data.Pages ?? 1)) break;
	}
	return rows;
}
async function fetchTablet(league, apiId) {
	const url = `${SCOUT}/${REALM}/Leagues/${encodeURIComponent(league)}/Currencies/${encodeURIComponent(apiId)}`;
	try {
		return await scoutGet(url);
	} catch {
		return null;
	}
}
async function loadBoard(leagueName) {
	const leagueList = await listLeagues();
	const requested = leagueName?.trim();
	const known = requested ? leagueList.leagues.find((league) => league.value.toLowerCase() === requested.toLowerCase() || league.shortName.toLowerCase() === requested.toLowerCase()) : void 0;
	if (requested && !known) throw new Error(`Unknown league: ${requested}`);
	const league = known ?? leagueList.leagues.find((row) => row.value === leagueList.defaultLeague);
	if (!league) throw new Error("poe2scout returned no leagues");
	const cached = boardCache.get(league.value);
	if (cached && Date.now() - cached.at < BOARD_TTL_MS) return cached.value;
	const categoryRows = await fetchRitualCategory(league.value);
	const present = new Set(categoryRows.map((row) => row.ApiId?.trim().toLowerCase()).filter((id) => Boolean(id)));
	const extras = await Promise.all(RITUAL_GOODS.filter((good) => !present.has(good.apiId)).map((good) => fetchTablet(league.value, good.apiId)));
	const merged = /* @__PURE__ */ new Map();
	for (const raw of [...categoryRows, ...extras]) {
		if (!raw) continue;
		const quote = toQuote(raw);
		if (!quote) continue;
		const key = quote.apiId || quote.name;
		if (!merged.has(key)) merged.set(key, quote);
	}
	const divine = league.divinePrice;
	const items = [...merged.values()].map((quote) => ({
		...quote,
		divine: quote.price != null && divine != null && divine > 0 ? quote.price / divine : null
	})).sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
	const counts = {
		items: 0,
		consumables: 0,
		tablets: 0
	};
	let newestSampleAt = null;
	for (const item of items) {
		counts[item.group] += 1;
		const last = item.history[item.history.length - 1]?.time ?? null;
		if (last && (!newestSampleAt || last > newestSampleAt)) newestSampleAt = last;
	}
	const board = {
		source: "poe2scout",
		realm: REALM,
		league: league.value,
		fetchedAt: (/* @__PURE__ */ new Date()).toISOString(),
		newestSampleAt,
		numeraire: league.baseCurrency,
		divinePrice: divine,
		note: NOTE,
		counts,
		items
	};
	boardCache.set(league.value, {
		at: Date.now(),
		value: board
	});
	return board;
}
function sliceBoard(board, group, query) {
	const q = query.trim().toLowerCase();
	const items = board.items.filter((item) => {
		if (group !== "all" && item.group !== group) return false;
		if (!q) return true;
		return item.name.toLowerCase().includes(q) || item.apiId.toLowerCase().includes(q);
	});
	return {
		...board,
		items
	};
}
//#endregion
export { loadBoard as n, sliceBoard as r, listLeagues as t };
