// "Cât costă banii": what a loan costs beyond the money you borrowed.

export const HOURS_PER_MONTH = 175;

// The DAE is a yearly rate with fees included, so the monthly rate compounds to it.
export function monthlyRate(dae) {
  return (1 + dae) ** (1 / 12) - 1;
}

export function loan({ amount, dae, months }) {
  const r = monthlyRate(dae);
  const payment = r === 0 ? amount / months : (amount * r) / (1 - (1 + r) ** -months);
  const total = payment * months;
  return { payment, total, interest: total - amount };
}

// Equal payments, split into what you borrowed and what it costs. Grouped by `size` months.
export function schedule({ amount, dae, months }, size = 1) {
  const r = monthlyRate(dae);
  const { payment } = loan({ amount, dae, months });
  const periods = [];
  let left = amount;
  for (let m = 0; m < months; m += 1) {
    if (m % size === 0) periods.push({ principal: 0, interest: 0 });
    const period = periods[periods.length - 1];
    const interest = left * r;
    period.interest += interest;
    period.principal += payment - interest;
    left -= payment - interest;
  }
  return periods;
}

// Months to gather the amount by putting the same payment aside, with no interest earned.
export function monthsToGather({ amount, payment }) {
  return Math.ceil(amount / payment - 1e-9);
}

// Distance from inflation, in percentage points. From 7 up, the loan counts as expensive.
export function distance({ dae, inflation }) {
  const points = (dae - inflation) * 100;
  if (points < -0.05) return { points, side: 'below' };
  if (points < 3) return { points, side: 'near' };
  if (points < 7) return { points, side: 'above' };
  return { points, side: 'far' };
}
