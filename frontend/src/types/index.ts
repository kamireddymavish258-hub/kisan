export type Language = 'te' | 'en';

export type InterfaceMode = 'simple' | 'standard' | 'voice';

export type UserRole = 'farmer' | 'admin';

export interface UserProfile {
  id: string;
  name: string;
  nameTe: string;
  role: UserRole;
  mobile: string;
  email?: string;
  state: string;
  district: string;
  village: string;
  language: Language;
  preferredMode: InterfaceMode;
  avatarUrl: string;
  pin?: string;
}

export interface Farm {
  id: string;
  userId: string;
  name: string;
  nameTe: string;
  village: string;
  district: string;
  totalArea: number; // in acres
  soilType: string;
  soilTypeTe: string;
  irrigationSource: string;
  irrigationSourceTe: string;
  imageUrl: string;
}

export type CropType =
  | 'paddy'
  | 'chilli'
  | 'tomato'
  | 'groundnut'
  | 'cotton'
  | 'sugarcane'
  | 'maize'
  | 'bengal_gram'
  | 'red_gram'
  | 'black_gram'
  | 'green_gram'
  | 'onion'
  | 'jowar'
  | 'bajra'
  | 'ragi'
  | 'banana'
  | 'mango'
  | 'castor'
  | 'other';

export type CommodityCategory =
  | 'all'
  | 'cereals'
  | 'pulses'
  | 'oilseeds'
  | 'spices'
  | 'vegetables'
  | 'fruits'
  | 'commercial';

export type CropStage = 'land_prep' | 'sowing' | 'growing' | 'flowering' | 'harvesting' | 'sold';

export interface Crop {
  id: string;
  farmId: string;
  cropType: CropType;
  name: string;
  nameTe: string;
  variety: string;
  cultivationArea: number; // in acres
  sowingDate: string;
  expectedHarvestDate: string;
  stage: CropStage;
  stageProgress: number; // 0 to 100
  imageUrl: string;
  expectedYieldQuintals: number;
  actualHarvestQuintals?: number;
  status: 'active' | 'harvested' | 'completed';
}

export type ExpenseCategory =
  | 'seeds'
  | 'fertilizer'
  | 'pesticides'
  | 'labour'
  | 'irrigation'
  | 'machinery'
  | 'storage'
  | 'transport'
  | 'other';

export interface Expense {
  id: string;
  farmId: string;
  cropId?: string;
  category: ExpenseCategory;
  title: string;
  titleTe: string;
  amount: number;
  date: string;
  notes?: string;
}

export interface SaleRevenue {
  id: string;
  cropId: string;
  cropName: string;
  cropNameTe: string;
  quantityQuintals: number;
  pricePerQuintal: number;
  totalAmount: number;
  buyer: string;
  market: string;
  saleDate: string;
  notes?: string;
}

export interface MandiPrice {
  id: string;
  commodity: string;
  commodityTe: string;
  cropType: CropType;
  category?: CommodityCategory;
  state: string;
  district: string;
  market: string;
  marketTe: string;
  variety: string;
  arrivalDate: string;
  minPrice: number | null;
  maxPrice: number | null;
  modalPrice: number | null;
  prevModalPrice?: number | null;
  unit: string;
  isLive: boolean;
  dataSource: string;
  lastUpdated: string;
  distanceKm?: number | null;
  statusLabel?: 'live' | 'delayed' | 'not_available';
}

export interface ByProduct {
  id: string;
  cropType: CropType;
  name: string;
  nameTe: string;
  description: string;
  descriptionTe: string;
  uses: string[];
  usesTe: string[];
  unit: string;
  unitTe: string;
  avgPricePerUnit: number;
  yieldPerAcre: number;
  imageUrl: string;
  verifiedBuyers: {
    id: string;
    name: string;
    company: string;
    location: string;
    phone: string;
    offeredPrice: number;
    verified: boolean;
  }[];
}

export interface WeatherForecast {
  currentTemp: number;
  maxTemp: number;
  minTemp: number;
  humidity: number;
  windSpeed: number;
  rainfall: number;
  rainProbability: number;
  weatherCode: number;
  condition: string;
  conditionTe: string;
  district: string;
  lastUpdated: string;
  dataSource: string;
  isLive: boolean;
  hourly: {
    time: string;
    temp: number;
    rainProb: number;
    icon: string;
  }[];
  daily: {
    date: string;
    dayName: string;
    dayNameTe: string;
    maxTemp: number;
    minTemp: number;
    condition: string;
    conditionTe: string;
    rainProb: number;
  }[];
  advisories: {
    id: string;
    severity: 'info' | 'warning' | 'alert';
    title: string;
    titleTe: string;
    message: string;
    messageTe: string;
  }[];
}

export interface SellDecisionResult {
  crop: string;
  cropTe: string;
  currentMandiPrice: number;
  harvestQuantityQuintals: number;
  currentImmediateRevenue: number;
  recommendation: 'sell_now' | 'consider_waiting' | 'sell_partial';
  confidenceScore?: number; // Deprecated: use riskLevel & range
  riskLevel: 'low' | 'moderate' | 'high';
  projectedPriceInWeeks: number;
  projectedPriceMin: number;
  projectedPriceMax: number;
  projectedWeeks: number;
  storageCostTotal: number;
  transportDifferential: number;
  interestCostOnDelayedCapital: number;
  qualityLossPercentage: number;
  projectedNetRevenue: number;
  projectedNetRevenueMin: number;
  projectedNetRevenueMax: number;
  netBenefitDifference: number; // Midpoint expected net gain/loss
  netBenefitMin: number;
  netBenefitMax: number;
  partialSplit?: {
    sellNowQuintals: number;
    holdQuintals: number;
    immediateCashGenerated: number;
    projectedFutureRevenue: number;
  };
  benchmarkSource: string;
  reasons: { en: string; te: string }[];
  risks: { en: string; te: string; level: 'low' | 'medium' | 'high' }[];
  assumptions: { en: string; te: string }[];
}

export interface AgriculturalAnnouncement {
  id: string;
  title: string;
  titleTe: string;
  content: string;
  contentTe: string;
  date: string;
  author: string;
  severity: 'normal' | 'urgent';
  active: boolean;
}

export interface SystemAuditLog {
  id: string;
  timestamp: string;
  user: string;
  action: string;
  status: 'SUCCESS' | 'WARNING' | 'ERROR';
  details: string;
}
