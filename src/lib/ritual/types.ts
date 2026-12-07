export const RITUAL_GROUPS = ["items", "consumables", "tablets"] as const;

export type RitualGroup = (typeof RITUAL_GROUPS)[number];

export type PriceSample = {
  time: string;
  price: number;
  quantity: number | null;
};

export type RitualQuote = {
  id: number;
  apiId: string;
  name: string;
  group: RitualGroup;
  /** Board section. Omens, access keys, or boss uniques. */
  section: "omens" | "keys" | "uniques" | "bench";
  boss: string | null;
  note: string | null;
  category: string;
  price: number | null;
  divine: number | null;
  chaos: number | null;
  quantity: number | null;
  icon: string | null;
  priced: boolean;
  changePct: number | null;
  changeHours: number | null;
  history: PriceSample[];
};

export type LeagueInfo = {
  value: string;
  shortName: string;
  current: boolean;
  divinePrice: number | null;
  chaosPrice: number | null;
  baseCurrency: string;
};

export type RitualBoard = {
  source: "poe2scout";
  realm: "poe2";
  league: string;
  fetchedAt: string;
  newestSampleAt: string | null;
  numeraire: string;
  divinePrice: number | null;
  chaosPrice: number | null;
  note: string;
  counts: Record<RitualGroup, number>;
  items: RitualQuote[];
};

export type LeagueList = {
  realm: "poe2";
  defaultLeague: string;
  leagues: LeagueInfo[];
};
