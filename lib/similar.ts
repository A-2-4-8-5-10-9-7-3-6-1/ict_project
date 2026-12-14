const SMALL_WORDS = new Set(
  "a an and are as at be by for from has have in into is it its of on or our the their to was we with who what when this that one by hand".split(" "),
);

export function keywords(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, " ")
      .split(/\s+/)
      .map((w) => w.replace(/s$/, ""))
      .filter((w) => w.length > 3 && !SMALL_WORDS.has(w)),
  );
}

export function overlap(a: Set<string>, b: Set<string>): number {
  if (!a.size || !b.size) return 0;
  let both = 0;
  for (const w of a) if (b.has(w)) both++;
  return both / Math.min(a.size, b.size);
}

export function similarRequests<T extends { ref: string; title: string; description: string; stage?: string; duplicate_of?: string | null }>(
  item: T,
  all: T[],
  threshold = 0.34,
): T[] {
  const mine = keywords(`${item.title} ${item.description}`);
  return all
    // Leave out itself, closed requests and pairs already linked as duplicates
    .filter((o) => o.ref !== item.ref && o.stage !== "Closed" && o.duplicate_of !== item.ref && item.duplicate_of !== o.ref)
    .map((o) => ({ o, score: overlap(mine, keywords(`${o.title} ${o.description}`)) }))
    .filter((x) => x.score >= threshold)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.o);
}
