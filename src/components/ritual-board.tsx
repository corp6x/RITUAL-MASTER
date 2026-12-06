import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Copy, FlaskConical, Search } from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { LeagueInfo, RitualBoard, RitualQuote } from "@/lib/ritual/types";

function formatPrice(value: number | null, digits?: number): string {
  if (value == null || !Number.isFinite(value)) return "—";
  const abs = Math.abs(value);
  const maximumFractionDigits = digits ?? (abs >= 100 ? 1 : abs >= 1 ? 2 : 4);
  return new Intl.NumberFormat("ru-RU", { maximumFractionDigits }).format(value);
}

function formatPct(value: number): string {
  const sign = value > 0 ? "+" : "";
  const body = new Intl.NumberFormat("ru-RU", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
  return `${sign}${body}%`;
}

function windowLabel(hours: number | null): string {
  if (hours == null || !Number.isFinite(hours)) return "";
  const rounded = Math.round(hours);
  if (Math.abs(hours - rounded) < 0.25) return `за ${rounded} ч`;
  return `за ${new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 1 }).format(hours)} ч`;
}

function paddedDomain(values: number[]): [number, number] {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || Math.abs(max) * 0.08 || 1;
  const pad = span * 0.14;
  return [min - pad, max + pad];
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

function formatTick(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const day = new Intl.DateTimeFormat("ru-RU", { day: "2-digit", month: "2-digit" }).format(date);
  const hour = new Intl.DateTimeFormat("ru-RU", { hour: "2-digit", minute: "2-digit" }).format(date);
  return `${day} ${hour}`;
}

function endpoint(league: string, q: string): string {
  const params = new URLSearchParams();
  params.set("league", league);
  if (q.trim()) params.set("q", q.trim());
  return `/api/ritual?${params.toString()}`;
}

export function RitualBoardView({
  board,
  leagues,
  query,
}: {
  board: RitualBoard;
  leagues: LeagueInfo[];
  query: string;
}) {
  const navigate = useNavigate();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [draft, setDraft] = useState(query);

  const visible = board.items.filter((item) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return item.name.toLowerCase().includes(q);
  });
  const selected =
    visible.find((item) => item.apiId === selectedId) ?? visible[0] ?? null;
  const path = endpoint(board.league, query);

  function push(next: { league?: string; q?: string }) {
    void navigate({
      to: "/",
      search: {
        league: next.league ?? board.league,
        group: "consumables",
        q: next.q ?? query,
      },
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

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
      <header className="flex flex-col gap-4 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-xl">
          <p className="text-xs font-semibold tracking-widest text-accent uppercase">
            Path of Exile 2
          </p>
          <h1 className="mt-1 font-serif text-4xl font-semibold text-balance text-fg">
            Ритуал
          </h1>
          <p className="mt-2 text-pretty text-muted">
            Своё API только на ритуальные омены. Цена в божественных и хаосах.
          </p>
        </div>
        <label className="flex min-w-52 flex-col gap-1 text-sm text-muted">
          Лига
          <select
            className="h-11 rounded-md border border-line bg-surface px-3 text-fg"
            value={board.league}
            onChange={(event) => push({ league: event.target.value, q: "" })}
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

      <section className="grid gap-3 sm:grid-cols-3">
        <Stat
          label="Божественная"
          value={formatPrice(board.divinePrice, 1)}
          unit={board.numeraire}
        />
        <Stat
          label="Хаос"
          value={formatPrice(board.chaosPrice, 2)}
          unit={board.numeraire}
        />
        <Stat label="Оменов" value={String(board.items.length)} unit="только ритуальные" />
      </section>

      <section className="rounded-md border border-line bg-surface p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-serif text-lg text-fg">Эндпоинт</h2>
            <p className="text-sm text-muted">JSON, без ключа. Кэш 5 минут.</p>
          </div>
          <button
            type="button"
            onClick={() => void copyPath()}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-accent px-4 font-semibold text-accent-fg motion-safe:transition-opacity hover:opacity-90"
          >
            <Copy className="size-4" aria-hidden="true" />
            {copied ? "Скопировано" : "Копировать путь"}
          </button>
        </div>
        <a
          href={path}
          className="mt-3 block overflow-x-auto rounded-sm bg-bg px-3 py-2 font-mono text-sm text-fg"
        >
          {path}
        </a>
        <p className="mt-3 text-sm text-pretty text-muted">
          <code className="text-fg">q=</code> по игровому имени. {board.note}
        </p>
      </section>

      <form
        className="relative"
        onSubmit={(event) => {
          event.preventDefault();
          push({ q: draft });
        }}
      >
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
          aria-hidden="true"
        />
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Имя омена"
          className="h-11 w-full rounded-md border border-line bg-surface pr-3 pl-10 text-fg outline-none placeholder:text-muted"
        />
      </form>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_26rem]">
        <ul className="overflow-hidden rounded-md border border-line bg-surface">
          {visible.length === 0 ? (
            <li className="px-4 py-10 text-center text-muted">В этом срезе пусто.</li>
          ) : (
            visible.map((item) => (
              <li key={item.apiId || item.name}>
                <button
                  type="button"
                  onClick={() => setSelectedId(item.apiId)}
                  className={
                    "flex w-full items-center gap-3 border-b border-line px-3 py-3 text-left last:border-b-0 " +
                    (selected?.apiId === item.apiId ? "bg-raised" : "hover:bg-raised")
                  }
                >
                  {item.icon ? (
                    <img
                      src={item.icon}
                      alt=""
                      className="size-10 shrink-0 object-contain"
                    />
                  ) : (
                    <Mark />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-fg">{item.name}</span>
                    <span className="block truncate text-sm text-muted">
                      {item.quantity != null ? `сток ${formatPrice(item.quantity, 0)}` : "омен"}
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block font-semibold text-fg tabular-nums">
                      {item.divine != null ? `${formatPrice(item.divine, 2)} div` : "нет цены"}
                    </span>
                    <span className="block text-sm text-muted tabular-nums">
                      {item.chaos != null ? `${formatPrice(item.chaos, 1)} chaos` : ""}
                      {item.changePct != null
                        ? ` · ${formatPct(item.changePct)} ${windowLabel(item.changeHours)}`
                        : ""}
                    </span>
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>
        <QuoteDetail item={selected} board={board} />
      </div>
    </main>
  );
}

function Stat({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <div className="rounded-md border border-line bg-surface px-4 py-3">
      <p className="text-sm text-muted">{label}</p>
      <p className="font-serif text-2xl text-fg tabular-nums">{value}</p>
      <p className="text-sm text-muted">{unit}</p>
    </div>
  );
}

function Mark() {
  return (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-sm bg-raised text-accent">
      <FlaskConical className="size-5" aria-hidden="true" />
    </span>
  );
}

function QuoteDetail({ item, board }: { item: RitualQuote | null; board: RitualBoard }) {
  const [chartReady, setChartReady] = useState(false);
  useEffect(() => setChartReady(true), []);
  if (!item) {
    return (
      <aside className="rounded-md border border-line bg-surface p-4 text-muted">
        Выбери омен, чтобы увидеть историю.
      </aside>
    );
  }
  const points = item.history.map((sample) => {
    const divine =
      board.divinePrice != null && board.divinePrice > 0
        ? sample.price / board.divinePrice
        : sample.price;
    const chaos =
      board.chaosPrice != null && board.chaosPrice > 0
        ? sample.price / board.chaosPrice
        : null;
    return { label: formatTick(sample.time), divine, chaos };
  });
  const domain = paddedDomain(points.map((point) => point.divine));
  return (
    <aside className="rounded-md border border-line bg-surface p-4">
      <div className="flex items-center gap-3">
        {item.icon ? (
          <img src={item.icon} alt="" className="size-12 object-contain" />
        ) : (
          <Mark />
        )}
        <h2 className="min-w-0 font-serif text-xl text-balance text-fg">{item.name}</h2>
      </div>
      <p className="mt-4 font-serif text-3xl text-fg tabular-nums">
        {item.divine != null ? `${formatPrice(item.divine, 2)} div` : "нет цены"}
      </p>
      <p className="text-sm text-muted tabular-nums">
        {item.chaos != null ? `${formatPrice(item.chaos, 1)} chaos` : ""}
        {item.changePct != null
          ? ` · ${formatPct(item.changePct)} ${windowLabel(item.changeHours)}`
          : ""}
      </p>
      {chartReady && points.length > 1 ? (
        <div className="mt-4 h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={points} margin={{ top: 12, right: 12, left: 0, bottom: 4 }}>
              <CartesianGrid stroke="#5c534a" />
              <XAxis
                dataKey="label"
                tick={{ fill: "#a89a88", fontSize: 11 }}
                tickLine={{ stroke: "#a89a88" }}
                axisLine={{ stroke: "#5c534a" }}
                minTickGap={28}
              />
              <YAxis
                width={52}
                domain={domain}
                tick={{ fill: "#a89a88", fontSize: 11 }}
                tickLine={{ stroke: "#a89a88" }}
                axisLine={{ stroke: "#5c534a" }}
                tickFormatter={(value) => formatPrice(Number(value), 1)}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const point = payload[0]?.payload as {
                    label?: string;
                    divine?: number;
                    chaos?: number | null;
                  };
                  return (
                    <div className="rounded-md border border-line bg-raised px-3 py-2 text-sm text-fg">
                      <p>{point.label}</p>
                      <p className="tabular-nums">{formatPrice(point.divine ?? null, 2)} div</p>
                      {point.chaos != null ? (
                        <p className="tabular-nums text-muted">{formatPrice(point.chaos, 1)} chaos</p>
                      ) : null}
                    </div>
                  );
                }}
              />
              <Line
                type="monotone"
                dataKey="divine"
                name="divine"
                stroke="var(--color-accent)"
                strokeWidth={2}
                dot={{ r: 3, stroke: "var(--color-accent)", fill: "var(--color-surface)" }}
                activeDot={{ r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
          <p className="text-sm text-muted">Божественные. Ось не от нуля, чтобы был виден ход цены.</p>
        </div>
      ) : (
        <p className="mt-4 text-sm text-muted">Истории срезов пока нет.</p>
      )}
    </aside>
  );
}
