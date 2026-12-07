/** Observed ritual outcomes from the player's own logs. Not a published drop rate. */

export type OmenKey =
  | "whittling"
  | "sinistral-annulment"
  | "dextral-annulment"
  | "sinistral-erasure"
  | "dextral-erasure"
  | "chance";

export const OMEN_API: Record<OmenKey, string> = {
  whittling: "omen-of-whittling",
  "sinistral-annulment": "omen-of-sinistral-annulment",
  "dextral-annulment": "omen-of-dextral-annulment",
  "sinistral-erasure": "omen-of-sinistral-erasure",
  "dextral-erasure": "omen-of-dextral-erasure",
  chance: "omen-of-chance",
};

export const OMEN_LABEL: Record<OmenKey, string> = {
  whittling: "Omen of Whittling",
  "sinistral-annulment": "Omen of Sinistral Annulment",
  "dextral-annulment": "Omen of Dextral Annulment",
  "sinistral-erasure": "Omen of Sinistral Erasure",
  "dextral-erasure": "Omen of Dextral Erasure",
  chance: "Omen of Chance",
};

export type JuiceSample = {
  id: string;
  patch: "0.5" | "0.5.5";
  label: string;
  maps: number;
  avgOmenInc: number;
  counts: Record<OmenKey, number>;
};

export const JUICE_SAMPLES: JuiceSample[] = [
  {
    id: "055-high",
    patch: "0.5.5",
    label: "0.5.5 · шанс оменов ~343%",
    maps: 69,
    avgOmenInc: 342,
    counts: {
      whittling: 44,
      "sinistral-annulment": 13,
      "sinistral-erasure": 7,
      "dextral-annulment": 8,
      "dextral-erasure": 12,
      chance: 1,
    },
  },
  {
    id: "055-mid",
    patch: "0.5.5",
    label: "0.5.5 · шанс оменов ~233%",
    maps: 122,
    avgOmenInc: 233,
    counts: {
      whittling: 103,
      "sinistral-annulment": 18,
      "sinistral-erasure": 20,
      "dextral-annulment": 22,
      "dextral-erasure": 26,
      chance: 6,
    },
  },
  {
    id: "055-none",
    patch: "0.5.5",
    label: "0.5.5 · без прибавки шанса",
    maps: 93,
    avgOmenInc: 0,
    counts: {
      whittling: 26,
      "sinistral-annulment": 7,
      "sinistral-erasure": 12,
      "dextral-annulment": 6,
      "dextral-erasure": 8,
      chance: 2,
    },
  },
  {
    id: "05-high",
    patch: "0.5",
    label: "0.5 · шанс оменов ~234%",
    maps: 112,
    avgOmenInc: 234,
    counts: {
      whittling: 99,
      "sinistral-annulment": 17,
      "sinistral-erasure": 18,
      "dextral-annulment": 21,
      "dextral-erasure": 21,
      chance: 6,
    },
  },
  {
    id: "05-mid",
    patch: "0.5",
    label: "0.5 · шанс оменов ~166%",
    maps: 106,
    avgOmenInc: 166,
    counts: {
      whittling: 47,
      "sinistral-annulment": 16,
      "sinistral-erasure": 13,
      "dextral-annulment": 9,
      "dextral-erasure": 14,
      chance: 6,
    },
  },
  {
    id: "05-none",
    patch: "0.5",
    label: "0.5 · без прибавки шанса",
    maps: 107,
    avgOmenInc: 0,
    counts: {
      whittling: 41,
      "sinistral-annulment": 7,
      "sinistral-erasure": 6,
      "dextral-annulment": 9,
      "dextral-erasure": 11,
      chance: 2,
    },
  },
];

/** Drops of the five priced Bodach uniques in 100 kills, patch 0.5.5. */
export const BODACH_KILLS = 100;

export const BODACH_DROPS: { name: string; count: number }[] = [
  { name: "Vestige of Darkness", count: 48 },
  { name: "Forgotten Warden", count: 28 },
  { name: "Sylvan's Effigy", count: 11 },
  { name: "Periphery", count: 5 },
  { name: "Liminal Coil", count: 4 },
];
