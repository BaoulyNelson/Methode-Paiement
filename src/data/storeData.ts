import { BarcodeFormat } from '../utils/barcode';
import prodLaptopImg from '../assets/images/prod_laptop_pro_1797654313927.jpg';
import prodPhoneImg from '../assets/images/prod_smartphone_x_1797654313814.jpg';
import prodHeadphonesImg from '../assets/images/prod_headphones_anc_1797654313454.jpg';
import prodPosTerminalImg from '../assets/images/prod_pos_terminal_1797654314593.jpg';
import prodScannerImg from '../assets/images/prod_barcode_scanner_1797654315465.jpg';
import prodCoffeeImg from '../assets/images/prod_coffee_haiti_1797654315883.jpg';

export const DEFAULT_HTG_RATE = 133.5;

export interface StoreProduct {
  id: string;
  name: string;
  brand: string;
  category: string;
  priceUsd: number;
  costPriceUsd?: number;
  stock: number;
  minStock?: number;
  published?: boolean;
  sku: string;
  manufacturerBarcode?: string;
  internalBarcode: string;
  barcodeFormat: BarcodeFormat;
  description: string;
  imageUrl?: string;
  featured?: boolean;
  source?: 'Catalogue local' | 'DummyJSON' | 'Open Food Facts' | 'Manuel';
}

export interface StoreCategory {
  id: string;
  name: string;
  description: string;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  address?: string;
  notes?: string;
  createdAt: string;
}

export interface Supplier {
  id: string;
  name: string;
  contactName: string;
  phone: string;
  email: string;
  city: string;
  specialty: string;
}

export interface StockMovement {
  id: string;
  productId: string;
  productName: string;
  delta: number;
  reason: string;
  reference?: string;
  createdAt: string;
}

export interface PromoCode {
  id: string;
  code: string;
  type: 'percent' | 'fixed';
  value: number;
  minOrderUsd: number;
  active: boolean;
  usageCount: number;
  description: string;
}

export interface StoreSettings {
  storeName: string;
  tagline: string;
  phone: string;
  email: string;
  address: string;
  htgRate: number;
  defaultTaxPct: number;
  lowStockDefault: number;
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export interface OnlineSuggestion {
  id: string;
  source: 'DummyJSON' | 'Open Food Facts';
  name: string;
  brand: string;
  category: string;
  description: string;
  estimatedPriceUsd: number | null;
  manufacturerBarcode: string | null;
  barcodeFormat: 'EAN13' | 'UPC' | 'EAN8' | 'CODE128';
  imageUrl: string | null;
  sku: string | null;
}

export type PosPaymentMethodId =
  | 'cash'
  | 'card'
  | 'transfer_sogebank_gds'
  | 'transfer_sogebank_us'
  | 'transfer_unibank_us'
  | 'transfer_zelle'
  | 'check'
  | 'moncash'
  | 'natcash';

export interface PosPaymentLeg {
  id: string;
  method: PosPaymentMethodId;
  label: string;
  amountUsd: number;
  currency: 'USD' | 'HTG';
  amountInCurrency: number;
  reference?: string;
  bankName?: string;
  checkNumber?: string;
  tenderedUsd?: number;
  changeUsd?: number;
  tenderedInCurrency?: number;
  changeInCurrency?: number;
}

export type OrderStatus =
  | 'paid'
  | 'pending_verification'
  | 'preparing'
  | 'delivered'
  | 'refunded';

export interface CompletedOrder {
  id: string;
  channel: 'ecommerce' | 'pos';
  createdAt: string;
  customerId?: string;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  deliveryMode?: 'delivery' | 'pickup';
  shippingAddress?: string;
  promoCode?: string;
  items: Array<{
    productId: string;
    name: string;
    quantity: number;
    unitPriceUsd: number;
    barcode: string;
  }>;
  subtotalUsd: number;
  discountUsd: number;
  taxUsd: number;
  totalUsd: number;
  payments: PosPaymentLeg[];
  status: OrderStatus;
}

export const INITIAL_SETTINGS: StoreSettings = {
  storeName: 'PayFlow Store',
  tagline: 'Électronique, matériel POS & commerce connecté',
  phone: '+509 3700 4512',
  email: 'contact@payflow-store.ht',
  address: 'Pétion-Ville, Port-au-Prince, Haïti',
  htgRate: 133.5,
  defaultTaxPct: 0,
  lowStockDefault: 8,
};

export const INITIAL_CATEGORIES: StoreCategory[] = [
  { id: 'cat-info', name: 'Informatique', description: 'Ordinateurs portables et périphériques' },
  { id: 'cat-tel', name: 'Téléphonie', description: 'Smartphones et accessoires mobiles' },
  { id: 'cat-elec', name: 'Électronique', description: 'Audio, casques et équipements connectés' },
  { id: 'cat-pos', name: 'Matériel POS', description: 'Terminaux de caisse, scanners, imprimantes et étiquettes' },
  { id: 'cat-food', name: 'Alimentation', description: 'Produits de détail et épicerie avec EAN-13' },
];

export const INITIAL_PRODUCTS: StoreProduct[] = [
  {
    id: 'prod-laptop-14',
    name: 'Ordinateur portable Pro 14"',
    brand: 'NovaTech',
    category: 'Informatique',
    priceUsd: 500,
    costPriceUsd: 370,
    stock: 14,
    minStock: 5,
    published: true,
    sku: 'NT-LAP-14512',
    manufacturerBarcode: '0840123456784',
    internalBarcode: '2001000001421',
    barcodeFormat: 'EAN13',
    description: 'Châssis aluminium 14", 16 Go RAM, SSD NVMe 512 Go et garantie atelier 2 ans.',
    imageUrl: prodLaptopImg,
    featured: true,
    source: 'Catalogue local',
  },
  {
    id: 'prod-phone-ti',
    name: 'Smartphone Titanium 256 Go',
    brand: 'Aether Mobile',
    category: 'Téléphonie',
    priceUsd: 690,
    costPriceUsd: 515,
    stock: 9,
    minStock: 5,
    published: true,
    sku: 'AE-PHN-256T',
    manufacturerBarcode: '0194253401186',
    internalBarcode: '2001000002565',
    barcodeFormat: 'EAN13',
    description: 'Écran OLED 6,3" 120 Hz, double SIM, USB-C rapide et autonomie journée complète.',
    imageUrl: prodPhoneImg,
    featured: true,
    source: 'Catalogue local',
  },
  {
    id: 'prod-anc-head',
    name: 'Casque audio sans fil ANC Studio',
    brand: 'Klangwerk',
    category: 'Électronique',
    priceUsd: 149,
    costPriceUsd: 92,
    stock: 22,
    minStock: 6,
    published: true,
    sku: 'KW-AUD-900',
    manufacturerBarcode: '4006381333931',
    internalBarcode: '2001000009009',
    barcodeFormat: 'EAN13',
    description: 'Réduction active du bruit, coussinets cuir souple et 38 heures d’écoute Bluetooth 5.3.',
    imageUrl: prodHeadphonesImg,
    featured: true,
    source: 'Catalogue local',
  },
  {
    id: 'prod-pos-term',
    name: 'Terminal Caisse Tactile POS',
    brand: 'ClairLivre Hardware',
    category: 'Matériel POS',
    priceUsd: 380,
    costPriceUsd: 265,
    stock: 6,
    minStock: 8,
    published: true,
    sku: 'CL-POS-T15',
    manufacturerBarcode: '5901234123457',
    internalBarcode: 'CL-POS-0015',
    barcodeFormat: 'CODE128',
    description: 'Écran capacitif 15" double face avec lecteur NFC sans contact intégré pour comptoir.',
    imageUrl: prodPosTerminalImg,
    featured: true,
    source: 'Catalogue local',
  },
  {
    id: 'prod-scan-2d',
    name: 'Lecteur code-barres sans fil 2D',
    brand: 'ClairLivre Hardware',
    category: 'Matériel POS',
    priceUsd: 68,
    costPriceUsd: 38,
    stock: 19,
    minStock: 8,
    published: true,
    sku: 'CL-SCN-2D4',
    manufacturerBarcode: '036000291452',
    internalBarcode: '2002000000689',
    barcodeFormat: 'UPC',
    description: 'Douchette ergonomique USB & Bluetooth avec base de charge. Lit EAN-13, UPC-A, Code 128 et QR.',
    imageUrl: prodScannerImg,
    source: 'Catalogue local',
  },
  {
    id: 'prod-coffee-ht',
    name: 'Café torréfié des montagnes (500 g)',
    brand: 'Maison Jacmel',
    category: 'Alimentation',
    priceUsd: 12.5,
    costPriceUsd: 7.2,
    stock: 48,
    minStock: 12,
    published: true,
    sku: 'MJ-CAF-500G',
    manufacturerBarcode: '3017620422003',
    internalBarcode: '2003000005004',
    barcodeFormat: 'EAN13',
    description: 'Grains 100 % Arabica d’altitude, torréfaction artisanale moyenne, sachet refermable hermétique.',
    imageUrl: prodCoffeeImg,
    source: 'Catalogue local',
  },
  {
    id: 'prod-printer-th',
    name: 'Imprimante thermique tickets 80 mm',
    brand: 'ClairLivre Hardware',
    category: 'Matériel POS',
    priceUsd: 115,
    costPriceUsd: 72,
    stock: 4,
    minStock: 6,
    published: true,
    sku: 'CL-PRT-80E',
    manufacturerBarcode: '6942001234562',
    internalBarcode: 'CL-PRT-80E',
    barcodeFormat: 'CODE128',
    description: 'Coupe-papier automatique, interface USB / Ethernet / RJ11 pour tiroir-caisse.',
    source: 'Catalogue local',
  },
  {
    id: 'prod-label-pack',
    name: 'Lot 10 rouleaux étiquettes code-barres',
    brand: 'PrintPack Pro',
    category: 'Matériel POS',
    priceUsd: 24,
    costPriceUsd: 13,
    stock: 35,
    minStock: 10,
    published: true,
    sku: 'PP-LBL-5030',
    manufacturerBarcode: '012345678905',
    internalBarcode: '10200000050305',
    barcodeFormat: 'ITF14',
    description: 'Étiquettes thermiques adhésives 50 × 30 mm compatibles imprimantes codes-barres standards.',
    source: 'Catalogue local',
  },
];

export const INITIAL_CUSTOMERS: Customer[] = [
  {
    id: 'cust-1',
    name: 'Jean-Baptiste Pierre',
    email: 'jb.pierre@entreprise.ht',
    phone: '+509 3612 4480',
    city: 'Port-au-Prince',
    address: 'Rue Panaméricaine #42, Pétion-Ville',
    notes: 'Client pro régulier · achats matériel POS',
    createdAt: '2026-10-12T10:00:00.000Z',
  },
  {
    id: 'cust-2',
    name: 'Marie-Chantal Joseph',
    email: 'mc.joseph@boutique-nord.ht',
    phone: '+509 4288 1903',
    city: 'Cap-Haïtien',
    address: 'Boulevard du Front de Mer',
    notes: 'Préfère les virements Sogebank US',
    createdAt: '2026-11-02T14:30:00.000Z',
  },
  {
    id: 'cust-3',
    name: 'Kervens Desir',
    email: 'k.desir@gmail.com',
    phone: '+509 3841 7721',
    city: 'Delmas',
    address: 'Delmas 33, Impasse des Lilas',
    notes: 'Paiements fréquents MonCash',
    createdAt: '2026-11-28T09:15:00.000Z',
  },
];

export const INITIAL_SUPPLIERS: Supplier[] = [
  {
    id: 'sup-1',
    name: 'Caribbean Tech Distribution',
    contactName: 'David Laurent',
    phone: '+1 305 555 0194',
    email: 'sales@caribbeantech.example',
    city: 'Miami, FL',
    specialty: 'Ordinateurs, smartphones & audio',
  },
  {
    id: 'sup-2',
    name: 'ClairLivre Hardware Import',
    contactName: 'Nadine Charles',
    phone: '+509 2813 4400',
    email: 'achats@clairlivre-hw.example',
    city: 'Port-au-Prince',
    specialty: 'Terminaux POS, imprimantes thermiques & scanners',
  },
  {
    id: 'sup-3',
    name: 'Coopérative Caféière du Sud-Est',
    contactName: 'Wilson Alexis',
    phone: '+509 3490 2211',
    email: 'contact@cafe-jacmel.example',
    city: 'Jacmel',
    specialty: 'Café torréfié & produits artisanaux',
  },
];

export const INITIAL_PROMOS: PromoCode[] = [
  {
    id: 'promo-1',
    code: 'BIENVENUE10',
    type: 'percent',
    value: 10,
    minOrderUsd: 50,
    active: true,
    usageCount: 14,
    description: '10 % de remise dès 50 USD d’achat',
  },
  {
    id: 'promo-2',
    code: 'POS25',
    type: 'fixed',
    value: 25,
    minOrderUsd: 200,
    active: true,
    usageCount: 6,
    description: '25 USD offerts sur les commandes dès 200 USD',
  },
];

const daysAgoIso = (days: number, hour = 11) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, 20, 0, 0);
  return d.toISOString();
};

export const INITIAL_ORDERS: CompletedOrder[] = [
  {
    id: 'WEB-2026-4102',
    channel: 'ecommerce',
    createdAt: daysAgoIso(5, 14),
    customerId: 'cust-1',
    customerName: 'Jean-Baptiste Pierre',
    customerEmail: 'jb.pierre@entreprise.ht',
    deliveryMode: 'delivery',
    shippingAddress: 'Rue Panaméricaine #42, Pétion-Ville',
    items: [
      {
        productId: 'prod-laptop-14',
        name: 'Ordinateur portable Pro 14"',
        quantity: 1,
        unitPriceUsd: 500,
        barcode: '0840123456784',
      },
    ],
    subtotalUsd: 500,
    discountUsd: 0,
    taxUsd: 0,
    totalUsd: 500,
    payments: [
      {
        id: 'leg-seed-1',
        method: 'card',
        label: 'Carte Visa •••• 4242',
        amountUsd: 500,
        currency: 'USD',
        amountInCurrency: 500,
        reference: 'AUTH-901244',
      },
    ],
    status: 'delivered',
  },
  {
    id: 'POS-2026-3188',
    channel: 'pos',
    createdAt: daysAgoIso(4, 10),
    customerId: 'cust-3',
    customerName: 'Kervens Desir',
    items: [
      {
        productId: 'prod-anc-head',
        name: 'Casque audio sans fil ANC Studio',
        quantity: 1,
        unitPriceUsd: 149,
        barcode: '4006381333931',
      },
      {
        productId: 'prod-coffee-ht',
        name: 'Café torréfié des montagnes (500 g)',
        quantity: 2,
        unitPriceUsd: 12.5,
        barcode: '3017620422003',
      },
    ],
    subtotalUsd: 174,
    discountUsd: 0,
    taxUsd: 0,
    totalUsd: 174,
    payments: [
      {
        id: 'leg-seed-2',
        method: 'cash',
        label: 'Espèces (USD)',
        amountUsd: 100,
        currency: 'USD',
        amountInCurrency: 100,
      },
      {
        id: 'leg-seed-3',
        method: 'moncash',
        label: 'Moncash',
        amountUsd: 74,
        currency: 'HTG',
        amountInCurrency: 9879,
        reference: 'MC-8840121',
      },
    ],
    status: 'paid',
  },
  {
    id: 'WEB-2026-4190',
    channel: 'ecommerce',
    createdAt: daysAgoIso(2, 16),
    customerId: 'cust-2',
    customerName: 'Marie-Chantal Joseph',
    customerEmail: 'mc.joseph@boutique-nord.ht',
    deliveryMode: 'delivery',
    shippingAddress: 'Boulevard du Front de Mer, Cap-Haïtien',
    items: [
      {
        productId: 'prod-pos-term',
        name: 'Terminal Caisse Tactile POS',
        quantity: 1,
        unitPriceUsd: 380,
        barcode: '5901234123457',
      },
      {
        productId: 'prod-scan-2d',
        name: 'Lecteur code-barres sans fil 2D',
        quantity: 1,
        unitPriceUsd: 68,
        barcode: '036000291452',
      },
    ],
    subtotalUsd: 448,
    discountUsd: 25,
    taxUsd: 0,
    totalUsd: 423,
    promoCode: 'POS25',
    payments: [
      {
        id: 'leg-seed-4',
        method: 'transfer_sogebank_us',
        label: 'Virement Sogebank US',
        amountUsd: 423,
        currency: 'USD',
        amountInCurrency: 423,
        reference: 'SOG-US-44102',
      },
    ],
    status: 'pending_verification',
  },
  {
    id: 'POS-2026-3204',
    channel: 'pos',
    createdAt: daysAgoIso(1, 13),
    customerName: 'Client comptoir',
    items: [
      {
        productId: 'prod-phone-ti',
        name: 'Smartphone Titanium 256 Go',
        quantity: 1,
        unitPriceUsd: 690,
        barcode: '0194253401186',
      },
    ],
    subtotalUsd: 690,
    discountUsd: 0,
    taxUsd: 0,
    totalUsd: 690,
    payments: [
      {
        id: 'leg-seed-5',
        method: 'check',
        label: 'Chèque Unibank',
        amountUsd: 690,
        currency: 'USD',
        amountInCurrency: 690,
        bankName: 'Unibank',
        checkNumber: '0004821',
      },
    ],
    status: 'pending_verification',
  },
  {
    id: 'POS-2026-3219',
    channel: 'pos',
    createdAt: daysAgoIso(0, 9),
    customerId: 'cust-1',
    customerName: 'Jean-Baptiste Pierre',
    items: [
      {
        productId: 'prod-printer-th',
        name: 'Imprimante thermique tickets 80 mm',
        quantity: 2,
        unitPriceUsd: 115,
        barcode: '6942001234562',
      },
      {
        productId: 'prod-label-pack',
        name: 'Lot 10 rouleaux étiquettes code-barres',
        quantity: 3,
        unitPriceUsd: 24,
        barcode: '012345678905',
      },
    ],
    subtotalUsd: 302,
    discountUsd: 0,
    taxUsd: 0,
    totalUsd: 302,
    payments: [
      {
        id: 'leg-seed-6',
        method: 'cash',
        label: 'Espèces (USD)',
        amountUsd: 302,
        currency: 'USD',
        amountInCurrency: 302,
        tenderedUsd: 320,
        changeUsd: 18,
      },
    ],
    status: 'paid',
  },
];

export const INITIAL_MOVEMENTS: StockMovement[] = [
  {
    id: 'mov-1',
    productId: 'prod-pos-term',
    productName: 'Terminal Caisse Tactile POS',
    delta: 10,
    reason: 'Réception fournisseur',
    reference: 'BL-CLH-2026-08',
    createdAt: daysAgoIso(6, 9),
  },
  {
    id: 'mov-2',
    productId: 'prod-laptop-14',
    productName: 'Ordinateur portable Pro 14"',
    delta: -1,
    reason: 'Vente E-commerce',
    reference: 'WEB-2026-4102',
    createdAt: daysAgoIso(5, 14),
  },
  {
    id: 'mov-3',
    productId: 'prod-printer-th',
    productName: 'Imprimante thermique tickets 80 mm',
    delta: -2,
    reason: 'Vente Caisse POS',
    reference: 'POS-2026-3219',
    createdAt: daysAgoIso(0, 9),
  },
];

export const MANUAL_METHODS_META = [
  {
    id: 'moncash' as const,
    name: 'Moncash',
    rate: 133.5,
    currency: 'HTG' as const,
    rateLabel: '1 USD = 133.50 HTG',
    beneficiary: 'PayFlow Store / ClairLivre SARL',
    accountLabel: 'Numéro marchand MonCash',
    accountValue: '+509 3700 4512',
    instructions: 'Composez *202# ou ouvrez l’app MonCash, envoyez le montant exact en HTG puis saisissez l’ID de transaction.',
    referencePlaceholder: 'Ex. MC-9482015',
  },
  {
    id: 'natcash' as const,
    name: 'Natcash',
    rate: 133.5,
    currency: 'HTG' as const,
    rateLabel: '1 USD = 133.50 HTG',
    beneficiary: 'PayFlow Store / ClairLivre SARL',
    accountLabel: 'Compte NatCash Marchand',
    accountValue: '+509 4120 8890',
    instructions: 'Effectuez le transfert depuis NatCash en HTG et reportez le numéro de confirmation.',
    referencePlaceholder: 'Ex. NC-6620193',
  },
  {
    id: 'sogebank_gds' as const,
    name: 'Sogebank GDS',
    rate: 133.0,
    currency: 'HTG' as const,
    rateLabel: '1 USD = 133.00 HTG',
    beneficiary: 'PayFlow Store / ClairLivre SARL',
    accountLabel: 'Compte Sogebank (Gourdes)',
    accountValue: '110-045892-1 (HTG)',
    instructions: 'Réalisez le virement ou dépôt en gourdes (HTG) sur ce compte puis indiquez la référence du bordereau.',
    referencePlaceholder: 'Ex. SOG-GDS-30194',
  },
  {
    id: 'sogebank_us' as const,
    name: 'Sogebank US',
    rate: 1.0,
    currency: 'USD' as const,
    rateLabel: '1 USD = 1.00 USD',
    beneficiary: 'PayFlow Store / ClairLivre SARL',
    accountLabel: 'Compte Sogebank (Dollars US)',
    accountValue: '210-098431-7 (USD)',
    instructions: 'Effectuez le virement en USD vers ce compte Sogebank US et renseignez le numéro de référence.',
    referencePlaceholder: 'Ex. SOG-US-77120',
  },
  {
    id: 'unibank_us' as const,
    name: 'Unibank US',
    rate: 1.0,
    currency: 'USD' as const,
    rateLabel: '1 USD = 1.00 USD',
    beneficiary: 'PayFlow Store / ClairLivre SARL',
    accountLabel: 'Compte Unibank (Dollars US)',
    accountValue: '305-221490-4 (USD)',
    instructions: 'Transférez le montant exact en USD via Unibank Online ou en succursale puis indiquez la référence.',
    referencePlaceholder: 'Ex. UNI-US-55012',
  },
  {
    id: 'zelle_usd' as const,
    name: 'ZELLE USD',
    rate: 1.0,
    currency: 'USD' as const,
    rateLabel: '1 USD = 1.00 USD',
    beneficiary: 'ClairLivre Payments LLC',
    accountLabel: 'E-mail Zelle officiel',
    accountValue: 'paiements@clairlivre-demo.com',
    instructions: 'Envoyez le montant exact en USD via Zelle et indiquez le code de confirmation Zelle.',
    referencePlaceholder: 'Ex. ZEL-8841920',
  },
];

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; colorClass: string }
> = {
  pending_verification: { label: 'À vérifier', colorClass: 'text-[#B45309] bg-[#FFFBEB]' },
  paid: { label: 'Payée', colorClass: 'text-[#047857] bg-[#ECFDF5]' },
  preparing: { label: 'En préparation', colorClass: 'text-[#1D4ED8] bg-[#EFF6FF]' },
  delivered: { label: 'Livrée', colorClass: 'text-[#0F172A] bg-[#F1F5F9]' },
  refunded: { label: 'Remboursée', colorClass: 'text-[#B91C1C] bg-[#FEF2F2]' },
};

export const formatUsd = (amount: number): string =>
  `${amount.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD`;

export const formatHtg = (amount: number): string =>
  `${amount.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} HTG`;
