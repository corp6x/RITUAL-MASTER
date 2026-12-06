import { createServerFn } from "@tanstack/react-start";
import { listLeagues, loadBoard } from "./prices.server";

export const getLeagues = createServerFn({ method: "GET" }).handler(async () => {
  return listLeagues();
});

export const getRitualBoard = createServerFn({ method: "GET" })
  .validator((data: { league?: string }) => ({
    league: data?.league?.trim() || undefined,
  }))
  .handler(async ({ data }) => {
    return loadBoard(data.league);
  });
