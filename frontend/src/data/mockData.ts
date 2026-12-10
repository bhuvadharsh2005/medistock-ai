export type InventoryStatus = 'Healthy' | 'Low Stock' | 'Critical' | 'Near Expiry';

export interface InventoryBatch {
  readonly id: string;
  readonly name: string;
  readonly category: string;
  readonly facility: string;
  readonly batch: string;
  readonly qty: number;
  readonly daily: number;
  readonly expiry: string;
  readonly status: InventoryStatus;
  readonly supplier: string;
  readonly lead: number;
}

export const INITIAL_INVENTORY: readonly InventoryBatch[] = [
  {
    id: 'MED-104',
    name: 'Insulin Glargine 100U/mL',
    category: 'Endocrinology',
    facility: 'Metro General',
    batch: 'B-2026-412',
    qty: 45,
    daily: 15,
    expiry: 'Mar 18, 2027',
    status: 'Critical',
    supplier: 'NovoCare Bio',
    lead: 6,
  },
  {
    id: 'MED-218',
    name: 'Amoxicillin 500mg Caps',
    category: 'Antibiotics',
    facility: 'Northside Hub',
    batch: 'B-2026-779',
    qty: 1420,
    daily: 48,
    expiry: 'Aug 22, 2027',
    status: 'Healthy',
    supplier: 'MedCore Pharma',
    lead: 4,
  },
  {
    id: 'MED-305',
    name: 'Ceftriaxone 1g Vial',
    category: 'Antibiotics',
    facility: 'Mercy Valley',
    batch: 'B-2026-882',
    qty: 190,
    daily: 12,
    expiry: 'Dec 13, 2026',
    status: 'Near Expiry',
    supplier: 'Apex Generics',
    lead: 5,
  },
  {
    id: 'MED-412',
    name: 'Epinephrine 1mg/mL',
    category: 'Emergency',
    facility: 'St. Jude Regional',
    batch: 'B-2026-509',
    qty: 320,
    daily: 18,
    expiry: 'May 04, 2027',
    status: 'Healthy',
    supplier: 'VitalRx Labs',
    lead: 3,
  },
  {
    id: 'MED-509',
    name: 'Atorvastatin 20mg Tabs',
    category: 'Cardiovascular',
    facility: 'Metro General',
    batch: 'B-2026-615',
    qty: 110,
    daily: 22,
    expiry: 'Jul 19, 2027',
    status: 'Low Stock',
    supplier: 'MedCore Pharma',
    lead: 5,
  },
  {
    id: 'MED-620',
    name: 'Heparin Sodium 5000U',
    category: 'Cardiovascular',
    facility: 'St. Jude Regional',
    batch: 'B-2026-331',
    qty: 840,
    daily: 24,
    expiry: 'Jan 12, 2027',
    status: 'Healthy',
    supplier: 'BioHealth Inc.',
    lead: 4,
  },
];

export interface StockoutRiskItem {
  readonly medicine: string;
  readonly facility: string;
  readonly currentStock: string;
  readonly dailyUse: string;
  readonly daysLeft: string;
  readonly leadTime: string;
  readonly stockoutDate: string;
  readonly riskLevel: 'Critical' | 'High' | 'Medium';
  readonly explanation: string;
}

export const STOCKOUT_RISK_QUEUE: readonly StockoutRiskItem[] = [
  {
    medicine: 'Insulin Glargine 100U/mL',
    facility: 'Metro General',
    currentStock: '45 units',
    dailyUse: '15/day',
    daysLeft: '3 days',
    leadTime: '6 days',
    stockoutDate: 'Dec 10, 2026',
    riskLevel: 'Critical',
    explanation:
      'Metro General Hospital is predicted to run out in 3 days (Dec 10) because 45 remaining units cannot cover 15 units/day demand during the 6-day supplier lead time.',
  },
  {
    medicine: 'Atorvastatin 20mg Tabs',
    facility: 'Metro General',
    currentStock: '110 units',
    dailyUse: '22/day',
    daysLeft: '5 days',
    leadTime: '5 days',
    stockoutDate: 'Dec 12, 2026',
    riskLevel: 'High',
    explanation:
      'Metro General has 110 units with 22 units/day consumption, leaving 5 days of coverage which matches the 5-day supplier lead time.',
  },
  {
    medicine: 'Azithromycin 250mg',
    facility: 'Mercy Valley',
    currentStock: '140 units',
    dailyUse: '20/day',
    daysLeft: '7 days',
    leadTime: '4 days',
    stockoutDate: 'Dec 14, 2026',
    riskLevel: 'Medium',
    explanation:
      'Mercy Valley Clinic shows a 18% seasonal demand spike; 140 units cover 7 days against a 4-day lead time.',
  },
];

export interface ProcurementOrder {
  readonly medicine: string;
  readonly facility: string;
  readonly stock: number;
  readonly demand30d: number;
  readonly safety: number;
  readonly reorderPt: number;
  readonly transferCredit: number;
  readonly orderQty: number;
  readonly priority: 'Urgent' | 'High' | 'Standard';
}

export const PROCUREMENT_ORDERS: readonly ProcurementOrder[] = [
  {
    medicine: 'Insulin Glargine 100U/mL',
    facility: 'Metro General',
    stock: 45,
    demand30d: 450,
    safety: 90,
    reorderPt: 180,
    transferCredit: 25,
    orderQty: 470,
    priority: 'Urgent',
  },
  {
    medicine: 'Atorvastatin 20mg Tabs',
    facility: 'Metro General',
    stock: 110,
    demand30d: 660,
    safety: 120,
    reorderPt: 230,
    transferCredit: 0,
    orderQty: 670,
    priority: 'High',
  },
  {
    medicine: 'Azithromycin 250mg',
    facility: 'Mercy Valley',
    stock: 140,
    demand30d: 600,
    safety: 100,
    reorderPt: 180,
    transferCredit: 0,
    orderQty: 560,
    priority: 'Standard',
  },
];
