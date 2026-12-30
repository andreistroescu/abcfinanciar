// "50% + 1 leu": what a month of work buys back, with no interest and no investing.
// Only what you didn't spend counts. Returns would make every number here bigger.

export const MAX_SHARE = 0.8;

// One month of work saves `saved` and costs you `spent` of living.
// So it buys saved / spent months of living. At half, exactly one.
export function monthsBought({ salary, saved }) {
  const spent = salary - saved;
  if (!(salary > 0) || !(saved >= 0) || !(spent > 0)) return NaN;
  return saved / spent;
}

// After working `years` at this rate, how many years of living are put aside.
export function yearsPutAside({ salary, saved, years }) {
  return monthsBought({ salary, saved }) * years;
}

// Below half you sell more time than you buy back; past it, you buy more.
export function side({ salary, saved }) {
  const half = salary / 2;
  if (Math.abs(saved - half) < 0.005) return 'even';
  return saved > half ? 'ahead' : 'behind';
}

// Half the salary plus one leu, rounded to bani.
export function halfPlusOne(salary) {
  return Math.round((salary / 2 + 1) * 100) / 100;
}
