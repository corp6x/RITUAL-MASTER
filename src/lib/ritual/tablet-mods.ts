export type TabletMod = {
  id: string;
  name: string;
  label: string;
  text: string;
  stat: string;
  /** Lowest roll worth sending as a trade minimum. */
  floor: number;
  /** Inclusive cap when the roll is a small integer. Null for percentages. */
  cap: number | null;
};

export const TABLET_MODS: TabletMod[] = [
  {
    id: "prayers",
    name: "of Prayers",
    label: "Дополнительные реролы",
    text: "Ritual Altars in Map allow rerolling Favours (1–3) additional times",
    stat: "explicit.stat_120737942",
    floor: 1,
    cap: 3,
  },
  {
    id: "reroll-cost",
    name: "of the Dogma",
    label: "Дешевле рерол",
    text: "Rerolling Favours at Ritual Altars in Map costs (20–30)% reduced Tribute",
    stat: "explicit.stat_2282052746",
    floor: 20,
    cap: null,
  },
  {
    id: "defer-cost",
    name: "of Devotion",
    label: "Дешевле отложить",
    text: "Deferring Favours at Ritual Altars in Map costs (20–30)% reduced Tribute",
    stat: "explicit.stat_1345835998",
    floor: 20,
    cap: null,
  },
  {
    id: "omens",
    name: "of Omens",
    label: "Шанс оменов",
    text: "Ritual Favours in Map have (35–70)% increased chance to be Omens",
    stat: "explicit.stat_4219853180",
    floor: 35,
    cap: null,
  },
  {
    id: "free-reroll",
    name: "of the Occult",
    label: "Бесплатный рерол",
    text: "Favours Rerolled at Ritual Altars in Map have (3–6)% chance to cost no Tribute",
    stat: "explicit.stat_937291386",
    floor: 3,
    cap: null,
  },
  {
    id: "tribute",
    name: "of Sacrifice",
    label: "Больше дани",
    text: "Monsters Sacrificed at Ritual Altars in Map grant (18–30)% increased Tribute",
    stat: "explicit.stat_159726667",
    floor: 18,
    cap: null,
  },
  {
    id: "extra-mods",
    name: "of Undertaking",
    label: "Доп. модификаторы карты",
    text: "Map has (1–2) additional random Modifiers",
    stat: "explicit.stat_588512487",
    floor: 1,
    cap: 2,
  },
  {
    id: "rares",
    name: "Brimming",
    label: "Редкие монстры",
    text: "Map has (25–35)% increased number of Rare Monsters",
    stat: "explicit.stat_3793155082",
    floor: 25,
    cap: null,
  },
];

export function findTabletMod(id: string): TabletMod | undefined {
  return TABLET_MODS.find((mod) => mod.id === id);
}
