import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { TABLET_MODS } from "@/lib/ritual/tablet-mods";
import { searchRitualTablets } from "@/lib/ritual/tablet-search.functions";
import type { TabletSearchResult } from "@/lib/ritual/tablet-search.server";

export function TabletSearch({ league }: { league: string }) {
  const runSearch = useServerFn(searchRitualTablets);
  const [picked, setPicked] = useState<string[]>(["prayers"]);
  const [rerolls, setRerolls] = useState(1);
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<TabletSearchResult | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  function toggle(id: string) {
    setPicked((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id].slice(0, 4),
    );
  }

  async function search() {
    setPending(true);
    setFailure(null);
    try {
      const next = await runSearch({
        data: {
          league,
          mods: picked.map((id) => ({
            id,
            min: id === "prayers" ? rerolls : null,
          })),
        },
      });
      setResult(next);
    } catch (error) {
      setFailure(error instanceof Error ? error.message : "Поиск не прошёл");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="rounded-md border border-line bg-surface p-4">
      <div className="flex flex-col gap-1">
        <h2 className="font-serif text-lg text-fg">Таблички по модам</h2>
        <p className="text-sm text-pretty text-muted">
          Роллы есть только у лотов, не у биржи. Дополнительные реролы — суффикс of Prayers,
          от 1 до 3. Можно сложить до четырёх модов.
        </p>
      </div>
      <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
        {TABLET_MODS.map((mod) => {
          const on = picked.includes(mod.id);
          return (
            <button
              key={mod.id}
              type="button"
              onClick={() => toggle(mod.id)}
              className={
                "h-11 shrink-0 rounded-md border px-3 text-sm font-semibold " +
                (on ? "border-accent bg-accent text-accent-fg" : "border-line bg-bg text-fg")
              }
            >
              {mod.label}
            </button>
          );
        })}
      </div>
      {picked.includes("prayers") ? (
        <div className="mt-3 flex items-center gap-2">
          <span className="text-sm text-muted">Минимум реролов</span>
          {[1, 2, 3].map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setRerolls(value)}
              className={
                "h-11 w-11 rounded-md border font-semibold tabular-nums " +
                (rerolls === value
                  ? "border-accent bg-accent text-accent-fg"
                  : "border-line bg-bg text-fg")
              }
            >
              {value}+
            </button>
          ))}
        </div>
      ) : null}
      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
        <button
          type="button"
          disabled={pending || picked.length === 0}
          onClick={() => void search()}
          className="inline-flex h-11 items-center justify-center rounded-md bg-accent px-4 font-semibold text-accent-fg disabled:opacity-50"
        >
          {pending ? "Ищу лоты…" : "Искать лоты"}
        </button>
        <p className="text-sm text-muted">
          {picked
            .map((id) => TABLET_MODS.find((mod) => mod.id === id)?.text)
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>
      {failure ? <p className="mt-3 text-sm text-accent">{failure}</p> : null}
      {result?.error ? <p className="mt-3 text-sm text-pretty text-accent">{result.error}</p> : null}
      {result && !result.error ? (
        <div className="mt-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-sm text-muted">
              {result.total} лотов · {result.league}
            </p>
            {result.tradeUrl ? (
              <a
                href={result.tradeUrl}
                target="_blank"
                rel="noreferrer"
                className="text-sm font-semibold text-accent"
              >
                Открыть поиск на trade
              </a>
            ) : null}
          </div>
          {result.listings.length === 0 ? (
            <p className="mt-3 text-sm text-muted">По этим модам сейчас нет лотов.</p>
          ) : (
            <ul className="mt-3 divide-y divide-line rounded-md border border-line">
              {result.listings.map((listing) => (
                <li key={listing.id} className="px-3 py-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="min-w-0 truncate font-semibold text-fg">
                      {listing.name}
                      <span className="font-normal text-muted">
                        {listing.ilvl != null ? ` · ilvl ${listing.ilvl}` : ""}
                      </span>
                    </p>
                    <p className="shrink-0 font-semibold text-fg tabular-nums">
                      {listing.priceAmount != null
                        ? `${listing.priceAmount} ${listing.priceCurrency}`
                        : "без цены"}
                    </p>
                  </div>
                  <ul className="mt-1 text-sm text-muted">
                    {listing.mods.map((mod) => (
                      <li key={mod}>{mod}</li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </section>
  );
}
