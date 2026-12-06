import { createFileRoute } from "@tanstack/react-router";
import { RitualBoardView } from "@/components/ritual-board";
import { getLeagues, getRitualBoard } from "@/lib/ritual/prices.functions";
import type { RitualGroup } from "@/lib/ritual/types";

type Search = {
  league?: string;
  group: RitualGroup | "all";
  q: string;
};

function readSearch(search: Record<string, unknown>): Search {
  const group = search.group;
  return {
    league: typeof search.league === "string" ? search.league : undefined,
    group:
      group === "items" || group === "consumables" || group === "tablets" || group === "all"
        ? group
        : "all",
    q: typeof search.q === "string" ? search.q : "",
  };
}

export const Route = createFileRoute("/")({
  validateSearch: readSearch,
  loaderDeps: ({ search }) => ({ league: search.league }),
  loader: async ({ deps }) => {
    const [board, leagueList] = await Promise.all([
      getRitualBoard({ data: { league: deps.league } }),
      getLeagues(),
    ]);
    return { board, leagues: leagueList.leagues };
  },
  component: Home,
});

function Home() {
  const { board, leagues } = Route.useLoaderData();
  const { q } = Route.useSearch();
  return <RitualBoardView board={board} leagues={leagues} query={q} />;
}
