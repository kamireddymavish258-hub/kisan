import { CropType, SellDecisionResult } from '../types';
import { CROP_BY_TYPE } from '../data/cropCatalog';
import { AP_ECONOMIC_BENCHMARKS } from '../data/economicBenchmarks';

export interface AdvisorInputs {
  cropType: CropType;
  currentMandiPrice: number;
  harvestQuantityQuintals: number;
  hasStorage: boolean;
  storageCostMonthlyPerQtl: number;
  transportDiffPerQtl: number;
  expectedWaitWeeks: number;
  perishabilityLevel: 'high' | 'medium' | 'low';
  immediateCashNeeded?: number; // Urgent financial obligations (fertilizer, school fees, loans)
  annualInterestRatePct?: number; // Working capital opportunity cost (KCC rate 7%)
}

/**
 * Deterministic economic engine to evaluate Sell-Now vs Hold decisions.
 * Grounded in official CACP seasonal spread ranges, storage decay curves,
 * delayed capital interest rates, and urgent liquidity constraints.
 */
export function calculateSellDecision(inputs: AdvisorInputs): SellDecisionResult {
  const {
    cropType,
    currentMandiPrice,
    harvestQuantityQuintals,
    hasStorage,
    storageCostMonthlyPerQtl,
    transportDiffPerQtl,
    expectedWaitWeeks,
    perishabilityLevel,
    immediateCashNeeded = 0,
    annualInterestRatePct = 7.0
  } = inputs;

  const currentImmediateRevenue = Math.round(currentMandiPrice * harvestQuantityQuintals);
  const benchmark = AP_ECONOMIC_BENCHMARKS[cropType] || AP_ECONOMIC_BENCHMARKS.other;

  // 1. Seasonal spread range based on official CACP historical arrival patterns
  let minSpreadPct = benchmark.seasonalSpreadRangeMinPct;
  let maxSpreadPct = benchmark.seasonalSpreadRangeMaxPct;

  // Adjust for lack of storage or extreme perishability
  let monthlyShrinkagePct = benchmark.monthlyStorageWeightLossPct;

  if (cropType === 'tomato') {
    if (!hasStorage) {
      // Open-air tomato holding causes rapid rot & severe distress sales
      minSpreadPct = -50.0;
      maxSpreadPct = -15.0;
      monthlyShrinkagePct = 25.0;
    } else {
      minSpreadPct = -10.0;
      maxSpreadPct = 18.0;
      monthlyShrinkagePct = 6.0;
    }
  } else if (!hasStorage && perishabilityLevel === 'high') {
    minSpreadPct = -30.0;
    maxSpreadPct = -5.0;
    monthlyShrinkagePct = 15.0;
  }

  const months = expectedWaitWeeks / 4.33;

  // 2. Storage & Transit Costs
  const storageCostTotal = hasStorage ? Math.round(storageCostMonthlyPerQtl * months * harvestQuantityQuintals) : 0;
  const transportCostTotal = Math.round(transportDiffPerQtl * harvestQuantityQuintals);

  // 3. Working Capital Opportunity Cost (Interest on Delayed Cash)
  // Holding the crop delays cash inflow; money tied up incurs ~7% p.a. KCC interest
  const monthlyInterestRate = (annualInterestRatePct / 100) / 12;
  const interestCostOnDelayedCapital = Math.round(currentImmediateRevenue * monthlyInterestRate * months);

  // 4. Physical Shrinkage / Quality Weight Loss
  const totalShrinkagePct = Math.min(Math.round(monthlyShrinkagePct * months * 10) / 10, 40);
  const effectiveSaleableQuantity = harvestQuantityQuintals * (1 - totalShrinkagePct / 100);

  // 5. Projected Price Range (Min, Mid, Max)
  const projectedPriceMin = Math.round(currentMandiPrice * (1 + minSpreadPct / 100));
  const projectedPriceMax = Math.round(currentMandiPrice * (1 + maxSpreadPct / 100));
  const projectedPriceInWeeks = Math.round((projectedPriceMin + projectedPriceMax) / 2);

  // 6. Net Revenue Range
  const totalDeductions = storageCostTotal + transportCostTotal + interestCostOnDelayedCapital;

  const projectedNetRevenueMin = Math.round(effectiveSaleableQuantity * projectedPriceMin - totalDeductions);
  const projectedNetRevenueMax = Math.round(effectiveSaleableQuantity * projectedPriceMax - totalDeductions);
  const projectedNetRevenue = Math.round(effectiveSaleableQuantity * projectedPriceInWeeks - totalDeductions);

  const netBenefitMin = projectedNetRevenueMin - currentImmediateRevenue;
  const netBenefitMax = projectedNetRevenueMax - currentImmediateRevenue;
  const netBenefitDifference = projectedNetRevenue - currentImmediateRevenue;

  // 7. Immediate Liquidity Constraint & Partial Sale Split
  let partialSplit: SellDecisionResult['partialSplit'] = undefined;
  let recommendation: 'sell_now' | 'consider_waiting' | 'sell_partial' = 'sell_now';
  let riskLevel: 'low' | 'moderate' | 'high' = 'moderate';

  if (cropType === 'tomato' && !hasStorage) {
    recommendation = 'sell_now';
    riskLevel = 'high';
  } else if (immediateCashNeeded > 0 && immediateCashNeeded < currentImmediateRevenue) {
    // Farmer needs urgent cash: sell exact quantity needed to raise the cash, store the rest
    const sellNowQty = Math.min(
      harvestQuantityQuintals,
      Math.ceil((immediateCashNeeded / currentMandiPrice) * 10) / 10
    );
    const holdQty = Math.max(0, Math.round((harvestQuantityQuintals - sellNowQty) * 10) / 10);
    const immediateCash = Math.round(sellNowQty * currentMandiPrice);
    const holdSaleableQty = holdQty * (1 - totalShrinkagePct / 100);
    const futureNet = Math.round(holdSaleableQty * projectedPriceInWeeks - (storageCostTotal * (holdQty / harvestQuantityQuintals)));

    partialSplit = {
      sellNowQuintals: sellNowQty,
      holdQuintals: holdQty,
      immediateCashGenerated: immediateCash,
      projectedFutureRevenue: futureNet,
    };

    recommendation = 'sell_partial';
    riskLevel = 'moderate';
  } else if (netBenefitMin > 0 || (netBenefitDifference > 2500 && (netBenefitDifference / currentImmediateRevenue) > 0.05)) {
    recommendation = 'consider_waiting';
    riskLevel = minSpreadPct < -10 ? 'high' : 'moderate';
  } else if (netBenefitMax > 3000 && netBenefitMin < -2000) {
    recommendation = 'sell_partial';
    riskLevel = 'high';
  } else {
    recommendation = 'sell_now';
    riskLevel = 'low';
  }

  const meta = CROP_BY_TYPE[cropType];
  const cInfo = meta ? { en: meta.nameEn, te: meta.nameTe } : { en: 'Crop', te: 'పంట' };

  // 8. Grounded Explanations & Transparent Assumptions
  const reasons: { en: string; te: string }[] = [];
  const risks: { en: string; te: string; level: 'low' | 'medium' | 'high' }[] = [];
  const assumptions: { en: string; te: string }[] = [];

  if (recommendation === 'sell_now') {
    if (cropType === 'tomato') {
      reasons.push({
        en: 'Perishable nature without cold chain: holding fresh tomatoes leads to heavy rot and distress liquidation.',
        te: 'కోల్డ్ స్టోరేజ్ లేకుండా టమోటా నిల్వ చేస్తే నాణ్యత వేగంగా క్షీణించి నష్టాలు వస్తాయి.'
      });
    } else {
      reasons.push({
        en: `Expected price range (₹${projectedPriceMin} to ₹${projectedPriceMax}/Q) does not sufficiently outpace storage (₹${storageCostTotal}) and delayed capital interest (₹${interestCostOnDelayedCapital}).`,
        te: `రాబోయే అంచనా ధర నిల్వ అద్దె (₹${storageCostTotal}) మరియు ఆలస్యమైన మూలధన వడ్డీ (₹${interestCostOnDelayedCapital}) కంటే తగినంత లాభం ఇవ్వడం లేదు.`
      });
      reasons.push({
        en: 'Immediate liquidation guarantees risk-free liquidity to clear seasonal crop loans and fund upcoming inputs.',
        te: 'వెంటనే విక్రయించడం ద్వారా పంట రుణాలను క్లియర్ చేసి తదుపరి పంటకు అవసరమైన పెట్టుబడిని సమకూర్చుకోవచ్చు.'
      });
    }
  } else if (recommendation === 'consider_waiting') {
    reasons.push({
      en: `Historical post-harvest seasonal spread indicates price range of ₹${projectedPriceMin} to ₹${projectedPriceMax}/Q in ${expectedWaitWeeks} weeks.`,
      te: `${expectedWaitWeeks} వారాల తర్వాత రాబోయే అంచనా ధర శ్రేణి క్వింటాలుకు రూ. ${projectedPriceMin} నుండి రూ. ${projectedPriceMax} గా ఉండే అవకాశం ఉంది.`
    });
    reasons.push({
      en: `Estimated net benefit range is ₹${netBenefitMin.toLocaleString('en-IN')} to ₹${netBenefitMax.toLocaleString('en-IN')} after subtracting storage, shrinkage, and delayed capital interest.`,
      te: `నిల్వ రుసుము, సహజ తరుగుదల మరియు వడ్డీ ఖర్చులు తీసివేసిన తర్వాత ఆశించే నికర లాభం రూ. ${netBenefitMin.toLocaleString('en-IN')} నుండి రూ. ${netBenefitMax.toLocaleString('en-IN')} వరకు ఉంటుంది.`
    });
    risks.push({
      en: 'Unseasonal imports or central tariff alterations affecting AP wholesale mandi arrivals.',
      te: 'కేంద్ర ప్రభుత్వ దిగుమతి/ఎగుమతి విధాన మార్పులు లేదా ఇతర రాష్ట్రాల నుంచి సరుకు పెరగడం.',
      level: 'medium'
    });
  } else {
    reasons.push({
      en: partialSplit
        ? `Liquidity-optimized split: Sell ${partialSplit.sellNowQuintals} quintals now to generate ₹${partialSplit.immediateCashGenerated.toLocaleString('en-IN')} for urgent obligations; store ${partialSplit.holdQuintals} quintals for post-harvest gains.`
        : 'Hedging split: Sell 40-50% immediately to lock in production costs; warehouse remaining harvest for potential price spikes.',
      te: partialSplit
        ? `అత్యవసర నగదు కోసం ${partialSplit.sellNowQuintals} క్వింటాళ్లు అమ్మి రూ. ${partialSplit.immediateCashGenerated.toLocaleString('en-IN')} పొందండి; మిగిలిన ${partialSplit.holdQuintals} క్వింటాళ్లను నిల్వ చేయండి.`
        : 'రిస్క్ నివారణ: సగం సరుకును ఇప్పుడే అమ్మి పెట్టుబడి ఖర్చులు తీర్చుకోండి, మిగతా సరుకును ధర పెరిగినపుడు అమ్మండి.'
    });
  }

  assumptions.push({
    en: `Storage fee modeled at ₹${storageCostMonthlyPerQtl}/quintal/month.`,
    te: `నిల్వ అద్దె నెలకు క్వింటాలుకు రూ. ${storageCostMonthlyPerQtl} గా పరిగణించబడింది.`
  });
  assumptions.push({
    en: `Estimated natural shrinkage and weight reduction: ${totalShrinkagePct}% over ${expectedWaitWeeks} weeks.`,
    te: `${expectedWaitWeeks} వారాలలో సహజసిద్ధ బరువు తరుగుదల ${totalShrinkagePct}% గా లెక్కించబడింది.`
  });
  assumptions.push({
    en: `Delayed capital opportunity cost: ${annualInterestRatePct}% per annum (Kisan Credit Card benchmark rate).`,
    te: `ఆలస్యమైన ఆదాయంపై వడ్డీ ఖర్చు: సంవత్సరానికి ${annualInterestRatePct}% (కిసాన్ క్రెడిట్ కార్డ్ ప్రామాణిక రేటు).`
  });

  return {
    crop: cInfo.en,
    cropTe: cInfo.te,
    currentMandiPrice,
    harvestQuantityQuintals,
    currentImmediateRevenue,
    recommendation,
    confidenceScore: riskLevel === 'low' ? 90 : riskLevel === 'moderate' ? 75 : 60,
    riskLevel,
    projectedPriceInWeeks,
    projectedPriceMin,
    projectedPriceMax,
    projectedWeeks: expectedWaitWeeks,
    storageCostTotal,
    transportDifferential: transportCostTotal,
    interestCostOnDelayedCapital,
    qualityLossPercentage: totalShrinkagePct,
    projectedNetRevenue,
    projectedNetRevenueMin,
    projectedNetRevenueMax,
    netBenefitDifference,
    netBenefitMin,
    netBenefitMax,
    partialSplit,
    benchmarkSource: benchmark.benchmarkSource,
    reasons,
    risks,
    assumptions
  };
}
