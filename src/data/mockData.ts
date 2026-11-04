import {
  UserProfile,
  Farm,
  Crop,
  Expense,
  SaleRevenue,
  MandiPrice,
  ByProduct,
  AgriculturalAnnouncement,
  SystemAuditLog
} from '../types';

export const initialProfiles: UserProfile[] = [
  {
    id: 'farmer-1',
    name: 'Ramayya Naidu',
    nameTe: 'రామయ్య నాయుడు',
    role: 'farmer',
    mobile: '9848022334',
    email: 'ramayya.farmer@kisansethu.in',
    state: 'Andhra Pradesh',
    district: 'Guntur',
    village: 'Tenali Rural',
    language: 'te',
    preferredMode: 'simple',
    avatarUrl: '',
    pin: '1234'
  },
  {
    id: 'farmer-2',
    name: 'Lakshmi Devi',
    nameTe: 'లక్ష్మీ దేవి',
    role: 'farmer',
    mobile: '9440155667',
    state: 'Andhra Pradesh',
    district: 'Kurnool',
    village: 'Adoni Road',
    language: 'te',
    preferredMode: 'standard',
    avatarUrl: '',
    pin: '1234'
  },
  {
    id: 'admin-1',
    name: 'Dr. K. Venkata Ramana',
    nameTe: 'డా. కె. వెంకటరమణ (వ్యవసాయ శాఖ)',
    role: 'admin',
    mobile: '9999900000',
    email: 'commissioner@agri.ap.gov.in',
    state: 'Andhra Pradesh',
    district: 'Guntur',
    village: 'Guntur HQ',
    language: 'en',
    preferredMode: 'standard',
    avatarUrl: '',
    pin: '1234'
  }
];

export const initialFarms: Farm[] = [
  {
    id: 'farm-1',
    userId: 'farmer-1',
    name: 'North Canal Farm',
    nameTe: 'ఉత్తర కాలువ పొలం',
    village: 'Tenali Rural',
    district: 'Guntur',
    totalArea: 5.5,
    soilType: 'Black Cotton Soil',
    soilTypeTe: 'నల్లరేగడి నేల',
    irrigationSource: 'Krishna Canal & Borewell',
    irrigationSourceTe: 'కృష్ణా కాలువ & బోరు బావి',
    imageUrl: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 'farm-2',
    userId: 'farmer-1',
    name: 'East Borewell Plot',
    nameTe: 'తూర్పు బోరు చేను',
    village: 'Nandivelugu',
    district: 'Guntur',
    totalArea: 3.0,
    soilType: 'Red Sandy Loam',
    soilTypeTe: 'ఎర్ర ఇసుక నేల',
    irrigationSource: 'Solar Borewell',
    irrigationSourceTe: 'సోలార్ బోరు బావి',
    imageUrl: 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 'farm-3',
    userId: 'farmer-2',
    name: 'Adoni Black Cotton Farm',
    nameTe: 'ఆదోని నల్లరేగడి వ్యవసాయ క్షేత్రం',
    village: 'Adoni Rural',
    district: 'Kurnool',
    totalArea: 6.0,
    soilType: 'Deep Black Cotton Soil',
    soilTypeTe: 'లోతైన నల్లరేగడి నేల',
    irrigationSource: 'Solar Borewell & Micro Drip',
    irrigationSourceTe: 'సోలార్ బోరు బావి & డ్రిప్ సేద్యం',
    imageUrl: 'https://images.unsplash.com/photo-1595974482597-4b8da8879bc5?auto=format&fit=crop&w=800&q=80'
  }
];

export const initialCrops: Crop[] = [
  {
    id: 'crop-1',
    farmId: 'farm-1',
    cropType: 'paddy',
    name: 'Paddy (Samba Masuri BPT-5204)',
    nameTe: 'వరి (సాంబ మసూరి BPT-5204)',
    variety: 'BPT-5204',
    cultivationArea: 4.0,
    sowingDate: '2026-07-15',
    expectedHarvestDate: '2026-11-25',
    stage: 'harvesting',
    stageProgress: 88,
    imageUrl: 'https://images.unsplash.com/photo-1536657464919-892534f60d6e?auto=format&fit=crop&w=800&q=80',
    expectedYieldQuintals: 130,
    status: 'active'
  },
  {
    id: 'crop-2',
    farmId: 'farm-1',
    cropType: 'chilli',
    name: 'Guntur Teja Red Chilli',
    nameTe: 'గుంటూరు తేజ ఎర్ర మిరప',
    variety: 'Teja Superior',
    cultivationArea: 1.5,
    sowingDate: '2026-08-10',
    expectedHarvestDate: '2026-12-20',
    stage: 'flowering',
    stageProgress: 65,
    imageUrl: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=800&q=80',
    expectedYieldQuintals: 38,
    status: 'active'
  },
  {
    id: 'crop-3',
    farmId: 'farm-2',
    cropType: 'tomato',
    name: 'Hybrid Tomato (Arka Rakshak)',
    nameTe: 'హైబ్రిడ్ టమోటా (అర్క రక్షక్)',
    variety: 'Arka Rakshak',
    cultivationArea: 1.5,
    sowingDate: '2026-08-01',
    expectedHarvestDate: '2026-11-05',
    stage: 'harvesting',
    stageProgress: 95,
    imageUrl: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=800&q=80',
    expectedYieldQuintals: 75,
    actualHarvestQuintals: 72,
    status: 'active'
  },
  {
    id: 'crop-4',
    farmId: 'farm-2',
    cropType: 'groundnut',
    name: 'Groundnut (Kadiri-6)',
    nameTe: 'వేరుశనగ (కదిరి-6)',
    variety: 'K-6',
    cultivationArea: 1.5,
    sowingDate: '2026-07-20',
    expectedHarvestDate: '2026-11-15',
    stage: 'growing',
    stageProgress: 75,
    imageUrl: 'https://images.unsplash.com/photo-1568283096533-078a24930eb8?auto=format&fit=crop&w=800&q=80',
    expectedYieldQuintals: 28,
    status: 'active'
  },
  {
    id: 'crop-5',
    farmId: 'farm-3',
    cropType: 'groundnut',
    name: 'Kurnool Groundnut (Kadiri-9)',
    nameTe: 'కర్నూలు వేరుశనగ (కదిరి-9)',
    variety: 'Kadiri-9 Special',
    cultivationArea: 3.5,
    sowingDate: '2026-07-10',
    expectedHarvestDate: '2026-11-20',
    stage: 'harvesting',
    stageProgress: 90,
    imageUrl: 'https://images.unsplash.com/photo-1568283096533-078a24930eb8?auto=format&fit=crop&w=800&q=80',
    expectedYieldQuintals: 65,
    status: 'active'
  },
  {
    id: 'crop-6',
    farmId: 'farm-3',
    cropType: 'cotton',
    name: 'Long Staple AP Cotton',
    nameTe: 'పత్తి (బీటీ కాటన్)',
    variety: 'Bollgard-II',
    cultivationArea: 2.5,
    sowingDate: '2026-08-01',
    expectedHarvestDate: '2026-12-30',
    stage: 'flowering',
    stageProgress: 60,
    imageUrl: 'https://images.unsplash.com/photo-1605000797499-95a51c5269ae?auto=format&fit=crop&w=800&q=80',
    expectedYieldQuintals: 30,
    status: 'active'
  }
];

export const initialExpenses: Expense[] = [
  {
    id: 'exp-1',
    farmId: 'farm-1',
    cropId: 'crop-1',
    category: 'seeds',
    title: 'BPT-5204 Foundation Seeds (40 kg)',
    titleTe: 'వరి విత్తనాలు (BPT-5204 40 కేజీలు)',
    amount: 4800,
    date: '2026-07-10',
    notes: 'Certified seed from AP Seeds Corporation'
  },
  {
    id: 'exp-2',
    farmId: 'farm-1',
    cropId: 'crop-1',
    category: 'labour',
    title: 'Transplanting (Naatlu) Labour',
    titleTe: 'నాట్ల కూలీ ఖర్చు (12 మంది మహిళా కూలీలు)',
    amount: 14400,
    date: '2026-07-22',
    notes: '12 workers at ₹1200 per day'
  },
  {
    id: 'exp-3',
    farmId: 'farm-1',
    cropId: 'crop-1',
    category: 'fertilizer',
    title: 'DAP & Potash Fertilizer',
    titleTe: 'డి.ఎ.పి & పొటాష్ ఎరువులు (3 బస్తాలు)',
    amount: 8250,
    date: '2026-08-05',
    notes: 'Purchased from Rythu Bharosa Kendra'
  },
  {
    id: 'exp-4',
    farmId: 'farm-1',
    cropId: 'crop-2',
    category: 'seeds',
    title: 'Teja Chilli Seedlings Tray',
    titleTe: 'తేజ మిరప నారు ట్రేలు',
    amount: 6500,
    date: '2026-08-08',
    notes: 'Nursery tray plants'
  },
  {
    id: 'exp-5',
    farmId: 'farm-1',
    cropId: 'crop-2',
    category: 'pesticides',
    title: 'Neem Oil & Bio-spray for Thrips',
    titleTe: 'తామర పురుగు నివారణకు వేపనూనె & మందులు',
    amount: 4200,
    date: '2026-09-12',
    notes: 'Targeted spraying'
  },
  {
    id: 'exp-6',
    farmId: 'farm-2',
    cropId: 'crop-3',
    category: 'labour',
    title: 'Tomato First Picking Labour',
    titleTe: 'టమోటా మొదటి కోత కూలీలు',
    amount: 5500,
    date: '2026-10-28',
    notes: 'Picked 40 crates'
  },
  {
    id: 'exp-7',
    farmId: 'farm-1',
    cropId: 'crop-1',
    category: 'machinery',
    title: 'Tractor Ploughing & Rotavator',
    titleTe: 'ట్రాక్టర్ దుక్కి మరియు రోటవేటర్ అద్దె',
    amount: 9000,
    date: '2026-07-12',
    notes: '6 hours tractor run'
  },
  {
    id: 'exp-8',
    farmId: 'farm-3',
    cropId: 'crop-5',
    category: 'seeds',
    title: 'Kadiri-9 Groundnut Certified Pods',
    titleTe: 'కదిరి-9 వేరుశనగ విత్తన కాయలు (కర్నూలు)',
    amount: 11200,
    date: '2026-07-08',
    notes: 'Kurnool Agricultural Co-op'
  },
  {
    id: 'exp-9',
    farmId: 'farm-3',
    cropId: 'crop-6',
    category: 'irrigation',
    title: 'Solar Micro Drip Maintenance',
    titleTe: 'డ్రిప్ పైపులు మరియు ఫిల్టర్ల నిర్వహణ',
    amount: 3800,
    date: '2026-08-15',
    notes: 'Micro-irrigation subsidy service'
  }
];

export const initialSales: SaleRevenue[] = [
  {
    id: 'sale-1',
    cropId: 'crop-3',
    cropName: 'Tomato',
    cropNameTe: 'టమోటా',
    quantityQuintals: 35,
    pricePerQuintal: 1480,
    totalAmount: 51800,
    buyer: 'Sri Srinivasa Traders',
    market: 'Tenali Vegetable Market',
    saleDate: '2026-10-30',
    notes: 'High grade lot'
  },
  {
    id: 'sale-2',
    cropId: 'crop-1',
    cropName: 'Paddy',
    cropNameTe: 'వరి',
    quantityQuintals: 50,
    pricePerQuintal: 2360,
    totalAmount: 118000,
    buyer: 'Civil Supplies Procurement Center',
    market: 'Rythu Bharosa Kendra (RBK)',
    saleDate: '2026-04-15',
    notes: 'Previous season rabi sale'
  },
  {
    id: 'sale-3',
    cropId: 'crop-5',
    cropName: 'Groundnut',
    cropNameTe: 'వేరుశనగ',
    quantityQuintals: 25,
    pricePerQuintal: 7200,
    totalAmount: 180000,
    buyer: 'Adoni Oil Mills Syndicate',
    market: 'Adoni Mandi Yard',
    saleDate: '2026-10-25',
    notes: 'High oil content lot'
  }
];

export const initialMandiPrices: MandiPrice[] = [
  {
    id: 'mandi-1',
    commodity: 'Paddy (Common / Sona Masuri)',
    commodityTe: 'వరి (సాంబ మసూరి)',
    cropType: 'paddy',
    state: 'Andhra Pradesh',
    district: 'Guntur',
    market: 'Tenali Grain Market',
    marketTe: 'తెనాలి ధాన్యపు మార్కెట్',
    variety: 'BPT-5204',
    arrivalDate: '2026-11-01',
    minPrice: 2280,
    maxPrice: 2420,
    modalPrice: 2350,
    prevModalPrice: 2320,
    unit: '₹/Quintal',
    isLive: true,
    dataSource: 'AP Marketing Dept (Agmarknet Live)',
    lastUpdated: '1 hour ago',
    distanceKm: 8
  },
  {
    id: 'mandi-2',
    commodity: 'Paddy (Common / Sona Masuri)',
    commodityTe: 'వరి (సాంబ మసూరి)',
    cropType: 'paddy',
    state: 'Andhra Pradesh',
    district: 'Krishna',
    market: 'Vijayawada Market Yard',
    marketTe: 'విజయవాడ మార్కెట్ యార్డ్',
    variety: 'BPT-5204',
    arrivalDate: '2026-11-01',
    minPrice: 2300,
    maxPrice: 2450,
    modalPrice: 2380,
    prevModalPrice: 2360,
    unit: '₹/Quintal',
    isLive: true,
    dataSource: 'AP Marketing Dept',
    lastUpdated: '2 hours ago',
    distanceKm: 34
  },
  {
    id: 'mandi-3',
    commodity: 'Red Chilli (Dry Teja)',
    commodityTe: 'ఎర్ర మిరప (తేజ ఎండుమిర్చి)',
    cropType: 'chilli',
    state: 'Andhra Pradesh',
    district: 'Guntur',
    market: 'Guntur Chilli Yard (Asia Biggest)',
    marketTe: 'గుంటూరు మిర్చి యార్డు',
    variety: 'Teja Grade-A',
    arrivalDate: '2026-11-01',
    minPrice: 18500,
    maxPrice: 21500,
    modalPrice: 20200,
    prevModalPrice: 19800,
    unit: '₹/Quintal',
    isLive: true,
    dataSource: 'Guntur Mirchi Yard Committee',
    lastUpdated: '35 mins ago',
    distanceKm: 18
  },
  {
    id: 'mandi-4',
    commodity: 'Tomato',
    commodityTe: 'టమోటా',
    cropType: 'tomato',
    state: 'Andhra Pradesh',
    district: 'Guntur',
    market: 'Guntur Subzi Mandi',
    marketTe: 'గుంటూరు కూరగాయల మార్కెట్',
    variety: 'Hybrid Hybrid',
    arrivalDate: '2026-11-01',
    minPrice: 1200,
    maxPrice: 1650,
    modalPrice: 1450,
    prevModalPrice: 1520,
    unit: '₹/Quintal',
    isLive: true,
    dataSource: 'AP Agmarknet',
    lastUpdated: '1 hour ago',
    distanceKm: 20
  },
  {
    id: 'mandi-5',
    commodity: 'Tomato',
    commodityTe: 'టమోటా',
    cropType: 'tomato',
    state: 'Andhra Pradesh',
    district: 'Chittoor',
    market: 'Madanapalle Tomato Yard (Asia #1)',
    marketTe: 'మదనపల్లె టమోటా మార్కెట్',
    variety: 'Hybrid Supreme',
    arrivalDate: '2026-11-01',
    minPrice: 1400,
    maxPrice: 1850,
    modalPrice: 1680,
    prevModalPrice: 1600,
    unit: '₹/Quintal',
    isLive: true,
    dataSource: 'Madanapalle AMC',
    lastUpdated: '45 mins ago',
    distanceKm: 310
  },
  {
    id: 'mandi-6',
    commodity: 'Groundnut (Pods with Shell)',
    commodityTe: 'వేరుశనగ (కాయలు)',
    cropType: 'groundnut',
    state: 'Andhra Pradesh',
    district: 'Kurnool',
    market: 'Adoni Market Yard',
    marketTe: 'ఆదోని మార్కెట్ యార్డ్',
    variety: 'K-6 Bold',
    arrivalDate: '2026-11-01',
    minPrice: 6800,
    maxPrice: 7600,
    modalPrice: 7250,
    prevModalPrice: 7100,
    unit: '₹/Quintal',
    isLive: true,
    dataSource: 'Kurnool AMC Agmarknet',
    lastUpdated: '1 hour ago',
    distanceKm: 280
  },
  {
    id: 'mandi-7',
    commodity: 'Cotton (Unginned / Kapas)',
    commodityTe: 'పత్తి (దూది కాయలు)',
    cropType: 'cotton',
    state: 'Andhra Pradesh',
    district: 'Guntur',
    market: 'Guntur Cotton Yard',
    marketTe: 'గుంటూరు పత్తి మార్కెట్',
    variety: 'BT Cotton Long Staple',
    arrivalDate: '2026-11-01',
    minPrice: 6900,
    maxPrice: 7450,
    modalPrice: 7200,
    prevModalPrice: 7150,
    unit: '₹/Quintal',
    isLive: true,
    dataSource: 'CCI & AP AMC',
    lastUpdated: '2 hours ago',
    distanceKm: 22
  }
];

export const initialByProducts: ByProduct[] = [
  {
    id: 'bp-1',
    cropType: 'paddy',
    name: 'Paddy Straw (Baled Rice Straw)',
    nameTe: 'వరి గడ్డి (బేలర్ కట్టలు)',
    description: 'High-value crop residue suitable for dairy fodder, oyster mushroom beds, and biomass pelletization.',
    descriptionTe: 'పాడి పశువుల మేత, పుట్టగొడుగుల పెంపకం మరియు బయోమాస్ ఇంధన కట్టెల తయారీకి అత్యుత్తమ గడ్డి.',
    uses: [
      'Dairy Cattle Fodder (పాడి పశువుల మేత)',
      'Mushroom Cultivation Substrate (పుట్టగొడుగుల సాగు)',
      'Biomass Power Plant Fuel (బయోమాస్ పవర్ ప్లాంట్ ఇంధనం)',
      'Soil Mulching & Organic Manure (నేల తేమ రక్షణ)'
    ],
    usesTe: [
      'పాడి పశువులకు పోషక మేత',
      'పుట్టగొడుగుల (Mushroom) ఉత్పత్తి పడకలు',
      'బయోమాస్ పవర్ ప్లాంట్లకు పెల్లెట్ ఇంధనం',
      'నేలలో తేమను ఆరనివ్వకుండా మల్చింగ్'
    ],
    unit: 'Tons',
    unitTe: 'టన్నులు',
    avgPricePerUnit: 2200,
    yieldPerAcre: 1.8, // 1.8 tons of straw per acre of paddy
    imageUrl: 'https://images.unsplash.com/photo-1595974482597-4b8da8879bc5?auto=format&fit=crop&w=800&q=80',
    verifiedBuyers: [
      {
        id: 'buyer-1',
        name: 'Amaravati Biomass Agro Energy',
        company: 'Amaravati Green Fuels Pvt Ltd',
        location: 'Guntur Industrial Estate',
        phone: '9848123456',
        offeredPrice: 2350,
        verified: true
      },
      {
        id: 'buyer-2',
        name: 'Krishna District Milk Producers Union (Vijaya Dairy)',
        company: 'Vijaya Dairy Fodder Unit',
        location: 'Vijayawada Outskirts',
        phone: '0866-245588',
        offeredPrice: 2200,
        verified: true
      },
      {
        id: 'buyer-3',
        name: 'Sri Lakshmi Organic Mushroom Farm',
        company: 'Lakshmi Agro Biotech',
        location: 'Tenali Highway',
        phone: '9440332211',
        offeredPrice: 2500,
        verified: true
      }
    ]
  },
  {
    id: 'bp-2',
    cropType: 'paddy',
    name: 'Rice Husk',
    nameTe: 'వరి ఊక',
    description: 'Dry protective coating of paddy grains with high calorific value, used in industrial boilers and poultry litter.',
    descriptionTe: 'రైస్ మిల్లులలో ధాన్యం పొట్టు, పౌల్ట్రీ ఫారాలు మరియు బాయిలర్లలో అత్యధిక డిమాండ్ ఉన్న ఇంధనం.',
    uses: [
      'Industrial Boiler Fuel',
      'Poultry Farm Bedding',
      'Silica Ash Extraction for Cement'
    ],
    usesTe: [
      'రైస్ మిల్లులు & ఫ్యాక్టరీ బాయిలర్ల ఇంధనం',
      'కోళ్ల ఫారాలలో నేల బెడ్డింగ్',
      'సిమెంట్ తయారీకి సిలికా బూడిద'
    ],
    unit: 'Tons',
    unitTe: 'టన్నులు',
    avgPricePerUnit: 2600,
    yieldPerAcre: 0.6,
    imageUrl: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=800&q=80',
    verifiedBuyers: [
      {
        id: 'buyer-4',
        name: 'Coastal Bio-Energy Pellets',
        company: 'Coastal Energy Corp',
        location: 'Guntur Rural',
        phone: '9849201122',
        offeredPrice: 2700,
        verified: true
      }
    ]
  },
  {
    id: 'bp-3',
    cropType: 'groundnut',
    name: 'Groundnut Shells & Haulms',
    nameTe: 'వేరుశనగ పొట్టు & వేరుశనగ తీగ (మేత)',
    description: 'Groundnut haulms serve as premier protein-rich livestock fodder; shells make dense calorific briquettes.',
    descriptionTe: 'వేరుశనగ తీగ ఆకులు పాడి గేదెలకు అత్యధిక పాల దిగుబడినిచ్చే బలవర్ధక మేత, పొట్టు ఇంధనంగా అమ్ముడవుతుంది.',
    uses: [
      'High-Protein Cattle Feed (ఆవు/గేదెలకు బలమైన పచ్చి/ఎండు మేత)',
      'Biomass Briquettes (బొగ్గు ప్రత్యామ్నాయ ఇంధనం)'
    ],
    usesTe: [
      'పాడి పశువులకు అధిక ప్రొటీన్ గల పౌష్టిక మేత',
      'బాయిలర్ల కొరకు బయోమాస్ బ్రిక్వెట్స్'
    ],
    unit: 'Tons',
    unitTe: 'టన్నులు',
    avgPricePerUnit: 3400,
    yieldPerAcre: 1.2,
    imageUrl: 'https://images.unsplash.com/photo-1568283096533-078a24930eb8?auto=format&fit=crop&w=800&q=80',
    verifiedBuyers: [
      {
        id: 'buyer-5',
        name: 'Rayalaseema Cattle Feed Center',
        company: 'Kurnool Feed Mills',
        location: 'Kurnool Hub',
        phone: '9441887766',
        offeredPrice: 3500,
        verified: true
      }
    ]
  },
  {
    id: 'bp-4',
    cropType: 'sugarcane',
    name: 'Sugarcane Bagasse & Tops',
    nameTe: 'చెరకు పిప్పి & చెరకు ఆకు (తోపు)',
    description: 'Fibrous matter left after sugarcane crushing, bought widely by pulp & paper mills and power co-gen plants.',
    descriptionTe: 'పేపర్ మిల్లులు మరియు పవర్ ప్లాంట్లకు అత్యవసర ముడిసరుకు.',
    uses: [
      'Paper & Eco-Plate Manufacturing',
      'Co-generation Thermal Power'
    ],
    usesTe: [
      'పేపర్ మరియు పర్యావరణ అనుకూల ప్లేట్ల తయారీ',
      'విద్యుత్ ఉత్పత్తి ప్లాంట్లలో ఇంధనం'
    ],
    unit: 'Tons',
    unitTe: 'టన్నులు',
    avgPricePerUnit: 2400,
    yieldPerAcre: 4.5,
    imageUrl: 'https://images.unsplash.com/photo-1550989460-0adf9ea622e2?auto=format&fit=crop&w=800&q=80',
    verifiedBuyers: [
      {
        id: 'buyer-6',
        name: 'Andhra Paper Limited Agent',
        company: 'AP Paper Mills Aggregator',
        location: 'Rajahmundry / Krishna Depot',
        phone: '9848554433',
        offeredPrice: 2450,
        verified: true
      }
    ]
  }
];

export const initialAnnouncements: AgriculturalAnnouncement[] = [
  {
    id: 'ann-1',
    title: 'Rain Alert: Heavy rains expected in Coastal AP on Nov 4-5',
    titleTe: 'తుఫాను హెచ్చరిక: నవంబర్ 4-5 తేదీలలో కోస్తా జిల్లాలలో భారీ వర్షాలు',
    content: 'Farmers are advised to delay pesticide sprays, clear drainage channels in paddy fields, and secure harvested grain bags in elevated sheds.',
    contentTe: 'రైతులు పురుగుమందుల పిచికారీ నిలిపివేయాలని, వరి చేలలో మురుగు కాలువలను సరిచేసుకోవాలని, కోసిన ధాన్యాన్ని తడవకుండా సురక్షిత షెడ్లలో ఉంచాలని వ్యవసాయ శాఖ విజ్ఞప్తి చేస్తోంది.',
    date: '2026-11-01',
    author: 'Commissioner of Agriculture, AP',
    severity: 'urgent',
    active: true
  },
  {
    id: 'ann-2',
    title: 'Subsidized Micro-Irrigation Drip Kits available at Rythu Bharosa Kendras (RBKs)',
    titleTe: 'రైతు భరోసా కేంద్రాలలో రాయితీపై డ్రిప్ ఇరిగేషన్ పరికరాలు',
    content: '90% subsidy for small and marginal farmers on drip and sprinkler sets. Visit your local RBK before Nov 15 with Aadhaar and Pattadar Passbook.',
    contentTe: 'సన్న, చిన్నకారు రైతులకు 90% సబ్సిడీపై డ్రిప్ సెట్లు మంజూరు. సమీప ఆర్బీకే (RBK) వద్ద నవంబర్ 15 లోపు ఆధార్ మరియు పట్టాదారు పాస్ పుస్తకంతో దరఖాస్తు చేసుకోండి.',
    date: '2026-10-28',
    author: 'AP Micro Irrigation Project (APMIP)',
    severity: 'normal',
    active: true
  }
];

export const initialAuditLogs: SystemAuditLog[] = [
  {
    id: 'log-1',
    timestamp: '2026-11-01 10:15:22',
    user: 'system_cron',
    action: 'Mandi Price Feed Ingestion',
    status: 'SUCCESS',
    details: 'Synced 18 market yards from AGMARKNET API successfully.'
  },
  {
    id: 'log-2',
    timestamp: '2026-11-01 10:00:00',
    user: 'system_cron',
    action: 'Open-Meteo Weather Sync',
    status: 'SUCCESS',
    details: 'Updated hourly and 7-day forecast for 13 AP Districts.'
  },
  {
    id: 'log-3',
    timestamp: '2026-10-31 16:45:10',
    user: 'farmer-1 (Ramayya)',
    action: 'Crop Sale Recorded',
    status: 'SUCCESS',
    details: 'Logged sale of 35 quintals Tomato at ₹1480/qtl.'
  }
];
