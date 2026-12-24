import { CropType, CommodityCategory } from '../types';

export interface CropMetadata {
  type: CropType;
  nameEn: string;
  nameTe: string;
  category: CommodityCategory;
  categoryTe: string;
  icon: string;
  imageUrl: string;
  defaultVariety: string;
  seasonTe: string;
  standardYieldQuintalsPerAcre: number;
}

export const OFFICIAL_AP_CROPS: CropMetadata[] = [
  // ─── Cereals & Millets (ధాన్యాలు & చిరుధాన్యాలు) ──────────────────────────────
  {
    type: 'paddy',
    nameEn: 'Paddy / Rice',
    nameTe: 'వరి (సాంబ మసూరి BPT-5204)',
    category: 'cereals',
    categoryTe: 'ధాన్యాలు',
    icon: '🌾',
    imageUrl: 'https://images.unsplash.com/photo-1536657464919-892534f60d6e?auto=format&fit=crop&w=800&q=80',
    defaultVariety: 'BPT-5204 (సాంబ మసూరి)',
    seasonTe: 'ఖరీఫ్ / రబీ',
    standardYieldQuintalsPerAcre: 25
  },
  {
    type: 'maize',
    nameEn: 'Maize (Corn)',
    nameTe: 'మొక్కజొన్న',
    category: 'cereals',
    categoryTe: 'ధాన్యాలు',
    icon: '🌽',
    imageUrl: 'https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&w=800&q=80',
    defaultVariety: 'హైబ్రిడ్ కార్గిల్-900',
    seasonTe: 'ఖరీఫ్ / రబీ',
    standardYieldQuintalsPerAcre: 30
  },
  {
    type: 'jowar',
    nameEn: 'Jowar (Sorghum)',
    nameTe: 'జొన్న',
    category: 'cereals',
    categoryTe: 'ధాన్యాలు',
    icon: '🌾',
    imageUrl: 'https://images.unsplash.com/photo-1574943320219-553eb213f72d?auto=format&fit=crop&w=800&q=80',
    defaultVariety: 'CSV-15 / మల్దండి',
    seasonTe: 'ఖరీఫ్ / రబీ',
    standardYieldQuintalsPerAcre: 15
  },
  {
    type: 'bajra',
    nameEn: 'Bajra (Pearl Millet)',
    nameTe: 'సజ్జలు',
    category: 'cereals',
    categoryTe: 'ధాన్యాలు',
    icon: '🌾',
    imageUrl: 'https://images.unsplash.com/photo-1574943320219-553eb213f72d?auto=format&fit=crop&w=800&q=80',
    defaultVariety: 'హైబ్రిడ్ ICMH-451',
    seasonTe: 'ఖరీఫ్',
    standardYieldQuintalsPerAcre: 12
  },
  {
    type: 'ragi',
    nameEn: 'Ragi (Finger Millet)',
    nameTe: 'రాగులు (తైదలు)',
    category: 'cereals',
    categoryTe: 'ధాన్యాలు',
    icon: '🌾',
    imageUrl: 'https://images.unsplash.com/photo-1574943320219-553eb213f72d?auto=format&fit=crop&w=800&q=80',
    defaultVariety: 'భారతి (VR-708)',
    seasonTe: 'ఖరీఫ్ / రబీ',
    standardYieldQuintalsPerAcre: 14
  },

  // ─── Pulses (పప్పుధాన్యాలు) ──────────────────────────────────────────────────
  {
    type: 'bengal_gram',
    nameEn: 'Bengal Gram (Chickpea / Chana)',
    nameTe: 'శనగలు (బెంగాల్ గ్రామ్)',
    category: 'pulses',
    categoryTe: 'పప్పుధాన్యాలు',
    icon: '🫘',
    imageUrl: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80',
    defaultVariety: 'JG-11 / కాక్-2',
    seasonTe: 'రబీ',
    standardYieldQuintalsPerAcre: 10
  },
  {
    type: 'red_gram',
    nameEn: 'Red Gram (Pigeon Pea / Tur / Kandulu)',
    nameTe: 'కంది పప్పు (కందులు)',
    category: 'pulses',
    categoryTe: 'పప్పుధాన్యాలు',
    icon: '🫘',
    imageUrl: 'https://images.unsplash.com/photo-1611171711791-b34e41c6e356?auto=format&fit=crop&w=800&q=80',
    defaultVariety: 'లక్ష్మి (ICPL-87119)',
    seasonTe: 'ఖరీఫ్',
    standardYieldQuintalsPerAcre: 8
  },
  {
    type: 'black_gram',
    nameEn: 'Black Gram (Urad / Minumulu)',
    nameTe: 'మినుములు (ఉద్ది పప్పు)',
    category: 'pulses',
    categoryTe: 'పప్పుధాన్యాలు',
    icon: '🫘',
    imageUrl: 'https://images.unsplash.com/photo-1611171711791-b34e41c6e356?auto=format&fit=crop&w=800&q=80',
    defaultVariety: 'LBG-752 / PU-31',
    seasonTe: 'రబీ / వేసవి',
    standardYieldQuintalsPerAcre: 7
  },
  {
    type: 'green_gram',
    nameEn: 'Green Gram (Moong / Pesalu)',
    nameTe: 'పెసలు',
    category: 'pulses',
    categoryTe: 'పప్పుధాన్యాలు',
    icon: '🫘',
    imageUrl: 'https://images.unsplash.com/photo-1611171711791-b34e41c6e356?auto=format&fit=crop&w=800&q=80',
    defaultVariety: 'LGG-460 / WGG-42',
    seasonTe: 'ఖరీఫ్ / రబీ',
    standardYieldQuintalsPerAcre: 6
  },

  // ─── Oilseeds (నూనె గింజలు) ─────────────────────────────────────────────────
  {
    type: 'groundnut',
    nameEn: 'Groundnut (Peanut)',
    nameTe: 'వేరుశనగ (కదిరి-6)',
    category: 'oilseeds',
    categoryTe: 'నూనె గింజలు',
    icon: '🥜',
    imageUrl: 'https://images.unsplash.com/photo-1568283096533-078a24930eb8?auto=format&fit=crop&w=800&q=80',
    defaultVariety: 'కదిరి-6 / ధరణి',
    seasonTe: 'ఖరీఫ్ / రబీ',
    standardYieldQuintalsPerAcre: 15
  },
  {
    type: 'castor',
    nameEn: 'Castor Seed',
    nameTe: 'ఆముదం విత్తనాలు',
    category: 'oilseeds',
    categoryTe: 'నూనె గింజలు',
    icon: '🫘',
    imageUrl: 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=800&q=80',
    defaultVariety: 'DCH-519 / జ్వాల',
    seasonTe: 'ఖరీఫ్',
    standardYieldQuintalsPerAcre: 8
  },

  // ─── Spices & Condiments (సుగంధద్రవ్యాలు) ──────────────────────────────────────
  {
    type: 'chilli',
    nameEn: 'Red Chilli',
    nameTe: 'ఎర్ర మిరప (గుంటూరు తేజ)',
    category: 'spices',
    categoryTe: 'సుగంధద్రవ్యాలు',
    icon: '🌶️',
    imageUrl: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=800&q=80',
    defaultVariety: 'గుంటూరు తేజ / సన్న మిర్చి',
    seasonTe: 'ఖరీఫ్ / రబీ',
    standardYieldQuintalsPerAcre: 20
  },

  // ─── Vegetables (కూరగాయలు) ──────────────────────────────────────────────────
  {
    type: 'tomato',
    nameEn: 'Tomato',
    nameTe: 'టమోటా',
    category: 'vegetables',
    categoryTe: 'కూరగాయలు',
    icon: '🍅',
    imageUrl: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=800&q=80',
    defaultVariety: 'సాహో / అర్క రక్షక్',
    seasonTe: 'ఏడాది పొడవునా',
    standardYieldQuintalsPerAcre: 100
  },
  {
    type: 'onion',
    nameEn: 'Onion',
    nameTe: 'ఉల్లిపాయ',
    category: 'vegetables',
    categoryTe: 'కూరగాయలు',
    icon: '🧅',
    imageUrl: 'https://images.unsplash.com/photo-1508747703725-719777637510?auto=format&fit=crop&w=800&q=80',
    defaultVariety: 'కర్నూలు లోకల్ / పుణే రెడ్',
    seasonTe: 'ఖరీఫ్ / రబీ',
    standardYieldQuintalsPerAcre: 80
  },

  // ─── Fruits (తోటపంటలు & పండ్లు) ─────────────────────────────────────────────
  {
    type: 'banana',
    nameEn: 'Banana',
    nameTe: 'అరటి (గ్రాండ్ నైన్ G9)',
    category: 'fruits',
    categoryTe: 'పండ్లు',
    icon: '🍌',
    imageUrl: 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=800&q=80',
    defaultVariety: 'గ్రాండ్ నైన్ (G-9)',
    seasonTe: 'ఏడాది పొడవునా',
    standardYieldQuintalsPerAcre: 250
  },
  {
    type: 'mango',
    nameEn: 'Mango',
    nameTe: 'మామిడి (బంగినపల్లి)',
    category: 'fruits',
    categoryTe: 'పండ్లు',
    icon: '🥭',
    imageUrl: 'https://images.unsplash.com/photo-1601493700631-2b16ec4b4716?auto=format&fit=crop&w=800&q=80',
    defaultVariety: 'బంగినపల్లి / రసాలు',
    seasonTe: 'వేసవి',
    standardYieldQuintalsPerAcre: 40
  },

  // ─── Commercial & Fiber (వాణిజ్య పంటలు) ──────────────────────────────────────
  {
    type: 'cotton',
    nameEn: 'Cotton (Kapas)',
    nameTe: 'పత్తి (బీటీ కాటన్)',
    category: 'commercial',
    categoryTe: 'వాణిజ్య పంటలు',
    icon: '☁️',
    imageUrl: 'https://images.unsplash.com/photo-1605000797499-95a51c5269ae?auto=format&fit=crop&w=800&q=80',
    defaultVariety: 'బీటీ-2 రాశి-659',
    seasonTe: 'ఖరీఫ్',
    standardYieldQuintalsPerAcre: 12
  },
  {
    type: 'sugarcane',
    nameEn: 'Sugarcane',
    nameTe: 'చెరకు',
    category: 'commercial',
    categoryTe: 'వాణిజ్య పంటలు',
    icon: '🎋',
    imageUrl: 'https://images.unsplash.com/photo-1589923188651-268a9765e432?auto=format&fit=crop&w=800&q=80',
    defaultVariety: 'Co-86032 / Co-0238',
    seasonTe: 'వార్షిక పంట',
    standardYieldQuintalsPerAcre: 400
  },
  {
    type: 'other',
    nameEn: 'More API Crops (Turmeric, Brinjal, Wheat, etc.)',
    nameTe: 'ఇతర API పంటలు (పసుపు, వంకాయ, గోధుమ...)',
    category: 'all',
    categoryTe: 'అన్నీ',
    icon: '🧺',
    imageUrl: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=800&q=80',
    defaultVariety: 'APMC Reported Variety',
    seasonTe: 'ఏడాది పొడవునా',
    standardYieldQuintalsPerAcre: 15
  }
];

export const CROP_BY_TYPE: Record<CropType, CropMetadata> = OFFICIAL_AP_CROPS.reduce((acc, c) => {
  acc[c.type] = c;
  return acc;
}, {} as Record<CropType, CropMetadata>);

