//#region node_modules/.nitro/vite/services/ssr/assets/tablet-search.server-C-bvenbW.js
var TABLET_MODS = [
	{
		id: "prayers",
		name: "of Prayers",
		label: "Дополнительные реролы",
		text: "Ritual Altars in Map allow rerolling Favours (1–3) additional times",
		stat: "explicit.stat_120737942",
		floor: 1,
		cap: 3
	},
	{
		id: "reroll-cost",
		name: "of the Dogma",
		label: "Дешевле рерол",
		text: "Rerolling Favours at Ritual Altars in Map costs (20–30)% reduced Tribute",
		stat: "explicit.stat_2282052746",
		floor: 20,
		cap: null
	},
	{
		id: "defer-cost",
		name: "of Devotion",
		label: "Дешевле отложить",
		text: "Deferring Favours at Ritual Altars in Map costs (20–30)% reduced Tribute",
		stat: "explicit.stat_1345835998",
		floor: 20,
		cap: null
	},
	{
		id: "omens",
		name: "of Omens",
		label: "Шанс оменов",
		text: "Ritual Favours in Map have (35–70)% increased chance to be Omens",
		stat: "explicit.stat_4219853180",
		floor: 35,
		cap: null
	},
	{
		id: "free-reroll",
		name: "of the Occult",
		label: "Бесплатный рерол",
		text: "Favours Rerolled at Ritual Altars in Map have (3–6)% chance to cost no Tribute",
		stat: "explicit.stat_937291386",
		floor: 3,
		cap: null
	},
	{
		id: "tribute",
		name: "of Sacrifice",
		label: "Больше дани",
		text: "Monsters Sacrificed at Ritual Altars in Map grant (18–30)% increased Tribute",
		stat: "explicit.stat_159726667",
		floor: 18,
		cap: null
	},
	{
		id: "extra-mods",
		name: "of Undertaking",
		label: "Доп. модификаторы карты",
		text: "Map has (1–2) additional random Modifiers",
		stat: "explicit.stat_588512487",
		floor: 1,
		cap: 2
	},
	{
		id: "rares",
		name: "Brimming",
		label: "Редкие монстры",
		text: "Map has (25–35)% increased number of Rare Monsters",
		stat: "explicit.stat_3793155082",
		floor: 25,
		cap: null
	}
];
function findTabletMod(id) {
	return TABLET_MODS.find((mod) => mod.id === id);
}
var TRADE = "https://www.pathofexile.com/api/trade2";
var UA = "OAuth ritual-ledger/1.0 (contact: ritual-ledger.local) RitualLedger";
var CACHE_MS = 9e4;
var MAX_MODS = 4;
var MAX_LISTINGS = 10;
var cache = /* @__PURE__ */ new Map();
function parseTabletQuery(raw) {
	if (!Array.isArray(raw) || raw.length === 0) throw new Error("Выбери хотя бы один модификатор");
	if (raw.length > MAX_MODS) throw new Error(`Не больше ${MAX_MODS} модификаторов за запрос`);
	return raw.map((row) => {
		const mod = findTabletMod(row.id);
		if (!mod) throw new Error(`Неизвестный модификатор: ${row.id}`);
		let min = row.min;
		if (min != null && !Number.isFinite(min)) min = null;
		if (min != null) {
			min = Math.max(mod.floor, min);
			if (mod.cap != null) min = Math.min(mod.cap, min);
		}
		return {
			mod,
			min
		};
	});
}
function cacheKey(league, mods) {
	return `${league}|${mods.map((row) => `${row.mod.id}:${row.min ?? ""}`).join(",")}`;
}
async function trade(url, init) {
	return fetch(url, {
		...init,
		headers: {
			Accept: "application/json",
			"User-Agent": UA,
			Origin: "https://www.pathofexile.com",
			Referer: "https://www.pathofexile.com/trade2",
			...init?.headers ?? {}
		},
		signal: AbortSignal.timeout(12e3)
	});
}
function tradeUrl(league, searchId) {
	if (!searchId) return null;
	return `https://www.pathofexile.com/trade2/search/poe2/${encodeURIComponent(league)}/${searchId}`;
}
async function searchTablets(league, rawMods) {
	const mods = parseTabletQuery(rawMods);
	const key = cacheKey(league, mods);
	const hit = cache.get(key);
	if (hit && Date.now() - hit.at < CACHE_MS) return hit.value;
	const described = mods.map((row) => ({
		id: row.mod.id,
		label: row.mod.label,
		min: row.min,
		text: row.mod.text
	}));
	const body = {
		query: {
			status: { option: "securable" },
			type: "Ritual Precursor Tablet",
			stats: [{
				type: "and",
				filters: mods.map((row) => ({
					id: row.mod.stat,
					disabled: false,
					...row.min != null ? { value: { min: row.min } } : {}
				}))
			}]
		},
		sort: { price: "asc" }
	};
	const searchResponse = await trade(`${TRADE}/search/poe2/${encodeURIComponent(league)}`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body)
	});
	const searchJson = await searchResponse.json().catch(() => ({}));
	if (!searchResponse.ok) {
		const message = searchResponse.status === 403 ? "Торговый сайт отклонил запрос с этого сервера. Моды выбраны верно, но лоты GGG отсюда не отдал." : searchResponse.status === 429 ? "Лимит торгового сайта. Подожди минуту и повтори." : searchJson.error?.message ?? `Торговый сайт ответил ${searchResponse.status}`;
		const failed = {
			league,
			mods: described,
			total: 0,
			fetchedAt: (/* @__PURE__ */ new Date()).toISOString(),
			tradeUrl: null,
			listings: [],
			error: message
		};
		cache.set(key, {
			at: Date.now(),
			value: failed
		});
		return failed;
	}
	const ids = (searchJson.result ?? []).slice(0, MAX_LISTINGS);
	let listings = [];
	if (ids.length && searchJson.id) {
		const fetchResponse = await trade(`${TRADE}/fetch/${ids.join(",")}?query=${encodeURIComponent(searchJson.id)}`);
		if (fetchResponse.ok) listings = ((await fetchResponse.json()).result ?? []).map(toListing);
	}
	const result = {
		league,
		mods: described,
		total: searchJson.total ?? ids.length,
		fetchedAt: (/* @__PURE__ */ new Date()).toISOString(),
		tradeUrl: tradeUrl(league, searchJson.id),
		listings,
		error: null
	};
	cache.set(key, {
		at: Date.now(),
		value: result
	});
	return result;
}
function toListing(hit) {
	const price = hit.listing?.price;
	return {
		id: hit.id ?? "",
		name: hit.item?.name || hit.item?.typeLine || "Ritual Precursor Tablet",
		base: hit.item?.typeLine || "Ritual Precursor Tablet",
		ilvl: hit.item?.ilvl ?? null,
		priceAmount: price?.amount ?? null,
		priceCurrency: price?.currency ?? null,
		mods: hit.item?.explicitMods ?? [],
		indexed: hit.listing?.indexed ?? null
	};
}
//#endregion
export { searchTablets as n, TABLET_MODS as t };
