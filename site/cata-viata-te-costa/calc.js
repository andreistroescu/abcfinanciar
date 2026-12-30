export const HOURS_PER_DAY = 8;
export const CALENDAR_DAYS_PER_MONTH = 30;
export const WORKING_LIFE_YEARS = 40;

export function parseAmount(text) {
  const cleaned = String(text).replace(/lei/gi, '').replace(/[\s ]/g, '');
  if (cleaned === '') return NaN;
  let normal = cleaned;
  if (cleaned.includes(',')) normal = cleaned.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(cleaned)) normal = cleaned.replace(/\./g, '');
  if (!/^\d*\.?\d+$/.test(normal)) return NaN;
  return Number(normal);
}

// Romanian counts take "de" from 20 up: 19 ore, 20 de ore, 101 ore, 120 de ore.
export function count(n, one, many) {
  if (n === 1) return `1 ${one}`;
  const lastTwo = n % 100;
  const needsDe = n !== 0 && (lastTwo === 0 || lastTwo >= 20);
  return `${n.toLocaleString('ro-RO')} ${needsDe ? 'de ' : ''}${many}`;
}

const hoursWord = n => count(n, 'oră', 'ore');
const minutesWord = n => count(n, 'minut', 'minute');
const daysWord = n => count(n, 'zi', 'zile');
const monthsWord = n => count(n, 'lună', 'luni');
const yearsWord = n => count(n, 'an', 'ani');

const join = (big, small, smallCount) => (smallCount === 0 ? big : `${big} și ${small}`);

function yearsAndMonths(totalMonths) {
  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;
  if (years === 0) return monthsWord(months);
  return join(yearsWord(years), monthsWord(months), months);
}

// Work time: a day has 8 hours, a month has as many hours as the reader works.
export function formatWorkTime(hours, hoursPerMonth) {
  const minutes = Math.round(hours * 60);
  if (minutes < 1) return 'mai puțin de un minut';
  if (minutes < 60) return minutesWord(minutes);
  if (minutes < HOURS_PER_DAY * 60) {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return join(hoursWord(h), minutesWord(m), m);
  }
  if (Math.round(hours) < hoursPerMonth) {
    let days = Math.floor(hours / HOURS_PER_DAY);
    let rest = Math.round(hours - days * HOURS_PER_DAY);
    if (rest === HOURS_PER_DAY) { days += 1; rest = 0; }
    if (days * HOURS_PER_DAY < hoursPerMonth) return join(daysWord(days), hoursWord(rest), rest);
  }
  if (hours < hoursPerMonth * 12) {
    let months = Math.floor(hours / hoursPerMonth);
    let days = Math.round((hours - months * hoursPerMonth) / HOURS_PER_DAY);
    if (days * HOURS_PER_DAY >= hoursPerMonth) { months += 1; days = 0; }
    if (months < 12) return join(monthsWord(months), daysWord(days), days);
  }
  return yearsAndMonths(Math.round(hours / hoursPerMonth));
}

// Calendar time, for saving up and for living without a salary.
export function formatCalendarTime(months) {
  const days = Math.round(months * CALENDAR_DAYS_PER_MONTH);
  if (days < 1) return 'mai puțin de o zi';
  if (days < CALENDAR_DAYS_PER_MONTH) return daysWord(days);
  if (months < 12) {
    let whole = Math.floor(months);
    let rest = Math.round((months - whole) * CALENDAR_DAYS_PER_MONTH);
    if (rest === CALENDAR_DAYS_PER_MONTH) { whole += 1; rest = 0; }
    if (whole < 12) return join(monthsWord(whole), daysWord(rest), rest);
  }
  return yearsAndMonths(Math.round(months));
}

export function workCost({ salary, hoursPerMonth, price, monthly }) {
  const rate = salary / hoursPerMonth;
  const hours = price / rate;
  return {
    rate,
    hours,
    hoursPerYear: monthly ? hours * 12 : hours,
    hoursOverTenYears: monthly ? hours * 120 : hours,
    shareOfSalary: price / salary,
    total: monthly ? price * 120 : price,
  };
}

export function savingsView({ salary, price, monthly, savedShare }) {
  const total = monthly ? price * 120 : price;
  const savedPerMonth = salary * savedShare;
  const spentPerMonth = salary * (1 - savedShare);
  return {
    savedPerMonth,
    monthsToSave: total / savedPerMonth,
    monthsOfLife: total / spentPerMonth,
  };
}

// Picks the grid that makes the amount readable: one work day, one work year, or a working life.
export function gridFor(hours, hoursPerMonth) {
  if (hours <= HOURS_PER_DAY) {
    return { mode: 'day', cols: 8, rows: 1, filled: hours, overflow: false };
  }
  if (hours <= hoursPerMonth * 12) {
    return { mode: 'year', cols: 22, rows: 12, filled: hours / (hoursPerMonth / 22), overflow: false };
  }
  const cols = WORKING_LIFE_YEARS;
  const rows = 12;
  const months = hours / hoursPerMonth;
  return { mode: 'life', cols, rows, filled: Math.min(months, cols * rows), overflow: months > cols * rows };
}
