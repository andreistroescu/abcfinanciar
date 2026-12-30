// "Unde se duce salariul": from what the employer pays to what your money really buys.
// Rates in force in December 2026. Shares are of the gross salary.

export const RATES = { pension: 0.25, health: 0.1, tax: 0.1, employer: 0.0225 };
export const VAT = { standard: 0.21, reduced: 0.11 };
// Up to here (minimum wage + 2.000 lei) a personal deduction lowers the tax. We don't model it.
export const DEDUCTION_LIMIT = 6325;

export const DAYS = 22;
export const HOURS = DAYS * 8;

export function grossFromNet(net) {
  return net / ((1 - RATES.pension - RATES.health) * (1 - RATES.tax));
}

export function payroll(net) {
  const gross = grossFromNet(net);
  const pension = gross * RATES.pension;
  const health = gross * RATES.health;
  const tax = (gross - pension - health) * RATES.tax;
  const employer = gross * RATES.employer;
  return { net, gross, pension, health, tax, employer, cost: gross + employer };
}

// VAT is already inside the price: 21 lei out of every 121.
export function vatInside(spent, rate) {
  return (spent * rate) / (1 + rate);
}

export function vat({ net, standardShare, reducedShare }) {
  return vatInside(net * standardShare, VAT.standard) + vatInside(net * reducedShare, VAT.reduced);
}

export function split({ net, standardShare, reducedShare }) {
  const pay = payroll(net);
  const vatPaid = vat({ net, standardShare, reducedShare });
  return {
    ...pay,
    vat: vatPaid,
    yours: net - vatPaid,
    hoursForTaxes: ((pay.cost - net + vatPaid) / pay.cost) * HOURS,
  };
}

// Whole hours per part, adding up to the month exactly (largest remainder first).
export function hoursPerPart(amounts) {
  const total = amounts.reduce((a, b) => a + b, 0);
  const exact = amounts.map(a => (a / total) * HOURS);
  const hours = exact.map(Math.floor);
  let left = HOURS - hours.reduce((a, b) => a + b, 0);
  const order = exact.map((x, i) => [x - Math.floor(x), i]).sort((a, b) => b[0] - a[0]);
  for (const [, i] of order) {
    if (left === 0) break;
    hours[i] += 1;
    left -= 1;
  }
  return hours;
}
