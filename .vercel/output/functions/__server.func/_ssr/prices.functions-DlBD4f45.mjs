import { t as createServerFn } from "./ssr.mjs";
import { t as createServerRpc } from "./createServerRpc-A6pJPYTF.mjs";
import { n as loadBoard, t as listLeagues } from "./prices.server-C6TG3tbn.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/prices.functions-DlBD4f45.js
var getLeagues_createServerFn_handler = createServerRpc({
	id: "cb6aab4e41674bacf1f991379fc22dc31cbe4fa0ce0858f05c2497e7489ce4f3",
	name: "getLeagues",
	filename: "src/lib/ritual/prices.functions.ts"
}, (opts) => getLeagues.__executeServer(opts));
var getLeagues = createServerFn({ method: "GET" }).handler(getLeagues_createServerFn_handler, async () => {
	return listLeagues();
});
var getRitualBoard_createServerFn_handler = createServerRpc({
	id: "ee3567cdd46d631e6277ffe4bb18540db9389951a1ddacfa6bbf2d64bb889697",
	name: "getRitualBoard",
	filename: "src/lib/ritual/prices.functions.ts"
}, (opts) => getRitualBoard.__executeServer(opts));
var getRitualBoard = createServerFn({ method: "GET" }).validator((data) => ({ league: data?.league?.trim() || void 0 })).handler(getRitualBoard_createServerFn_handler, async ({ data }) => {
	return loadBoard(data.league);
});
//#endregion
export { getLeagues_createServerFn_handler, getRitualBoard_createServerFn_handler };
