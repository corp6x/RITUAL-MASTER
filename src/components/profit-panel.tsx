import { useMemo, useState } from "react";
import {
  BODACH_DROPS,
  BODACH_KILLS,
  JUICE_SAMPLES,
  OMEN_API,
  OMEN_LABEL,
  type JuiceSample,
  type OmenKey,
} from "@/lib/ritual/samples";
import type { RitualQuote } from "@/lib/ritual/types";

const OMEN_KEYS = Object.keys(OMEN_API) as OmenKey[];

function money(value: number | null): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 }).format(value);
}

function rate(count: number, maps: number): string {
  return new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 3 }).format(count / maps);
}

export function ProfitPanel({ items }: { items: RitualQuote[] }) {
  const [sampleId, setSampleId] = useState("055-mid");
  const [maps, setMaps] = useState(100);
  const [tabletCost, setTabletCost] = useState("");
  const sample = JUICE_SAMPLES.find((row) => row.id === sampleId) ?? JUICE_SAMPLES[1]!;
  const safeMaps = Number.isFinite(maps) && maps > 0 ? maps : 0;
  const cost = tabletCost.trim() === "" ? null : Number(tabletCost.replace(",", "."));
  const costOk = cost != null && Number.isFinite(cost) && cost >= 0;

  const rows = useMemo(() => {
    return OMEN_KEYS.map((key) => {
      const quote = items.find((item) => item.apiId === OMEN_API[key]);
      const expected = sample.maps > 0 ? (sample.counts[key] / sample.maps) * safeMaps : 0;
      const price = quote?.divine ?? null;
      const revenue = price == null ? null : expected * price;
      return { key, quote, expected, price, revenue };
    });
  }, [items, sample, safeMaps]);

  const revenue = rows.every((row) => row.revenue != null)
    ? rows.reduce((sum, row) => sum + (row.revenue ?? 0), 0)
    : null;
  const profit = revenue != null && costOk ? revenue - cost : null;
  const roi = profit != null && costOk && cost > 0 ? profit / cost : null;

  return (
    <div className="flex flex-col gap-8">
      <JuiceCalculator
        sample={sample}
        sampleId={sampleId}
        onSample={setSampleId}
        maps={maps}
        onMaps={setMaps}
        tabletCost={tabletCost}
        onCost={setTabletCost}
        rows={rows}
        revenue={revenue}
        cost={costOk ? cost : null}
        profit={profit}
        roi={roi}
      />
      <BodachCalculator items={items} />
    </div>
  );
}

function JuiceCalculator({
  sample,
  sampleId,
  onSample,
  maps,
  onMaps,
  tabletCost,
  onCost,
  rows,
  revenue,
  cost,
  profit,
  roi,
}: {
  sample: JuiceSample;
  sampleId: string;
  onSample: (id: string) => void;
  maps: number;
  onMaps: (value: number) => void;
  tabletCost: string;
  onCost: (value: string) => void;
  rows: {
    key: OmenKey;
    expected: number;
    price: number | null;
    revenue: number | null;
  }[];
  revenue: number | null;
  cost: number | null;
  profit: number | null;
  roi: number | null;
}) {
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="font-serif text-xl text-fg">Сок карт</h2>
        <p className="mt-1 max-w-2xl text-sm text-pretty text-muted">
          Частота — из твоих карт, не из описания предмета. Цена — текущая доска. Прибыль появляется,
          когда вписана стоимость табличек на этот заход.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="flex flex-col gap-1 text-sm text-muted">
          Выборка
          <select
            className="h-11 rounded-md border border-line bg-surface px-3 text-fg"
            value={sampleId}
            onChange={(event) => onSample(event.target.value)}
          >
            {JUICE_SAMPLES.map((row) => (
              <option key={row.id} value={row.id}>
                {row.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm text-muted">
          Карт
          <input
            inputMode="numeric"
            value={maps}
            onChange={(event) => onMaps(Number(event.target.value))}
            className="h-11 rounded-md border border-line bg-surface px-3 text-fg"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm text-muted">
          Стоимость табличек, div
          <input
            inputMode="decimal"
            value={tabletCost}
            onChange={(event) => onCost(event.target.value)}
            placeholder="сколько отдал за сок"
            className="h-11 rounded-md border border-line bg-surface px-3 text-fg outline-none placeholder:text-muted"
          />
        </label>
      </div>
      <p className="text-sm text-muted">
        {sample.maps} карт, средняя прибавка шанса оменов {sample.avgOmenInc}%. На карту{" "}
        {rate(
          Object.values(sample.counts).reduce((sum, count) => sum + count, 0),
          sample.maps,
        )}{" "}
        омена этих шести видов.
      </p>
      <div className="overflow-x-auto border-y border-line">
        <table className="w-full min-w-[36rem] text-left text-sm">
          <thead className="text-muted">
            <tr>
              <th className="py-2 font-normal">Омен</th>
              <th className="py-2 text-right font-normal">На карту</th>
              <th className="py-2 text-right font-normal">Ожидание</th>
              <th className="py-2 text-right font-normal">Цена</th>
              <th className="py-2 text-right font-normal">Выручка</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key} className="border-t border-line">
                <td className="py-2 text-fg">{OMEN_LABEL[row.key]}</td>
                <td className="py-2 text-right text-muted tabular-nums">
                  {rate(sample.counts[row.key], sample.maps)}
                </td>
                <td className="py-2 text-right text-fg tabular-nums">{money(row.expected)}</td>
                <td className="py-2 text-right text-fg tabular-nums">
                  {row.price != null ? `${money(row.price)} div` : "нет цены"}
                </td>
                <td className="py-2 text-right text-fg tabular-nums">
                  {row.revenue != null ? `${money(row.revenue)} div` : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <dl className="grid gap-3 sm:grid-cols-4">
        <Total label="Выручка" value={revenue} />
        <Total label="Таблички" value={cost} />
        <Total label="Прибыль" value={profit} signed />
        <div>
          <dt className="text-sm text-muted">ROI</dt>
          <dd
            className={
              "font-serif text-2xl tabular-nums " +
              (roi == null ? "text-muted" : roi > 0 ? "text-up" : roi < 0 ? "text-down" : "text-fg")
            }
          >
            {roi == null ? "—" : `${roi > 0 ? "+" : ""}${money(roi * 100)}%`}
          </dd>
        </div>
      </dl>
    </section>
  );
}

function Total({
  label,
  value,
  signed,
}: {
  label: string;
  value: number | null;
  signed?: boolean;
}) {
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd
        className={
          "font-serif text-2xl tabular-nums " +
          (value == null
            ? "text-muted"
            : signed && value < 0
              ? "text-down"
              : signed && value > 0
                ? "text-up"
                : "text-fg")
        }
      >
        {value == null ? "—" : `${signed && value > 0 ? "+" : ""}${money(value)} div`}
      </dd>
    </div>
  );
}

function BodachCalculator({ items }: { items: RitualQuote[] }) {
  const rows = BODACH_DROPS.map((drop) => {
    const quote = items.find((item) => item.name === drop.name);
    const perKill = drop.count / BODACH_KILLS;
    const price = quote?.divine ?? null;
    return { ...drop, perKill, price, ev: price == null ? null : perKill * price };
  });
  const complete = rows.every((row) => row.ev != null);
  const ev = complete ? rows.reduce((sum, row) => sum + (row.ev ?? 0), 0) : null;
  return (
    <section className="flex flex-col gap-3">
      <div>
        <h2 className="font-serif text-xl text-fg">Bodach</h2>
        <p className="mt-1 max-w-2xl text-sm text-pretty text-muted">
          {BODACH_KILLS} убийств в патче 0.5.5. Считаются пять уников, которые есть на доске. Идолы и
          Carved в эту сумму не входят: их цены здесь нет.
        </p>
      </div>
      <div className="overflow-x-auto border-y border-line">
        <table className="w-full min-w-[32rem] text-left text-sm">
          <thead className="text-muted">
            <tr>
              <th className="py-2 font-normal">Предмет</th>
              <th className="py-2 text-right font-normal">За {BODACH_KILLS}</th>
              <th className="py-2 text-right font-normal">За убийство</th>
              <th className="py-2 text-right font-normal">Цена</th>
              <th className="py-2 text-right font-normal">Ожидание</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.name} className="border-t border-line">
                <td className="py-2 text-fg">{row.name}</td>
                <td className="py-2 text-right tabular-nums text-fg">{row.count}</td>
                <td className="py-2 text-right tabular-nums text-muted">{money(row.perKill)}</td>
                <td className="py-2 text-right tabular-nums text-fg">
                  {row.price != null ? `${money(row.price)} div` : "нет цены"}
                </td>
                <td className="py-2 text-right tabular-nums text-fg">
                  {row.ev != null ? `${money(row.ev)} div` : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="font-serif text-2xl text-fg tabular-nums">
        {ev != null ? `${money(ev)} div за убийство` : "нет полного набора цен"}
      </p>
    </section>
  );
}
