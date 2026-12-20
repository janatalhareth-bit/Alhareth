export type Language = 'ar' | 'en';
export type ThemeMode = 'light' | 'dark';
export type Currency = 'IQD' | 'USD';

export type NavSection =
  | 'dashboard'
  | 'erp'
  | 'quotes'
  | 'catalog'
  | 'suppliers'
  | 'branches'
  | 'ai-hub'
  | 'video-studio'
  | 'image-studio'
  | 'social'
  | 'free-ai'
  | 'settings';

export type ProductCategory =
  | 'iranian_pumps'
  | 'turkish_pumps'
  | 'submersible_pumps'
  | 'oil_pumps'
  | 'bitumen_pumps'
  | 'grease_pumps'
  | 'electric_motors'
  | 'fire_systems'
  | 'jockey_pumps'
  | 'chinese_pumps'
  | 'general_trading';

export interface Branch {
  id: string;
  nameAr: string;
  nameEn: string;
  addressAr: string;
  addressEn: string;
  phone: string;
  whatsapp: string;
  hoursAr: string;
  hoursEn: string;
  freeDeliveryBaghdad: boolean;
  notesAr?: string;
  notesEn?: string;
}

export interface CompanySettings {
  nameAr: string;
  nameEn: string;
  activityAr: string;
  activityEn: string;
  phone: string;
  whatsapp: string;
  email: string;
  website: string;
  logoUrl: string;
  exchangeRate: number; // 1 USD = X IQD
  defaultCurrency: Currency;
  defaultLanguage: Language;
  defaultTheme: ThemeMode;
  defaultQuoteTemplate: 'classic' | 'modern' | 'bilingual';
  socialLinks: {
    facebook: string;
    instagram: string;
    tiktok: string;
    youtube: string;
  };
  ollamaBaseUrl: string;
  ollamaModel: string;
  hfModel: string;
  preferredAiProvider: 'gemini' | 'ollama' | 'huggingface';
}

export interface Product {
  id: string;
  sku: string;
  nameAr: string;
  nameEn: string;
  category: ProductCategory;
  specsAr: string;
  specsEn: string;
  manufacturer: string;
  originCountry: string;
  imageUrl: string;
  costUsd: number;
  priceUsd: number;
  quantity: number;
  minStock: number;
  unit: string;
  branchId: string;
  createdAt: string;
  updatedAt: string;
}

export interface Customer {
  id: string;
  name: string;
  company?: string;
  phone: string;
  whatsapp?: string;
  city: string;
  address?: string;
  balanceUsd: number; // Positive = owes us
  notes?: string;
  createdAt: string;
}

export interface Supplier {
  id: string;
  name: string;
  country: string;
  city: string;
  phone: string;
  whatsapp?: string;
  email?: string;
  website?: string;
  productTypes: string;
  priceListNotes: string;
  referencePriceUsd?: number;
  paymentTerms: string;
  leadTimeDays: number;
  rating: number; // 1..5
  lastPurchaseDate?: string;
  createdAt: string;
}

export interface LineItem {
  id: string;
  productId?: string;
  nameAr: string;
  nameEn: string;
  specs?: string;
  quantity: number;
  unitPriceUsd: number;
}

export type QuoteStatus = 'draft' | 'sent' | 'accepted' | 'converted' | 'expired';

export interface Quote {
  id: string;
  quoteNumber: string;
  issueDate: string;
  expiryDate: string;
  customerId?: string;
  customerName: string;
  customerPhone: string;
  customerCompany?: string;
  customerAddress?: string;
  currency: Currency;
  exchangeRate: number;
  items: LineItem[];
  discountUsd: number;
  transportFeeUsd: number;
  notesAr: string;
  notesEn: string;
  template: 'classic' | 'modern' | 'bilingual';
  languageMode: 'ar' | 'en' | 'both';
  status: QuoteStatus;
  convertedInvoiceId?: string;
  createdAt: string;
}

export type InvoiceType = 'sale' | 'purchase';
export type PaymentStatus = 'paid' | 'partial' | 'unpaid';

export interface Invoice {
  id: string;
  invoiceNumber: string;
  type: InvoiceType;
  date: string;
  partyId?: string;
  partyName: string;
  partyPhone: string;
  branchId: string;
  currency: Currency;
  exchangeRate: number;
  items: LineItem[];
  discountUsd: number;
  transportFeeUsd: number;
  totalUsd: number;
  paidUsd: number;
  paymentStatus: PaymentStatus;
  sourceQuoteId?: string;
  notes?: string;
  createdAt: string;
}

export interface Expense {
  id: string;
  date: string;
  category: string;
  description: string;
  amountUsd: number;
  currency: Currency;
  branchId: string;
  createdAt: string;
}

export interface DebtRecord {
  id: string;
  direction: 'receivable' | 'payable'; // لنا / علينا
  partyName: string;
  partyPhone: string;
  totalUsd: number;
  paidUsd: number;
  dueDate: string;
  referenceNumber?: string;
  notes?: string;
  status: 'open' | 'settled';
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  action: string;
  entityType: string;
  details: string;
  level: 'info' | 'success' | 'warning' | 'error';
}

export interface VideoScene {
  id: string;
  title: string;
  narration: string;
  subtitle: string;
  durationSec: number;
  imageUrl: string;
  motion: 'zoom-in' | 'zoom-out' | 'pan-left' | 'pan-right' | 'static';
}

export interface VideoProject {
  id: string;
  title: string;
  idea: string;
  productId?: string;
  productName: string;
  specs: string;
  videoType: string;
  dialect: 'iraqi' | 'msa';
  voiceName: string;
  musicStyle: string;
  aspectRatio: '16:9' | '9:16' | '1:1';
  scenes: VideoScene[];
  voiceoverAudioDataUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export type SocialPlatform = 'facebook' | 'instagram' | 'tiktok' | 'youtube';

export interface SocialAccount {
  id: string;
  platform: SocialPlatform;
  handle: string;
  displayName: string;
  profileUrl: string;
  apiConnected: boolean; // Always honest false unless official OAuth API verified
}

export interface SocialPost {
  id: string;
  platform: SocialPlatform;
  accountHandle: string;
  title: string;
  caption: string;
  hashtags: string;
  mediaUrl?: string;
  mediaType?: 'image' | 'video';
  scheduledFor: string;
  campaign?: string;
  status: 'draft' | 'scheduled' | 'ready_manual' | 'published_manual';
  notes?: string;
  createdAt: string;
}

export interface BusinessDatabase {
  settings: CompanySettings;
  branches: Branch[];
  products: Product[];
  customers: Customer[];
  suppliers: Supplier[];
  quotes: Quote[];
  invoices: Invoice[];
  expenses: Expense[];
  debts: DebtRecord[];
  activityLogs: ActivityLog[];
  videoProjects: VideoProject[];
  socialAccounts: SocialAccount[];
  socialPosts: SocialPost[];
}
