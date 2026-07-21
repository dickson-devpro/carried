// Fisher-Yates: picks a uniformly random remaining element for each slot,
// swapping it into place, instead of something like Array.sort(() =>
// Math.random() - 0.5), which looks random but is not (sort's comparator
// gets called an uneven number of times per element depending on the
// sorting algorithm, so some orderings end up more likely than others).
export function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
