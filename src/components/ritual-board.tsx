import { useState, type WheelEvent } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Line, LineChart, ResponsiveContainer, YAxis } from "recharts";
import type { BoardSection } from "@/lib/ritual/catalog";
import type { LeagueInfo, PriceSample, RitualBoard, RitualQuote } from "@/lib/ritual/types";
import { ProfitPanel } from "@/components/profit-panel";
import { TabletLink } from "@/components/tablet-link";

const WINDOWS = [48, 24, 12, 6] as const;

const SECTIONS: { id: BoardSection | "tablets" | "profit"; label: string }[] = [
  { id: "omens", label: "Омены" },
  { id: "keys", label: "Ключи" },
  { id: "uniques", label: "Уники" },
  { id: "tablets", label: "Таблички" },
  { id: "profit", label: "Профит" },
];

function formatPrice(value: number | null): string {
  if (value == null || !Number.isFinite(value)) return "—";
  const abs = Math.abs(value);
  const maximumFractionDigits = abs >= 100 ? 1 : abs >= 1 ? 2 : 3;
  return new Intl.NumberFormat("ru-RU", { maximumFractionDigits }).format(value);
}

function formatWhen(iso: string | null): string {
  if (!iso) return "нет среза";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function sliceHistory(history: PriceSample[], hours: number): PriceSample[] {
  if (history.length === 0) return [];
  const end = Date.parse(history[history.length - 1]?.time ?? "");
  if (!Number.isFinite(end)) return history;
  const start = end - hours * 3_600_000;
  const sliced = history.filter((sample) => Date.parse(sample.time) >= start);
  return sliced.length > 0 ? sliced : history.slice(-2);
}

function changeOver(samples: PriceSample[]): { pct: number; hours: number } | null {
  const first = samples[0];
  const last = samples[samples.length - 1];
  if (!first || !last || samples.length < 2 || first.price === 0) return null;
  const hours = (Date.parse(last.time) - Date.parse(first.time)) / 3_600_000;
  if (!Number.isFinite(hours) || hours <= 0) return null;
  return { pct: ((last.price - first.price) / first.price) * 100, hours };
}

export function RitualBoardView({
  board,
  leagues,
}: {
  board: RitualBoard;
  leagues: LeagueInfo[];
}) {
  const navigate = useNavigate();
  const [section, setSection] = useState<BoardSection | "tablets" | "profit">("omens");
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const rows = board.items.filter((item) => {
    if (item.section !== section) return false;
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.boss?.toLowerCase().includes(q) ||
      item.apiId.toLowerCase().includes(q)
    );
  });

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 py-5 sm:px-6">
      <header className="flex flex-col gap-3 border-b border-line pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-fg">Ритуал</h1>
          <p className="mt-1 text-sm text-muted">
            {board.numeraire} · срез {formatWhen(board.newestSampleAt)} · 1 div{" "}
            {formatPrice(board.divinePrice)} · 1 chaos {formatPrice(board.chaosPrice)}
          </p>
        </div>
        <label className="flex min-w-52 flex-col gap-1 text-sm text-muted">
          Лига
          <select
            className="h-11 rounded-md border border-line bg-surface px-3 text-fg"
            value={board.league}
            onChange={(event) => {
              void navigate({
                to: "/",
                search: { league: event.target.value, group: "all", q: "" },
              });
            }}
          >
            {leagues.map((league) => (
              <option key={league.value} value={league.value}>
                {league.value}
                {league.current ? " · сейчас" : ""}
              </option>
            ))}
          </select>
        </label>
      </header>

      <div className="flex gap-2 overflow-x-auto">
        {SECTIONS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setSection(item.id)}
            className={
              "h-11 shrink-0 rounded-md border px-3 text-sm font-semibold " +
              (section === item.id
                ? "border-accent bg-accent text-accent-fg"
                : "border-line bg-surface text-fg")
            }
          >
            {item.label}
          </button>
        ))}
      </div>

      {section === "tablets" ? (
        <TabletLink league={board.league} />
      ) : section === "profit" ? (
        <ProfitPanel items={board.items} />
      ) : (
        <>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Имя"
            className="h-11 rounded-md border border-line bg-surface px-3 text-fg outline-none placeholder:text-muted"
          />
          <div className="overflow-hidden border-y border-line">
            {rows.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted">В этом разделе пусто.</p>
            ) : (
              rows.map((item) => <PriceRow key={`${item.section}:${item.apiId}`} item={item} />)
            )}
          </div>
          <p className="text-sm text-muted">
            Колесо над графиком меняет окно этой строки. Точки приходят примерно раз в 6 часов,
            мельче источник не режет.
          </p>
        </>
      )}
    </main>
  );
}

function PriceRow({ item }: { item: RitualQuote }) {
  const [windowIndex, setWindowIndex] = useState(1);
  const hours = WINDOWS[windowIndex] ?? 24;
  const samples = sliceHistory(item.history, hours);
  const divineSamples = samples.map((sample) => ({
    divine:
      item.price != null && item.divine != null && item.price > 0
        ? (sample.price / item.price) * item.divine
        : sample.price,
  }));
  const move = changeOver(samples);
  const atFloor = windowIndex === WINDOWS.length - 1;

  function onWheel(event: WheelEvent<HTMLDivElement>) {
    event.preventDefault();
    setWindowIndex((current) => {
      const next = event.deltaY < 0 ? current + 1 : current - 1;
      return Math.min(WINDOWS.length - 1, Math.max(0, next));
    });
  }

  return (
    <div className="grid grid-cols-[2.5rem_minmax(0,1fr)] items-center gap-x-3 gap-y-2 border-b border-line py-3 last:border-b-0 sm:grid-cols-[2.5rem_minmax(0,1.2fr)_9rem_8rem_4.75rem]">
      {item.icon ? (
        <img src={item.icon} alt="" className="size-10 object-contain" />
      ) : (
        <span className="size-10 rounded-sm bg-raised" />
      )}
      <div className="min-w-0">
        <p className="truncate font-semibold text-fg">{item.name}</p>
        {item.boss || item.note ? (
          <p className="truncate text-sm text-muted">
            {[item.boss, item.note].filter(Boolean).join(" · ")}
          </p>
        ) : null}
      </div>
      <div className="col-span-2 h-16 sm:col-span-1" onWheel={onWheel}>
        {divineSamples.length > 1 ? (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={divineSamples}>
              <YAxis hide domain={["auto", "auto"]} />
              <Line
                type="linear"
                dataKey="divine"
                stroke="var(--color-accent)"
                strokeWidth={1.5}
                dot={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <p className="flex h-full items-center text-sm text-muted">нет среза</p>
        )}
      </div>
      <div className="text-right">
        <p className="font-semibold text-fg tabular-nums">
          {item.divine != null ? `${formatPrice(item.divine)} div` : "—"}
        </p>
        <p className="text-sm text-muted tabular-nums">
          {item.chaos != null ? `${formatPrice(item.chaos)} chaos` : "—"}
        </p>
      </div>
      <div className="text-right">
        <p
          className={
            "font-semibold tabular-nums " +
            (move == null || move.pct === 0 ? "text-muted" : move.pct > 0 ? "text-up" : "text-down")
          }
        >
          {move == null
            ? "—"
            : `${move.pct > 0 ? "+" : ""}${new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 1 }).format(move.pct)}%`}
        </p>
        <p className="text-sm text-muted tabular-nums">
          {atFloor ? "6 ч" : `${hours} ч`}
        </p>
      </div>
    </div>
  );
}
