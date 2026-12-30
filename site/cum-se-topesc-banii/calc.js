// "Cum se topesc banii": what inflation took, and what your own inflation is.

// Price level from yearly rates, with the year before the first one at 1.
export function priceLevels(rates) {
  const years = Object.keys(rates).map(Number).sort((a, b) => a - b);
  const levels = { [years[0] - 1]: 1 };
  let level = 1;
  for (const year of years) {
    level *= 1 + rates[year] / 100;
    levels[year] = level;
  }
  return levels;
}

// What money kept since `from` buys now, as a share of what it bought then.
export function purchasingPowerLeft(levels, from, to) {
  return levels[from] / levels[to];
}

// A group's own price change between two years, its categories weighted by the official basket.
export function groupRatio(group, from, to) {
  let weight = 0;
  let sum = 0;
  for (const code of group.codes) {
    const w = group.weights[code];
    sum += w * (group.index[code][to] / group.index[code][from]);
    weight += w;
  }
  return sum / weight;
}

export function officialShares(groups) {
  const total = groups.reduce((s, g) => s + Object.values(g.weights).reduce((a, b) => a + b, 0), 0);
  return Object.fromEntries(groups.map(g => [g.id, Object.values(g.weights).reduce((a, b) => a + b, 0) / total]));
}

// Your inflation over the period. With the official shares it equals the official figure exactly;
// a different basket moves it by how much more (or less) your groups rose than the average basket.
export function personalInflation({ groups, official, shares, from, to }) {
  const base = officialShares(groups);
  const totalShares = Object.values(shares).reduce((a, b) => a + b, 0);
  if (!(totalShares > 0)) return NaN;
  let yours = 0;
  let average = 0;
  for (const g of groups) {
    const ratio = groupRatio(g, from, to);
    yours += (shares[g.id] / totalShares) * ratio;
    average += base[g.id] * ratio;
  }
  const officialRatio = official[to] / official[from];
  return officialRatio * (yours / average) - 1;
}

export function officialInflation(official, from, to) {
  return official[to] / official[from] - 1;
}

// Total change over n years as a yearly rate.
export function perYear(total, years) {
  return years > 0 ? (1 + total) ** (1 / years) - 1 : total;
}
