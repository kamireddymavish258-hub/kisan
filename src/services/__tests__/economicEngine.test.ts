import { describe, it, expect } from 'vitest';
import {
  calculateCacpCosts,
  evaluateMarketPriceAgainstCost,
  AP_STANDARD_DAILY_WAGE
} from '../cacpCostService';
import { calculateSellDecision } from '../aiAdvisorService';
import { computeMandiStatusLabel, filterAndhraPradeshRecords } from '../mandiService';
import { computeAutoCropStage } from '../cropStageService';
import { Expense } from '../../types';

describe('CACP Cost of Cultivation Engine (A2, A2+FL, C2)', () => {
  const sampleExpenses: Expense[] = [
    {
      id: 'e1',
      farmId: 'f1',
      cropId: 'c1',
      category: 'seeds',
      title: 'Paddy Seeds',
      titleTe: 'వరి విత్తనాలు',
      amount: 5000,
      date: '2026-06-15'
    },
    {
      id: 'e2',
      farmId: 'f1',
      cropId: 'c1',
      category: 'fertilizer',
      title: 'DAP & Urea',
      titleTe: 'ఎరువులు',
      amount: 10000,
      date: '2026-07-10'
    },
    {
      id: 'e3',
      farmId: 'f1',
      cropId: 'c1',
      category: 'labour',
      title: 'Transplanting Hired Labor',
      titleTe: 'కూలీలు',
      amount: 15000,
      date: '2026-07-20'
    }
  ];

  it('computes Cost A2, Cost A2+FL, and Cost C2 accurately', () => {
    // 25 quintals yield on 1 acre, 10 unpaid family labor days
    const result = calculateCacpCosts({
      cropType: 'paddy',
      expenses: sampleExpenses,
      totalYieldQuintals: 25,
      cultivatedAcres: 1,
      familyLabourDays: 10,
      ownedLandAcres: 1
    });

    // Cost A2 = 5000 + 10000 + 15000 = 30,000 -> 1200 / quintal
    expect(result.costA2Total).toBe(30000);
    expect(result.costA2PerQuintal).toBe(1200);

    // Family Labor = 10 days * AP_STANDARD_DAILY_WAGE (380) = 3,800
    const expectedFL = 10 * AP_STANDARD_DAILY_WAGE;
    expect(result.familyLabourValue).toBe(expectedFL);

    // Cost A2+FL = 30,000 + 3,800 = 33,800 -> 33800 / 25 = 1352 / quintal
    expect(result.costA2FLTotal).toBe(33800);
    expect(result.breakEvenPricePerQuintal).toBe(1352);

    // Cost C2 must be greater than Cost A2+FL due to imputed land rent & capital interest
    expect(result.costC2Total).toBeGreaterThan(result.costA2FLTotal);
    expect(result.costC2PerQuintal).toBeGreaterThan(result.breakEvenPricePerQuintal);
  });

  it('evaluates MSP comparison accurately for Paddy (2024-25 MSP ₹2,300)', () => {
    const result = calculateCacpCosts({
      cropType: 'paddy',
      expenses: sampleExpenses, // A2+FL = 1352/Q
      totalYieldQuintals: 25,
      cultivatedAcres: 1,
      familyLabourDays: 10,
    });

    // 2300 - 1352 = +948/Q margin over MSP
    expect(result.benchmark.mspPerQuintal).toBe(2300);
    expect(result.mspDifferencePerQuintal).toBe(948);
  });

  it('evaluates market price vs farmer break-even cost without fake defaults', () => {
    const profitCase = evaluateMarketPriceAgainstCost(2350, 1850);
    expect(profitCase.isAboveCost).toBe(true);
    expect(profitCase.differencePerQtl).toBe(500);

    const lossCase = evaluateMarketPriceAgainstCost(1600, 1850);
    expect(lossCase.isAboveCost).toBe(false);
    expect(lossCase.differencePerQtl).toBe(-250);

    // Missing or null market price returns null difference (never defaults to ₹2000)
    const missingCase = evaluateMarketPriceAgainstCost(null, 1850);
    expect(missingCase.differencePerQtl).toBeNull();
    expect(missingCase.statusTextEn).toBe('Cost comparison not available');
  });
});

describe('Grounded Selling Scenario & Liquidity Engine', () => {
  it('recommends sell_now for perishable tomatoes without cold storage', () => {
    const decision = calculateSellDecision({
      cropType: 'tomato',
      currentMandiPrice: 1500,
      harvestQuantityQuintals: 40,
      hasStorage: false,
      storageCostMonthlyPerQtl: 0,
      transportDiffPerQtl: 50,
      expectedWaitWeeks: 2,
      perishabilityLevel: 'high',
    });

    expect(decision.recommendation).toBe('sell_now');
    expect(decision.riskLevel).toBe('high');
    // Tomato without storage drops in value & rots
    expect(decision.projectedNetRevenue).toBeLessThan(decision.currentImmediateRevenue);
  });

  it('calculates price range and working capital interest on delayed income', () => {
    const decision = calculateSellDecision({
      cropType: 'chilli',
      currentMandiPrice: 18000,
      harvestQuantityQuintals: 20,
      hasStorage: true,
      storageCostMonthlyPerQtl: 120,
      transportDiffPerQtl: 100,
      expectedWaitWeeks: 8, // ~1.85 months
      perishabilityLevel: 'low',
    });

    // Must provide range rather than a single constant
    expect(decision.projectedPriceMin).toBeLessThan(decision.projectedPriceMax);
    // Must factor in interest cost on delayed capital (> 0)
    expect(decision.interestCostOnDelayedCapital).toBeGreaterThan(0);
    expect(decision.storageCostTotal).toBeGreaterThan(0);
  });

  it('computes a partial-sale split when farmer needs immediate cash', () => {
    const decision = calculateSellDecision({
      cropType: 'paddy',
      currentMandiPrice: 2300,
      harvestQuantityQuintals: 100, // Total immediate revenue = ₹2,30,000
      hasStorage: true,
      storageCostMonthlyPerQtl: 40,
      transportDiffPerQtl: 20,
      expectedWaitWeeks: 6,
      perishabilityLevel: 'low',
      immediateCashNeeded: 46000, // Exactly 20 quintals needed now
    });

    expect(decision.recommendation).toBe('sell_partial');
    expect(decision.partialSplit).toBeDefined();
    expect(decision.partialSplit?.sellNowQuintals).toBe(20);
    expect(decision.partialSplit?.holdQuintals).toBe(80);
    expect(decision.partialSplit?.immediateCashGenerated).toBe(46000);
  });
});

describe('Mandi Data Reliability & Source Freshness Labels', () => {
  it('marks missing modal price as not_available instead of guessing', () => {
    expect(computeMandiStatusLabel('01/12/2026', null)).toBe('not_available');
    expect(computeMandiStatusLabel('01/12/2026', 0)).toBe('not_available');
  });

  it('marks old arrival dates as delayed and today/yesterday as live', () => {
    expect(computeMandiStatusLabel('01/01/2024', 2350)).toBe('delayed');
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const yyyy = now.getFullYear();
    expect(computeMandiStatusLabel(`${dd}/${mm}/${yyyy}`, 2350)).toBe('live');
  });

  it('strictly filters out non-Andhra Pradesh records', () => {
    const mixed = [
      { state: 'Andhra Pradesh', market: 'Guntur' },
      { state: 'Telangana', market: 'Warangal' },
      { state: 'Karnataka', market: 'Kolar' },
      { state: ' andhra pradesh ', market: 'Tenali' },
    ];
    const apOnly = filterAndhraPradeshRecords(mixed);
    expect(apOnly).toHaveLength(2);
    expect(apOnly.map((r) => r.market)).toEqual(['Guntur', 'Tenali']);
  });
});

describe('Automatic Crop Stage Progression', () => {
  it('advances crop stage automatically from sowingDate to expectedHarvestDate', () => {
    const base = {
      sowingDate: '2026-06-01',
      expectedHarvestDate: '2026-09-09', // 100 days
      stage: 'sowing' as const,
      stageProgress: 20,
      status: 'active' as const,
    };

    const growing = computeAutoCropStage(base, new Date('2026-07-16')); // ~45%
    expect(growing.stage).toBe('growing');
    expect(growing.stageProgress).toBeGreaterThanOrEqual(40);

    const flowering = computeAutoCropStage(base, new Date('2026-08-10')); // ~70%
    expect(flowering.stage).toBe('flowering');

    const harvesting = computeAutoCropStage(base, new Date('2026-09-05')); // ~96%
    expect(harvesting.stage).toBe('harvesting');
  });
});

