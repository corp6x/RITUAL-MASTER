import { i as __toESM } from "../_runtime.mjs";
import { J as require_react, W as isRedirect, b as useRouter, x as require_jsx_runtime, y as useNavigate } from "../_libs/@tanstack/react-router+[...].mjs";
import { t as createServerFn } from "./ssr.mjs";
import { t as TABLET_MODS } from "./tablet-search.server-C-bvenbW.mjs";
import { a as FlaskConical, i as Gem, n as Tablet, o as Copy, r as Search } from "../_libs/lucide-react.mjs";
import { n as Route$3, r as createSsrRpc } from "./router-BFiNPyAw.mjs";
import { a as CartesianGrid, i as Line, n as YAxis, o as ResponsiveContainer, r as XAxis, s as Tooltip, t as LineChart } from "../_libs/recharts+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-B_yThtdY.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function useServerFn(serverFn) {
	const router = useRouter();
	return import_react.useCallback(async (...args) => {
		try {
			const res = await serverFn(...args);
			if (isRedirect(res)) throw res;
			return res;
		} catch (err) {
			if (isRedirect(err)) {
				err.options._fromLocation = router.stores.location.get();
				return router.navigate(router.resolveRedirect(err).options);
			}
			throw err;
		}
	}, [router, serverFn]);
}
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
}).handler(createSsrRpc("48787b47695a1fb8ba8bef368f711c82e0ecc02433a4daafa82490fac601f943"));
function TabletSearch({ league }) {
	const runSearch = useServerFn(searchRitualTablets);
	const [picked, setPicked] = (0, import_react.useState)(["prayers"]);
	const [rerolls, setRerolls] = (0, import_react.useState)(1);
	const [pending, setPending] = (0, import_react.useState)(false);
	const [result, setResult] = (0, import_react.useState)(null);
	const [failure, setFailure] = (0, import_react.useState)(null);
	function toggle(id) {
		setPicked((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id].slice(0, 4));
	}
	async function search() {
		setPending(true);
		setFailure(null);
		try {
			const next = await runSearch({ data: {
				league,
				mods: picked.map((id) => ({
					id,
					min: id === "prayers" ? rerolls : null
				}))
			} });
			setResult(next);
		} catch (error) {
			setFailure(error instanceof Error ? error.message : "Поиск не прошёл");
		} finally {
			setPending(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "rounded-md border border-line bg-surface p-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col gap-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "font-serif text-lg text-fg",
					children: "Таблички по модам"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-pretty text-muted",
					children: "Роллы есть только у лотов, не у биржи. Дополнительные реролы — суффикс of Prayers, от 1 до 3. Можно сложить до четырёх модов."
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-3 flex gap-2 overflow-x-auto pb-1",
				children: TABLET_MODS.map((mod) => {
					const on = picked.includes(mod.id);
					return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => toggle(mod.id),
						className: "h-11 shrink-0 rounded-md border px-3 text-sm font-semibold " + (on ? "border-accent bg-accent text-accent-fg" : "border-line bg-bg text-fg"),
						children: mod.label
					}, mod.id);
				})
			}),
			picked.includes("prayers") ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-3 flex items-center gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-sm text-muted",
					children: "Минимум реролов"
				}), [
					1,
					2,
					3
				].map((value) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => setRerolls(value),
					className: "h-11 w-11 rounded-md border font-semibold tabular-nums " + (rerolls === value ? "border-accent bg-accent text-accent-fg" : "border-line bg-bg text-fg"),
					children: [value, "+"]
				}, value))]
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-3 flex flex-col gap-3 sm:flex-row sm:items-center",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					disabled: pending || picked.length === 0,
					onClick: () => void search(),
					className: "inline-flex h-11 items-center justify-center rounded-md bg-accent px-4 font-semibold text-accent-fg disabled:opacity-50",
					children: pending ? "Ищу лоты…" : "Искать лоты"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-muted",
					children: picked.map((id) => TABLET_MODS.find((mod) => mod.id === id)?.text).filter(Boolean).join(" · ")
				})]
			}),
			failure ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-3 text-sm text-accent",
				children: failure
			}) : null,
			result?.error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-3 text-sm text-pretty text-accent",
				children: result.error
			}) : null,
			result && !result.error ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-baseline justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-sm text-muted",
						children: [
							result.total,
							" лотов · ",
							result.league
						]
					}), result.tradeUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
						href: result.tradeUrl,
						target: "_blank",
						rel: "noreferrer",
						className: "text-sm font-semibold text-accent",
						children: "Открыть поиск на trade"
					}) : null]
				}), result.listings.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-3 text-sm text-muted",
					children: "По этим модам сейчас нет лотов."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
					className: "mt-3 divide-y divide-line rounded-md border border-line",
					children: result.listings.map((listing) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "px-3 py-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-baseline justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "min-w-0 truncate font-semibold text-fg",
								children: [listing.name, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-normal text-muted",
									children: listing.ilvl != null ? ` · ilvl ${listing.ilvl}` : ""
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "shrink-0 font-semibold text-fg tabular-nums",
								children: listing.priceAmount != null ? `${listing.priceAmount} ${listing.priceCurrency}` : "без цены"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
							className: "mt-1 text-sm text-muted",
							children: listing.mods.map((mod) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: mod }, mod))
						})]
					}, listing.id))
				})]
			}) : null
		]
	});
}
var GROUPS = [
	{
		id: "all",
		label: "Всё",
		hint: "Три группы сразу"
	},
	{
		id: "items",
		label: "Ключи",
		hint: "Call of the Shadows и Head of the King"
	},
	{
		id: "consumables",
		label: "Омены",
		hint: "Покупка за дань"
	},
	{
		id: "tablets",
		label: "Таблички",
		hint: "Ritual Precursor Tablet"
	}
];
function formatPrice(value, digits) {
	if (value == null || !Number.isFinite(value)) return "—";
	const abs = Math.abs(value);
	const maximumFractionDigits = digits ?? (abs >= 100 ? 1 : abs >= 1 ? 2 : 4);
	return new Intl.NumberFormat("ru-RU", { maximumFractionDigits }).format(value);
}
function formatWhen(iso) {
	if (!iso) return "нет среза";
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) return iso;
	return new Intl.DateTimeFormat("ru-RU", {
		day: "2-digit",
		month: "short",
		hour: "2-digit",
		minute: "2-digit"
	}).format(date);
}
function endpoint(league, group, q) {
	const params = new URLSearchParams();
	params.set("league", league);
	if (group !== "all") params.set("group", group);
	if (q.trim()) params.set("q", q.trim());
	return `/api/ritual?${params.toString()}`;
}
function RitualBoardView({ board, leagues, group, query }) {
	const navigate = useNavigate();
	const [selectedId, setSelectedId] = (0, import_react.useState)(null);
	const [copied, setCopied] = (0, import_react.useState)(false);
	const [draft, setDraft] = (0, import_react.useState)(query);
	const visible = board.items.filter((item) => {
		if (group !== "all" && item.group !== group) return false;
		const q = query.trim().toLowerCase();
		if (!q) return true;
		return item.name.toLowerCase().includes(q) || item.apiId.toLowerCase().includes(q);
	});
	const selected = visible.find((item) => item.apiId === selectedId) ?? visible[0] ?? null;
	const path = endpoint(board.league, group, query);
	function push(next) {
		navigate({
			to: "/",
			search: {
				league: next.league ?? board.league,
				group: next.group ?? group,
				q: next.q ?? query
			}
		});
	}
	async function copyPath() {
		try {
			await navigator.clipboard.writeText(path);
			setCopied(true);
			window.setTimeout(() => setCopied(false), 1400);
		} catch {
			setCopied(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
		className: "mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "flex flex-col gap-4 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "max-w-xl",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-semibold tracking-widest text-accent uppercase",
							children: "Path of Exile 2"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "mt-1 font-serif text-4xl font-semibold text-balance text-fg",
							children: "Ритуал"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-2 text-pretty text-muted",
							children: "Своё API только на то, что падает в ритуале и меняется между игроками: омены, ключи и ритуальную табличку."
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "flex min-w-52 flex-col gap-1 text-sm text-muted",
					children: ["Лига", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
						className: "h-11 rounded-md border border-line bg-surface px-3 text-fg",
						value: board.league,
						onChange: (event) => push({
							league: event.target.value,
							q: ""
						}),
						children: leagues.map((league) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
							value: league.value,
							children: [league.value, league.current ? " · сейчас" : ""]
						}, league.value))
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "grid gap-3 sm:grid-cols-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Божественная",
						value: formatPrice(board.divinePrice, 1),
						unit: board.numeraire
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Позиций",
						value: String(board.items.length),
						unit: "в трёх группах"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Последний срез",
						value: formatWhen(board.newestSampleAt),
						unit: "история биржи"
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "rounded-md border border-line bg-surface p-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-serif text-lg text-fg",
							children: "Эндпоинт"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-muted",
							children: "JSON, без ключа. Кэш около минуты."
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => void copyPath(),
							className: "inline-flex h-11 items-center justify-center gap-2 rounded-md bg-accent px-4 font-semibold text-accent-fg motion-safe:transition-opacity hover:opacity-90",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, {
								className: "size-4",
								"aria-hidden": "true"
							}), copied ? "Скопировано" : "Копировать путь"]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
						href: path,
						className: "mt-3 block overflow-x-auto rounded-sm bg-bg px-3 py-2 font-mono text-sm text-fg",
						children: path
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-3 text-sm text-pretty text-muted",
						children: [
							"Ещё ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
								className: "text-fg",
								children: "/api/ritual/leagues"
							}),
							", фильтр",
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
								className: "text-fg",
								children: "group=items|consumables|tablets"
							}),
							" и",
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
								className: "text-fg",
								children: "q="
							}),
							" по имени. Лоты табличек:",
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
								className: "text-fg",
								children: "/api/ritual/tablets?league=…&mods=prayers:2"
							}),
							". ",
							board.note
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabletSearch, { league: board.league }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col gap-3 sm:flex-row sm:items-center",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex gap-2 overflow-x-auto",
					children: GROUPS.map((entry) => {
						const active = entry.id === group;
						const count = entry.id === "all" ? board.items.length : board.counts[entry.id];
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => push({ group: entry.id }),
							className: "h-11 shrink-0 rounded-md border px-3 text-sm font-semibold " + (active ? "border-accent bg-accent text-accent-fg" : "border-line bg-surface text-fg"),
							children: [entry.label, /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: active ? "text-accent-fg" : "text-muted",
								children: [" ", count]
							})]
						}, entry.id);
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					className: "relative min-w-0 flex-1",
					onSubmit: (event) => {
						event.preventDefault();
						push({ q: draft });
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, {
						className: "pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						value: draft,
						onChange: (event) => setDraft(event.target.value),
						placeholder: "Имя или api id",
						className: "h-11 w-full rounded-md border border-line bg-surface pr-3 pl-10 text-fg outline-none placeholder:text-muted"
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
					className: "overflow-hidden rounded-md border border-line bg-surface",
					children: visible.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
						className: "px-4 py-10 text-center text-muted",
						children: "В этом срезе пусто."
					}) : visible.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setSelectedId(item.apiId),
						className: "flex w-full items-center gap-3 border-b border-line px-3 py-3 text-left last:border-b-0 " + (selected?.apiId === item.apiId ? "bg-raised" : "hover:bg-raised"),
						children: [
							item.icon ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
								src: item.icon,
								alt: "",
								className: "size-10 shrink-0 object-contain"
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GroupMark, { group: item.group }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "min-w-0 flex-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "block truncate font-semibold text-fg",
									children: item.name
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "block truncate text-sm text-muted",
									children: [groupLabel(item.group), item.quantity != null ? ` · сток ${formatPrice(item.quantity, 0)}` : ""]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "shrink-0 text-right",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "block font-semibold text-fg tabular-nums",
									children: formatPrice(item.price)
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "block text-sm text-muted tabular-nums",
									children: [item.divine != null ? `${formatPrice(item.divine)} div` : "нет цены", item.changePct != null ? ` · ${item.changePct > 0 ? "+" : ""}${formatPrice(item.changePct, 1)}%` : ""]
								})]
							})
						]
					}) }, item.apiId || item.name))
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(QuoteDetail, {
					item: selected,
					numeraire: board.numeraire
				})]
			})
		]
	});
}
function Stat({ label, value, unit }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-md border border-line bg-surface px-4 py-3",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-muted",
				children: label
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "font-serif text-2xl text-fg tabular-nums",
				children: value
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-muted",
				children: unit
			})
		]
	});
}
function GroupMark({ group }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: "flex size-10 shrink-0 items-center justify-center rounded-sm bg-raised text-accent",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(group === "consumables" ? FlaskConical : group === "tablets" ? Tablet : Gem, {
			className: "size-5",
			"aria-hidden": "true"
		})
	});
}
function groupLabel(group) {
	if (group === "consumables") return "Омен";
	if (group === "tablets") return "Табличка";
	return "Ключ";
}
function QuoteDetail({ item, numeraire }) {
	const [chartReady, setChartReady] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => setChartReady(true), []);
	if (!item) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("aside", {
		className: "rounded-md border border-line bg-surface p-4 text-muted",
		children: "Выбери строку, чтобы увидеть историю."
	});
	const points = item.history.map((sample) => ({
		label: formatWhen(sample.time),
		price: sample.price
	}));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
		className: "rounded-md border border-line bg-surface p-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-3",
				children: [item.icon ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
					src: item.icon,
					alt: "",
					className: "size-12 object-contain"
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GroupMark, { group: item.group }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-serif text-xl text-balance text-fg",
						children: item.name
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "truncate text-sm text-muted",
						children: item.apiId
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-4 font-serif text-3xl text-fg tabular-nums",
				children: formatPrice(item.price)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "text-sm text-muted",
				children: [numeraire, item.divine != null ? ` · ${formatPrice(item.divine)} divine` : ""]
			}),
			!item.priced ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-3 text-sm text-pretty text-muted",
				children: "На бирже нет одной цены. Роллёные таблички продаются по модам, не как стопка."
			}) : null,
			chartReady && points.length > 1 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-4 h-40",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResponsiveContainer, {
					width: "100%",
					height: "100%",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(LineChart, {
						data: points,
						margin: {
							top: 8,
							right: 8,
							left: 0,
							bottom: 0
						},
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CartesianGrid, {
								stroke: "var(--color-line)",
								vertical: false
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(XAxis, {
								dataKey: "label",
								hide: true
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(YAxis, {
								hide: true,
								domain: ["auto", "auto"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tooltip, {
								contentStyle: {
									background: "var(--color-raised)",
									border: "1px solid var(--color-line)",
									borderRadius: "0.375rem",
									color: "var(--color-fg)"
								},
								formatter: (value) => [formatPrice(Number(value)), numeraire]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Line, {
								type: "monotone",
								dataKey: "price",
								stroke: "var(--color-accent)",
								strokeWidth: 2,
								dot: false
							})
						]
					})
				})
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-4 text-sm text-muted",
				children: "Истории за неделю нет."
			})
		]
	});
}
function Home() {
	const { board, leagues } = Route$3.useLoaderData();
	const { group, q } = Route$3.useSearch();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RitualBoardView, {
		board,
		leagues,
		group,
		query: q
	});
}
//#endregion
export { Home as component };
