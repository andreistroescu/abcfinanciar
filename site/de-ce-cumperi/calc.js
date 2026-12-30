// "De ce cumperi": your budget by feel, against your budget in lei.

// The seven groups from the Consumerists Anonymous exercise (30 Sep 2022).
export const GROUPS = [
  { id: 'food', label: 'Mâncare' },
  { id: 'transport', label: 'Transport' },
  { id: 'home', label: 'Chirie sau rată' },
  { id: 'holidays', label: 'Vacanțe' },
  { id: 'fun', label: 'Distracție' },
  { id: 'shopping', label: 'Cumpărături' },
  { id: 'other', label: 'Altele' },
];

export function normalize(values) {
  const total = Object.values(values).reduce((a, b) => a + (b > 0 ? b : 0), 0);
  return Object.fromEntries(Object.entries(values).map(([k, v]) => [k, total > 0 && v > 0 ? v / total : 0]));
}

// How far each group is from what you felt. Shares are 0..1.
export function compare(feel, real) {
  return GROUPS.map(({ id }) => {
    const f = feel[id] ?? 0;
    const r = real[id] ?? 0;
    return { id, feel: f, real: r, gap: r - f, ratio: f > 0 ? r / f : (r > 0 ? Infinity : 1) };
  });
}

// The group where feeling and reality are furthest apart, in share of the budget.
export function biggestSurprise(rows) {
  return rows.reduce((best, row) => (Math.abs(row.gap) > Math.abs(best.gap) ? row : best), rows[0]);
}

// A short Romanian verdict for one group. Gaps under 3 points of the budget don't count.
export function verdict(row) {
  if (row.feel === 0 && row.real === 0) return 'nimic, cum credeai';
  if (row.feel === 0) return 'aici n-ai pus nimic';
  if (row.real === 0) return 'de fapt, nimic';
  if (Math.abs(row.gap) < 0.03) return 'cam cât credeai';
  if (row.ratio >= 1.5) return `de ${oriWord(row.ratio)} mai mult`;
  if (row.ratio <= 1 / 1.5) return `de ${oriWord(1 / row.ratio)} mai puțin`;
  return row.gap > 0 ? 'ceva mai mult' : 'ceva mai puțin';
}

// 2, 2,5, 3, 4: halves below 5, whole numbers above.
export function times(x) {
  const rounded = x < 5 ? Math.round(x * 2) / 2 : Math.round(x);
  return rounded.toLocaleString('ro-RO', { maximumFractionDigits: 1 });
}

// "2 ori", "20 de ori": Romanian puts "de" before nouns from 20 up.
function oriWord(x) {
  const text = times(x);
  const n = Number(text.replace(",", "."));
  const whole = Number.isInteger(n) ? n % 100 : -1;
  return `${text} ${whole === 0 || whole >= 20 ? "de " : ""}ori`;
}
