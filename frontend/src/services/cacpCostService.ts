import { Expense, CropType } from '../types';
import { AP_ECONOMIC_BENCHMARKS, CropEconomicBenchmark } from '../data/economicBenchmarks';

/** Standard Andhra Pradesh agricultural daily wage rate for family labor imputation (₹/man-day) */
export const AP_STANDARD_DAILY_WAGE = 380;

/** Standard interest rate on short-term working capital (annual %, KCC rate 7%) */
export const ANNUAL_WORKING_CAPITAL_INTEREST_PCT = 7.0;

export interface CacpCostAnalysis {
  cropType: CropType;
  totalYieldQuintals: number;
  cultivatedAcres: number;

  /** Cost A2: All actual paid-out operational expenses (₹) */
  costA2Total: number;
  costA2PerQuintal: number;

  /** Family Labor: Number of unpaid family days and imputed monetary value (₹) */
  familyLabourDays: number;
  familyLabourValue: number;

  /** Cost A2+FL: Cost A2 + Imputed Family Labor (₹) */
  costA2FLTotal: number;
  /** Break-Even Price A2+FL (₹/Quintal) — Minimum price to recover operational & family efforts */
  breakEvenPricePerQuintal: number;

  /** Imputed Rent on Owned Land & Interest on Fixed Capital (₹) */
  landRentAndCapitalInterest: number;

  /** Cost C2: Comprehensive Economic Cost (₹) */
  costC2Total: number;
  costC2PerQuintal: number;

  /** Benchmark and MSP comparisons */
  benchmark: CropEconomicBenchmark;
  mspDifferencePerQuintal: number | null; // (MSP - Farmer Break-Even)
  mspMarginPct: number | null;
  stateBenchmarkDiffPerQuintal: number | null; // (Farmer Cost - State Avg Cost)

  /** Category-wise expense breakdown */
  categoryBreakdown: Record<string, number>;
}

/**
 * Computes official CACP cost hierarchy (Cost A2, Cost A2+FL, Cost C2) for a farmer's crop.
 * Uses exact CACP (Commission for Agricultural Costs & Prices) definitions.
 */
export function calculateCacpCosts(params: {
  cropType: CropType;
  expenses: Expense[];
  totalYieldQuintals: number;
  cultivatedAcres?: number;
  familyLabourDays?: number;
  ownedLandAcres?: number;
}): CacpCostAnalysis {
  const {
    cropType,
    expenses,
    totalYieldQuintals,
    cultivatedAcres = 1,
    familyLabourDays = 15, // Default average family work days if not logged
    ownedLandAcres = cultivatedAcres
  } = params;

  const effectiveYield = Math.max(totalYieldQuintals, 0.1);
  const effectiveAcres = Math.max(cultivatedAcres, 0.1);

  // 1. Cost A2: Sum of all paid-out expenses
  const categoryBreakdown: Record<string, number> = {};
  let costA2Total = 0;

  expenses.forEach(e => {
    costA2Total += e.amount;
    categoryBreakdown[e.category] = (categoryBreakdown[e.category] || 0) + e.amount;
  });

  const costA2PerQuintal = Math.round(costA2Total / effectiveYield);

  // 2. Family Labor Imputation (CACP A2+FL standard)
  const familyLabourValue = Math.round(familyLabourDays * AP_STANDARD_DAILY_WAGE);
  const costA2FLTotal = Math.round(costA2Total + familyLabourValue);
  const breakEvenPricePerQuintal = Math.round(costA2FLTotal / effectiveYield);

  // 3. Imputed Rent on Owned Land + Interest on Fixed Capital (C2)
  // CACP standard method: Rental value of owned land (~₹8,000 to ₹12,000/acre/season in AP)
  // plus interest on working capital
  const landRentalPerAcre = 9500;
  const imputedLandRent = Math.round(ownedLandAcres * landRentalPerAcre);
  const workingCapitalInterest = Math.round(costA2Total * (ANNUAL_WORKING_CAPITAL_INTEREST_PCT / 100) * 0.5); // 6 months season
  const landRentAndCapitalInterest = imputedLandRent + workingCapitalInterest;

  const costC2Total = costA2FLTotal + landRentAndCapitalInterest;
  const costC2PerQuintal = Math.round(costC2Total / effectiveYield);

  // 4. Benchmarking
  const benchmark = AP_ECONOMIC_BENCHMARKS[cropType] || AP_ECONOMIC_BENCHMARKS.other;

  let mspDifferencePerQuintal: number | null = null;
  let mspMarginPct: number | null = null;

  if (benchmark.mspPerQuintal && breakEvenPricePerQuintal > 0) {
    mspDifferencePerQuintal = benchmark.mspPerQuintal - breakEvenPricePerQuintal;
    mspMarginPct = Math.round(((benchmark.mspPerQuintal - breakEvenPricePerQuintal) / breakEvenPricePerQuintal) * 100);
  }

  let stateBenchmarkDiffPerQuintal: number | null = null;
  if (benchmark.stateBenchmarkA2FL) {
    // Difference between farmer's cost and state average
    stateBenchmarkDiffPerQuintal = breakEvenPricePerQuintal - benchmark.stateBenchmarkA2FL;
  }

  return {
    cropType,
    totalYieldQuintals: effectiveYield,
    cultivatedAcres: effectiveAcres,
    costA2Total,
    costA2PerQuintal,
    familyLabourDays,
    familyLabourValue,
    costA2FLTotal,
    breakEvenPricePerQuintal,
    landRentAndCapitalInterest,
    costC2Total,
    costC2PerQuintal,
    benchmark,
    mspDifferencePerQuintal,
    mspMarginPct,
    stateBenchmarkDiffPerQuintal,
    categoryBreakdown,
  };
}

/**
 * Compares an individual market yard's mandi price against the farmer's personal break-even cost.
 */
export function evaluateMarketPriceAgainstCost(
  marketPrice: number | null | undefined,
  breakEvenCostPerQtl: number
): {
  isAboveCost: boolean;
  differencePerQtl: number | null;
  profitMarginPct: number | null;
  statusTextEn: string;
  statusTextTe: string;
} {
  if (marketPrice == null || marketPrice <= 0 || breakEvenCostPerQtl <= 0) {
    return {
      isAboveCost: false,
      differencePerQtl: null,
      profitMarginPct: null,
      statusTextEn: 'Cost comparison not available',
      statusTextTe: 'ధర అందుబాటులో లేదు',
    };
  }

  const diff = marketPrice - breakEvenCostPerQtl;
  const marginPct = Math.round((diff / breakEvenCostPerQtl) * 100);
  const isAboveCost = diff >= 0;

  return {
    isAboveCost,
    differencePerQtl: diff,
    profitMarginPct: marginPct,
    statusTextEn: isAboveCost ? `+₹${diff}/Q above your cost (${marginPct}%)` : `-₹${Math.abs(diff)}/Q below your cost (${marginPct}%)`,
    statusTextTe: isAboveCost ? `మీ ఖర్చు కంటే +₹${diff}/క్విం లాభం` : `మీ ఖర్చు కంటే -₹${Math.abs(diff)}/క్విం తక్కువ`,
  };
}

