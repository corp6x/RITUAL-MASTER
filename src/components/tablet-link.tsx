import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { searchDecodedRitualTablets } from "@/lib/ritual/tablet-search.functions";
import type { TabletSearchResult } from "@/lib/ritual/tablet-search.server";

type DecodedMod = { id: string; min: number | null; text: string };

function slugFromLink(raw: string): string | null {
  const text = raw.trim();
  if (!text) return null;
  try {
    const url = text.startsWith("http") ? new URL(text) : null;
    const parts = (url ? url.pathname : text).split("/").filter(Boolean);
    const slug = [...parts].reverse().find((part) => part.startsWith("H4sI"));
    return slug ? decodeURIComponent(slug) : null;
  } catch {
    return text.startsWith("H4sI") ? text : null;
  }
}

async function decodeSlug(slug: string): Promise<DecodedMod[]> {
  const base64 = slug.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
  const text = await new Response(stream).text();
  const parsed = JSON.parse(text) as {
    query?: { stats?: { filters?: { id?: string; value?: { min?: number } }[] }[] };
    stats?: { filters?: { id?: string; value?: { min?: number } }[] }[];
  };
  const groups = parsed.query?.stats ?? parsed.stats ?? [];
  const mods: DecodedMod[] = [];
  for (const group of groups) {
    for (const filter of group.filters ?? []) {
      if (!filter.id) continue;
      const min = filter.value?.min;
      mods.push({
        id: filter.id,
        min: typeof min === "number" ? min : null,
        text: filter.id,
      });
    }
  }
  return mods;
}

export function TabletLink({ league }: { league: string }) {
  const runSearch = useServerFn(searchDecodedRitualTablets);
  const [draft, setDraft] = useState("");
  const [mods, setMods] = useState<DecodedMod[] | null>(null);
  const [decodeError, setDecodeError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<TabletSearchResult | null>(null);

  async function readLink() {
    setDecodeError(null);
    setResult(null);
    const slug = slugFromLink(draft);
    if (!slug) {
      setMods(null);
      setDecodeError("Нужна длинная ссылка trade2. В ней идентификатор начинается с H4sI.");
      return;
    }
    try {
      const next = await decodeSlug(slug);
      if (next.length === 0) {
        setMods(null);
        setDecodeError("В ссылке нет модификаторов.");
        return;
      }
      setMods(next);
    } catch {
      setMods(null);
      setDecodeError("Ссылку не удалось разобрать.");
    }
  }

  async function search() {
    if (!mods?.length) return;
    setPending(true);
    try {
      const next = await runSearch({
        data: { league, filters: mods.map((mod) => ({ id: mod.id, min: mod.min })) },
      });
      setResult(next);
    } catch (error) {
      setResult({
        league,
        mods: [],
        total: 0,
        fetchedAt: new Date().toISOString(),
        tradeUrl: null,
        listings: [],
        error: error instanceof Error ? error.message : "Поиск не прошёл",
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="flex flex-col gap-4">
      <p className="max-w-2xl text-sm text-pretty text-muted">
        База называется Ritual Tablet. Вставь ссылку поиска с торгового сайта. Моды читаются из
        самой ссылки, своя сетка модов не нужна.
      </p>
      <form
        className="flex flex-col gap-3 sm:flex-row"
        onSubmit={(event) => {
          event.preventDefault();
          void readLink();
        }}
      >
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Ссылка trade2"
          className="h-11 min-w-0 flex-1 rounded-md border border-line bg-surface px-3 text-fg outline-none placeholder:text-muted"
        />
        <button
          type="submit"
          className="h-11 rounded-md bg-accent px-4 font-semibold text-accent-fg"
        >
          Прочитать
        </button>
      </form>
      {decodeError ? <p className="text-sm text-down">{decodeError}</p> : null}
      {mods ? (
        <div className="flex flex-col gap-3">
          <ul className="text-sm text-muted">
            {mods.map((mod) => (
              <li key={mod.id}>
                {mod.text}
                {mod.min != null ? ` · от ${mod.min}` : ""}
              </li>
            ))}
          </ul>
          <button
            type="button"
            disabled={pending}
            onClick={() => void search()}
            className="h-11 w-fit rounded-md border border-line bg-surface px-4 font-semibold text-fg disabled:opacity-50"
          >
            {pending ? "Ищу лоты…" : "Живые лоты"}
          </button>
        </div>
      ) : null}
      {result?.error ? <p className="text-sm text-down">{result.error}</p> : null}
      {result && !result.error ? (
        <div>
          <p className="text-sm text-muted">
            {result.total} лотов
            {result.tradeUrl ? (
              <>
                {" · "}
                <a href={result.tradeUrl} target="_blank" rel="noreferrer" className="text-accent">
                  открыть поиск
                </a>
              </>
            ) : null}
          </p>
          <ul className="mt-2 divide-y divide-line border-y border-line">
            {result.listings.map((listing) => (
              <li key={listing.id} className="flex items-baseline justify-between gap-3 py-2">
                <span className="min-w-0 truncate text-fg">
                  {listing.name}
                  {listing.ilvl != null ? (
                    <span className="text-muted"> · ilvl {listing.ilvl}</span>
                  ) : null}
                </span>
                <span className="shrink-0 font-semibold text-fg tabular-nums">
                  {listing.priceAmount != null
                    ? `${listing.priceAmount} ${listing.priceCurrency}`
                    : "без цены"}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
