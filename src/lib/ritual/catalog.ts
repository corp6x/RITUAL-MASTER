export const BOARD_SECTIONS = ["omens", "keys", "uniques", "bench"] as const;

export type BoardSection = (typeof BOARD_SECTIONS)[number];

export type CatalogRow = {
  section: BoardSection;
  /** poe2scout currency ApiId, when the row is not a unique. */
  apiId?: string;
  /** Unique name as poe2scout returns it. */
  name: string;
  boss?: string;
  note?: string;
  uniqueCategory?: "armour" | "weapon" | "accessory" | "jewel";
};

/** Eleven ritual omens already chosen for the window. */
const OMENS = [
  "omen-of-refreshment",
  "omen-of-resurgence",
  "omen-of-amelioration",
  "omen-of-whittling",
  "omen-of-sinistral-erasure",
  "omen-of-dextral-erasure",
  "omen-of-greater-exaltation",
  "omen-of-sinistral-exaltation",
  "omen-of-dextral-exaltation",
  "omen-of-sinistral-annulment",
  "omen-of-dextral-annulment",
] as const;

export const CATALOG: CatalogRow[] = [
  ...OMENS.map((apiId) => ({
    section: "omens" as const,
    apiId,
    name: apiId,
  })),
  {
    section: "keys",
    apiId: "an-audience-with-the-king",
    name: "An Audience with the King",
  },
  { section: "keys", apiId: "head-of-the-king", name: "Head of the King" },
  { section: "keys", apiId: "call-of-the-shadows", name: "Call of the Shadows" },
  { section: "uniques", name: "Beetlebite", boss: "King in the Mists", uniqueCategory: "armour" },
  { section: "uniques", name: "Ingenuity", boss: "King in the Mists", uniqueCategory: "accessory" },
  { section: "uniques", name: "Pragmatism", boss: "King in the Mists", uniqueCategory: "armour" },
  {
    section: "uniques",
    name: "The Burden of Shadows",
    boss: "King in the Mists",
    uniqueCategory: "weapon",
  },
  {
    section: "uniques",
    name: "From Nothing",
    boss: "King in the Mists",
    note: "Difficulty 4",
    uniqueCategory: "jewel",
  },
  { section: "uniques", name: "Forgotten Warden", boss: "Bodach", uniqueCategory: "armour" },
  { section: "uniques", name: "Liminal Coil", boss: "Bodach", uniqueCategory: "weapon" },
  { section: "uniques", name: "Periphery", boss: "Bodach", uniqueCategory: "weapon" },
  { section: "uniques", name: "Sylvan's Effigy", boss: "Bodach", uniqueCategory: "weapon" },
  { section: "uniques", name: "Vestige of Darkness", boss: "Bodach", uniqueCategory: "armour" },
];

export const UNIQUE_CATEGORIES = ["armour", "weapon", "accessory", "jewel"] as const;
