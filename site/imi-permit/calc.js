// "Îmi permit?": the money left after everything that must be paid, and when it buys what you want.

export function freeMoney({ salary, fixed, saved }) {
  return salary - fixed - saved;
}

// The salary comes once a month, so waiting is counted in whole months, this one included.
export function plan({ free, share, price, upkeep }) {
  if (!(free > 0)) return { verdict: 'nothing', put: 0, months: Infinity, after: free - upkeep };
  const put = free * share;
  const months = Math.max(1, Math.ceil(price / put - 1e-9));
  const after = free - upkeep;
  let verdict = months === 1 ? 'now' : 'later';
  if (after < 0) verdict = 'upkeep';
  return { verdict, put, months, after };
}

// Equal instalments with no interest: the best case.
export function instalments({ price, months, free, upkeep }) {
  const payment = price / months;
  return { payment, left: free - upkeep - payment };
}
