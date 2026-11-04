import { CropType, SellDecisionResult } from '../types';

export interface AdvisorInputs {
  cropType: CropType;
  currentMandiPrice: number;
  harvestQuantityQuintals: number;
  hasStorage: boolean;
  storageCostMonthlyPerQtl: number;
  transportDiffPerQtl: number;
  expectedWaitWeeks: number;
  perishabilityLevel: 'high' | 'medium' | 'low';
}

export function calculateSellDecision(inputs: AdvisorInputs): SellDecisionResult {
  const {
    cropType,
    currentMandiPrice,
    harvestQuantityQuintals,
    hasStorage,
    storageCostMonthlyPerQtl,
    transportDiffPerQtl,
    expectedWaitWeeks,
    perishabilityLevel
  } = inputs;

  const currentImmediateRevenue = currentMandiPrice * harvestQuantityQuintals;

  // Expected price movement based on AP seasonal historical patterns
  // Tomato: Highly volatile, post-harvest supply flush leads to dips, then rebounds or rots
  // Chilli: Cold storage stockists typically see steady price appreciation 10-25% over 2-3 months
  // Paddy: Minimum Support Price (MSP) floor; seasonal rise after peak kharif arrivals
  // Groundnut: Steady demand from oil mills, modest appreciation
  let projectedPriceChangePct = 0;
  let qualityLossPct = 0;

  if (cropType === 'tomato') {
    if (perishabilityLevel === 'high' && !hasStorage) {
      // Without cold chain, tomato spoils in 4-6 days
      projectedPriceChangePct = -25;
      qualityLossPct = 35; // 35% weight/quality loss
    } else {
      projectedPriceChangePct = 12;
      qualityLossPct = 8;
    }
  } else if (cropType === 'chilli') {
    // Dry chilli stores well in cold storage, prices traditionally peak as arrivals taper
    projectedPriceChangePct = 16;
    qualityLossPct = 1.5;
  } else if (cropType === 'paddy') {
    projectedPriceChangePct = 7;
    qualityLossPct = 2.0;
  } else if (cropType === 'groundnut') {
    projectedPriceChangePct = 8.5;
    qualityLossPct = 2.5;
  } else if (cropType === 'cotton') {
    projectedPriceChangePct = 5.0;
    qualityLossPct = 1.0;
  } else {
    projectedPriceChangePct = 6.0;
    qualityLossPct = 3.0;
  }

  // Cost calculations
  const months = expectedWaitWeeks / 4.33;
  const storageCostTotal = hasStorage ? storageCostMonthlyPerQtl * months * harvestQuantityQuintals : 0;
  const transportCostTotal = transportDiffPerQtl * harvestQuantityQuintals;

  // Projected price per quintal after wait
  const projectedPricePerQtl = Math.round(currentMandiPrice * (1 + projectedPriceChangePct / 100));
  const effectiveSaleableQuantity = harvestQuantityQuintals * (1 - qualityLossPct / 100);
  const grossProjectedRevenue = effectiveSaleableQuantity * projectedPricePerQtl;
  const netProjectedRevenue = Math.round(grossProjectedRevenue - storageCostTotal - transportCostTotal);

  const netBenefitDifference = netProjectedRevenue - currentImmediateRevenue;

  // Determine recommendation
  let recommendation: 'sell_now' | 'consider_waiting' | 'sell_partial' = 'sell_now';
  let confidenceScore = 80;

  if (cropType === 'tomato' && !hasStorage) {
    recommendation = 'sell_now';
    confidenceScore = 92;
  } else if (netBenefitDifference > 5000 && netBenefitDifference / currentImmediateRevenue > 0.06) {
    recommendation = 'consider_waiting';
    confidenceScore = 86;
  } else if (Math.abs(netBenefitDifference) <= 5000 || (netBenefitDifference > 0 && qualityLossPct > 5)) {
    recommendation = 'sell_partial';
    confidenceScore = 82;
  } else {
    recommendation = 'sell_now';
    confidenceScore = 88;
  }

  const cropNames: Partial<Record<CropType, { en: string; te: string }>> = {
    paddy: { en: 'Paddy', te: 'వరి' },
    chilli: { en: 'Red Chilli', te: 'ఎర్ర మిరప' },
    tomato: { en: 'Tomato', te: 'టమోటా' },
    groundnut: { en: 'Groundnut', te: 'వేరుశనగ' },
    cotton: { en: 'Cotton', te: 'పత్తి' },
    sugarcane: { en: 'Sugarcane', te: 'చెరకు' },
    maize: { en: 'Maize', te: 'మొక్కజొన్న' }
  };

  const cInfo = cropNames[cropType] || { en: 'Crop', te: 'పంట' };

  // Explanations
  const reasons: { en: string; te: string }[] = [];
  const risks: { en: string; te: string; level: 'low' | 'medium' | 'high' }[] = [];
  const assumptions: { en: string; te: string }[] = [];

  if (recommendation === 'sell_now') {
    if (cropType === 'tomato') {
      reasons.push({
        en: 'High perishability: Tomatoes deteriorate rapidly without temperature-controlled cold chain.',
        te: 'అధిక మురిగిపోయే స్వభావం: కోల్డ్ స్టోరేజ్ లేకుండా టమోటా 4-6 రోజుల్లో నాణ్యత కోల్పోతుంది.'
      });
      reasons.push({
        en: 'Immediate liquidation protects against local market arrival gluts.',
        te: 'మార్కెట్లో సరుకు ఎక్కువై ధర పడిపోయే ప్రమాదం నుండి నేడు అమ్మడం రక్షిస్తుంది.'
      });
      risks.push({
        en: 'Post-harvest spoilage and weight loss risk',
        te: 'కోత తర్వాతి కుళ్ళుడు మరియు బరువు తరుగుదల ప్రమాదం',
        level: 'high'
      });
    } else {
      reasons.push({
        en: 'Net gain after subtracting warehousing and transit costs does not justify storage risk.',
        te: 'నిల్వ అద్దె మరియు రవాణా ఖర్చులు తీసివేసిన తర్వాత వచ్చే లాభం నిల్వ రిస్కుకు తగినంత లేదు.'
      });
      reasons.push({
        en: 'Immediate liquidity allows clearing seasonal farm loans and preparing for the next crop.',
        te: 'వెంటనే నగదు చేతికందితే పంట రుణాలు చెల్లించి తదుపరి పంటకు సిద్ధం కావచ్చు.'
      });
      risks.push({
        en: 'Slight price upside potential in later weeks might be missed',
        te: 'తరువాతి వారాలలో ధర స్వల్పంగా పెరిగే అవకాశాన్ని వదులుకోవాల్సి రావచ్చు',
        level: 'low'
      });
    }
  } else if (recommendation === 'consider_waiting') {
    reasons.push({
      en: `Projected market price in ${expectedWaitWeeks} weeks (₹${projectedPricePerQtl}/qtl) outpaces storage and maintenance fees.`,
      te: `${expectedWaitWeeks} వారాల తర్వాత ఆశించే ధర (రూ. ${projectedPricePerQtl}/క్వింటాల్) నిల్వ ఖర్చుల కంటే మెరుగైన లాభాన్ని ఇస్తుంది.`
    });
    reasons.push({
      en: 'Arrival volumes in regional AP mandis are peaking now and are expected to taper off soon.',
      te: 'ఆంధ్రప్రదేశ్ మార్కెట్లలో ప్రస్తుత రాబడులు క్రమంగా తగ్గి కొరత ఏర్పడి ధరలు పెరిగే సూచనలున్నాయి.'
    });
    risks.push({
      en: 'Unanticipated national import/export policy changes or state market fluctuations',
      te: 'ప్రభుత్వ ఎగుమతి/దిగుమతి విధానాలు లేదా ఇతర రాష్ట్రాల నుండి మార్కెట్ హెచ్చుతగ్గులు',
      level: 'medium'
    });
    risks.push({
      en: 'Moisture ingress or storage pest control requirements',
      te: 'గోడౌన్లలో తేమ చేరడం లేదా పురుగు పట్టే అవకాశం',
      level: 'low'
    });
  } else {
    // Partial sell
    reasons.push({
      en: 'Optimal risk-hedging strategy: Sell 50% immediately to lock in baseline cash flow and cover immediate costs.',
      te: 'సమతుల్య విధానం: 50% సరుకును ఇప్పుడే అమ్మి చేతి ఖర్చులను పూడ్చుకోండి.'
    });
    reasons.push({
      en: 'Retain the remaining 50% in storage to capitalize on anticipated price rallies.',
      te: 'మిగిలిన 50% సరుకును నిల్వ చేసి, ధరలు పెరిగినప్పుడు విక్రయించి గరిష్ట లాభం పొందండి.'
    });
    risks.push({
      en: 'Partial storage overhead split across smaller lots',
      te: 'తక్కువ సరుకుపై నిల్వ నిర్వహణ ఖర్చులు',
      level: 'medium'
    });
  }

  assumptions.push({
    en: `Storage fee estimated at ₹${storageCostMonthlyPerQtl}/quintal/month.`,
    te: `నిల్వ అద్దె నెలకు క్వింటాలుకు రూ. ${storageCostMonthlyPerQtl} గా లెక్కించబడింది.`
  });
  assumptions.push({
    en: `Estimated natural moisture shrinkage / quality loss at ${qualityLossPct}%.`,
    te: `సహజసిద్ధ బరువు తరుగుదల / తేమ నష్టం ${qualityLossPct}% గా అంచనా వేయబడింది.`
  });

  return {
    crop: cInfo.en,
    cropTe: cInfo.te,
    currentMandiPrice,
    harvestQuantityQuintals,
    currentImmediateRevenue,
    recommendation,
    confidenceScore,
    projectedPriceInWeeks: projectedPricePerQtl,
    projectedWeeks: expectedWaitWeeks,
    storageCostTotal: Math.round(storageCostTotal),
    transportDifferential: Math.round(transportCostTotal),
    qualityLossPercentage: qualityLossPct,
    projectedNetRevenue: netProjectedRevenue,
    netBenefitDifference,
    reasons,
    risks,
    assumptions
  };
}
