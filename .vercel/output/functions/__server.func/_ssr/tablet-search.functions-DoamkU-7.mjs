import { t as createServerFn } from "./ssr.mjs";
import { t as createServerRpc } from "./createServerRpc-A6pJPYTF.mjs";
import { n as searchTablets } from "./tablet-search.server-C-bvenbW.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/tablet-search.functions-DoamkU-7.js
var searchRitualTablets_createServerFn_handler = createServerRpc({
	id: "48787b47695a1fb8ba8bef368f711c82e0ecc02433a4daafa82490fac601f943",
	name: "searchRitualTablets",
	filename: "src/lib/ritual/tablet-search.functions.ts"
}, (opts) => searchRitualTablets.__executeServer(opts));
var searchRitualTablets = createServerFn({ method: "POST" }).validator((data) => {
	const league = data?.league?.trim();
	if (!league) throw new Error("Нужна лига");
	return {
		league,
		mods: (data.mods ?? []).map((mod) => ({
			id: String(mod.id ?? ""),
			min: mod.min == null ? null : Number(mod.min)
		}))
	};
}).handler(searchRitualTablets_createServerFn_handler, async ({ data }) => {
	return searchTablets(data.league, data.mods);
});
//#endregion
export { searchRitualTablets_createServerFn_handler };
