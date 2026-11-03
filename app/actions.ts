"use server";

import { getMagiModelInfo, queryMelchior, queryBalthasar, queryCasper } from "@/lib/ai-clients";
import { MagiId, MagiResult } from "@/types/magi";

const QUERIES = { MELCHIOR: queryMelchior, BALTHASAR: queryBalthasar, CASPER: queryCasper };

export async function deliberate(topic: string, id: MagiId): Promise<MagiResult> {
  // Server action arguments come straight from the client.
  if (!Object.hasOwn(QUERIES, id)) throw new Error(`Unknown MAGI unit: ${id}`);
  const modelInfo = getMagiModelInfo(id);
  try {
    return { id, ...modelInfo, ...await QUERIES[id](topic) };
  } catch (err) {
    return {
      id,
      ...modelInfo,
      reasoning: "SYSTEM ERROR: Connection lost",
      vote: "ABSTAIN",
      error: String(err),
    };
  }
}
