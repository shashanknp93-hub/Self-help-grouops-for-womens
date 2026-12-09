import { Loan, LoanRepayment } from '../types';

export interface InterestCalculationResult {
  fromDate: string;
  toDate: string;
  days: number;
  newlyAccruedInterest: number;
  carryoverInterest: number;
  totalInterestDue: number;
  totalAmountDue: number;
  totalInterestPaid: number;
  nextInterestCalcDate: string;
  alreadySettledForPeriod: boolean;
  leapYearApplied: boolean;
  yearBreakdown: { year: number; days: number; daysInYear: number; interest: number }[];
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function parseIsoDateUTC(dateStr: string): Date | null {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr.trim());
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }
  return dt;
}

export function formatIsoDateUTC(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysIso(dateStr: string, days: number): string {
  const dt = parseIsoDateUTC(dateStr);
  if (!dt) return dateStr;
  dt.setUTCDate(dt.getUTCDate() + days);
  return formatIsoDateUTC(dt);
}

export function roundCurrency(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

/**
 * Resolves the effective last interest calculation date for a loan,
 * preserving full compatibility with historical loans created before this field existed.
 */
export function resolveLastInterestCalcDate(
  loan: Loan,
  repayments: LoanRepayment[] = []
): string {
  if (loan.lastInterestCalcDate && parseIsoDateUTC(loan.lastInterestCalcDate)) {
    return loan.lastInterestCalcDate;
  }
  const loanRepayments = repayments
    .filter((r) => r.loanId === loan.id && parseIsoDateUTC(r.date))
    .sort((a, b) => a.date.localeCompare(b.date));
  if (loanRepayments.length > 0) {
    return loanRepayments[loanRepayments.length - 1].date;
  }
  return loan.disbursementDate || loan.loanDate;
}

/**
 * Resolves total interest paid so far for a loan from stored totals or repayment ledger history.
 */
export function resolveTotalInterestPaid(
  loan: Loan,
  repayments: LoanRepayment[] = []
): number {
  if (typeof loan.totalInterestPaid === 'number' && Number.isFinite(loan.totalInterestPaid)) {
    return roundCurrency(loan.totalInterestPaid);
  }
  const sum = repayments
    .filter((r) => r.loanId === loan.id)
    .reduce((acc, r) => acc + (Number(r.interestAmount) || 0), 0);
  return roundCurrency(sum);
}

/**
 * Simple interest on outstanding principal using actual day count and leap-year denominators:
 *   Interest = sum_over_years( (Outstanding Principal * Annual Rate * Days_in_year) / (100 * (366 if leap else 365)) )
 *
 * Guarantees:
 * - Never double-counts days if toDate <= fromDate (returns 0 newly accrued interest).
 * - Accounts accurately for leap years (366 days) vs standard years (365 days).
 * - Preserves full precision across year boundaries before rounding to 2 decimal places.
 */
export function calculateSimpleInterestForPeriod(
  outstandingPrincipal: number,
  annualRatePercent: number,
  fromDateStr: string,
  toDateStr: string
): {
  days: number;
  interest: number;
  leapYearApplied: boolean;
  yearBreakdown: { year: number; days: number; daysInYear: number; interest: number }[];
} {
  const principal = Math.max(0, Number(outstandingPrincipal) || 0);
  const rate = Math.max(0, Number(annualRatePercent) || 0);
  const start = parseIsoDateUTC(fromDateStr);
  const end = parseIsoDateUTC(toDateStr);

  if (!start || !end || principal <= 0 || rate <= 0 || end.getTime() <= start.getTime()) {
    return { days: 0, interest: 0, leapYearApplied: false, yearBreakdown: [] };
  }

  const MS_PER_DAY = 24 * 60 * 60 * 1000;
  let cursor = start.getTime();
  const endMs = end.getTime();
  let totalDays = 0;
  let totalRawInterest = 0;
  let leapYearApplied = false;
  const yearBreakdown: { year: number; days: number; daysInYear: number; interest: number }[] = [];

  while (cursor < endMs) {
    const curDate = new Date(cursor);
    const year = curDate.getUTCFullYear();
    const nextYearStart = Date.UTC(year + 1, 0, 1);
    const segEnd = Math.min(endMs, nextYearStart);
    const segDays = Math.round((segEnd - cursor) / MS_PER_DAY);
    const leap = isLeapYear(year);
    const daysInYear = leap ? 366 : 365;
    if (leap) leapYearApplied = true;

    const segInterest = (principal * rate * segDays) / (100 * daysInYear);
    totalDays += segDays;
    totalRawInterest += segInterest;
    yearBreakdown.push({
      year,
      days: segDays,
      daysInYear,
      interest: roundCurrency(segInterest),
    });

    cursor = segEnd;
  }

  return {
    days: totalDays,
    interest: roundCurrency(totalRawInterest),
    leapYearApplied,
    yearBreakdown,
  };
}

/**
 * Computes full live loan interest metrics as of a target date (defaults to today).
 */
export function computeLoanMetrics(
  loan: Loan,
  repayments: LoanRepayment[] = [],
  asOfDate?: string
): InterestCalculationResult {
  const targetDate = asOfDate && parseIsoDateUTC(asOfDate) ? asOfDate : getTodayIsoDate();
  const fromDate = resolveLastInterestCalcDate(loan, repayments);
  const totalInterestPaid = resolveTotalInterestPaid(loan, repayments);
  const carryoverInterest = roundCurrency(Math.max(0, Number(loan.accruedInterestCarryover) || 0));

  // Pending, Rejected, or Completed loans do not accrue new interest
  if (loan.status !== 'Active' || (loan.outstandingAmount || 0) <= 0) {
    const remainingDue =
      loan.status === 'Active' || loan.status === 'Pending' || loan.status === 'Approved'
        ? roundCurrency((loan.outstandingAmount || 0) + carryoverInterest)
        : 0;
    return {
      fromDate,
      toDate: targetDate,
      days: 0,
      newlyAccruedInterest: 0,
      carryoverInterest: loan.status === 'Completed' || loan.status === 'Rejected' ? 0 : carryoverInterest,
      totalInterestDue: loan.status === 'Completed' || loan.status === 'Rejected' ? 0 : carryoverInterest,
      totalAmountDue: remainingDue,
      totalInterestPaid,
      nextInterestCalcDate:
        loan.status === 'Completed'
          ? 'Settled'
          : loan.status === 'Rejected'
          ? 'N/A'
          : 'On Disbursal',
      alreadySettledForPeriod: true,
      leapYearApplied: false,
      yearBreakdown: [],
    };
  }

  const fromDt = parseIsoDateUTC(fromDate);
  const toDt = parseIsoDateUTC(targetDate);
  const alreadySettledForPeriod = Boolean(fromDt && toDt && toDt.getTime() <= fromDt.getTime());

  const calc = calculateSimpleInterestForPeriod(
    loan.outstandingAmount,
    loan.interestRate,
    fromDate,
    targetDate
  );

  const totalInterestDue = roundCurrency(calc.interest + carryoverInterest);
  const totalAmountDue = roundCurrency(loan.outstandingAmount + totalInterestDue);

  // Next interest calculation date is the day following the latest settled/calculated date
  const latestCheckpoint =
    fromDt && toDt && fromDt.getTime() > toDt.getTime() ? fromDate : targetDate;
  const nextInterestCalcDate = addDaysIso(latestCheckpoint, 1);

  return {
    fromDate,
    toDate: targetDate,
    days: calc.days,
    newlyAccruedInterest: calc.interest,
    carryoverInterest,
    totalInterestDue,
    totalAmountDue,
    totalInterestPaid,
    nextInterestCalcDate,
    alreadySettledForPeriod,
    leapYearApplied: calc.leapYearApplied,
    yearBreakdown: calc.yearBreakdown,
  };
}
