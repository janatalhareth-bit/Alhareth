export type StudioLanguage = 'ar' | 'en';
export type StudioTheme = 'dark' | 'light';
export type StudioCurrency = 'USD' | 'IQD';

export type StudioSection =
  | 'dashboard'
  | 'command'
  | 'assistants'
  | 'arena'
  | 'notes'
  | 'product-library'
  | 'pump-selector'
  | 'one-click'
  | 'fast-templates'
  | 'hooks'
  | 'director'
  | 'editor'
  | 'montage'
  | 'audio-pro'
  | 'ad-lab'
  | 'visualizer'
  | 'voice-lab'
  | 'image-studio'
  | 'social-designer'
  | 'carousel'
  | 'comparison'
  | 'media-tools'
  | 'watermark'
  | 'content-factory'
  | 'monthly-plan'
  | 'sales-replies'
  | 'customers'
  | 'social'
  | 'quotations'
  | 'warranty'
  | 'catalog'
  | 'print-kit'
  | 'presentation'
  | 'qc'
  | 'workflows'
  | 'plugins'
  | 'vault'
  | 'guide'
  | 'video-radar'
  | 'daily-autopilot'
  | 'multi-arena'
  | 'settings';

export type MotionPreset = 'static' | 'zoom-in' | 'zoom-out' | 'pan-left' | 'pan-right' | 'tilt-up';
export type TransitionPreset =
  | 'none'
  | 'fade'
  | 'slide-left'
  | 'wipe'
  | 'zoom-cross'
  | 'glitch-laser'
  | 'whip-pan'
  | 'flash-white'
  | 'zoom-blur';
export type LutPreset = 'none' | 'cinematic-teal' | 'warm-gold' | 'industrial-blue' | 'high-contrast' | 'emerald-brand';
export type MaskPreset = 'none' | 'rounded' | 'vignette' | 'circle' | 'cinematic-bars';
export type TextAnimation = 'none' | 'fade-up' | 'typewriter' | 'pop' | 'slide-in';
export type SubtitleStyle = 'classic' | 'reels-glow' | 'emerald-box';
export type PromoBadgeId = 'none' | 'free-delivery' | 'warranty' | 'original-100' | 'special-offer';

export interface ProductMediaItem {
  id: string;
  nameAr: string;
  nameEn: string;
  brand: string;
  brandLogoUrl?: string;
  category: string;
  specs: string;
  suggestedAdHook: string;
  englishVideoPrompt: string;
  suggestedSubtitle: string;
  imageUrl: string;
  createdAt: string;
}

export interface TimelineClip {
  id: string;
  track: 'video' | 'overlay' | 'audio';
  title: string;
  startSec: number;
  durationSec: number;
  speed: number; // 0.5..2.5
  sourceUrl: string;
  mediaType: 'image' | 'video' | 'audio' | 'text';
  // Director / AI metadata
  cameraMove: MotionPreset;
  cameraAngle?: string;
  lighting?: string;
  colorPalette?: string;
  prompt?: string;
  narration?: string;
  subtitle?: string;
  // Hollywood Editor controls
  transition: TransitionPreset;
  opacity: number; // 0..1
  scaleStart: number; // Keyframe start scale
  scaleEnd: number; // Keyframe end scale
  brightness: number; // 50..150
  contrast: number; // 50..160
  saturation: number; // 0..200
  chromaKeyEnabled: boolean;
  chromaKeyColor: string;
  chromaKeyTolerance: number; // 0..100
  lut: LutPreset;
  mask: MaskPreset;
  textAnim: TextAnimation;
  volume: number; // 0..1
}

export interface StudioProject {
  id: string;
  title: string;
  brief: string;
  adType: string;
  dialect: 'iraqi' | 'msa';
  aspectRatio: '16:9' | '9:16' | '1:1' | '4:5';
  fps: 24 | 30 | 60;
  showLogo: boolean;
  showPhoneBar: boolean;
  showBranchesEndCard: boolean;
  showBrandsStrip?: boolean;
  showDeveloperTag?: boolean;
  subtitleStyle?: SubtitleStyle;
  promoBadge?: PromoBadgeId;
  brandLogoUrl?: string;
  beforeAfterMode?: boolean;
  // Viral million-view ad overlays
  tickerEnabled?: boolean;
  tickerText?: string;
  tickerPosition?: 'top' | 'bottom';
  hookFlashText?: string;
  showProgressBar?: boolean;
  ctaFlashEnd?: boolean;
  laserFrame?: boolean;
  filmGrain?: boolean;
  viralPresetId?: string;
  // Next-gen cinema & viral engine
  autoCaptionsHormozi?: boolean;
  captionColor?: string;
  autoDucking?: boolean;
  logoIntroEnabled?: boolean;
  splitWipeLaser?: boolean;
  particlesMode?: 'none' | 'sparks' | 'bokeh' | 'laser-rain';
  exportQuality?: 'draft' | 'hd' | 'ultra';
  characterConsistencyNotes: string;
  productConsistencyNotes: string;
  clips: TimelineClip[];
  voiceoverDataUrl?: string;
  musicDataUrl?: string;
  musicTrackName?: string;
  musicVolume: number;
  voiceVolume: number;
  bpm: number;
  createdAt: string;
  updatedAt: string;
}

export interface StudioBranch {
  id: string;
  nameAr: string;
  addressAr: string;
  addressEn: string;
  phone: string;
  whatsapp: string;
  freeDeliveryBaghdad: boolean;
}

export type AiProviderId =
  | 'auto-free'
  | 'gemini'
  | 'pollinations'
  | 'ollama'
  | 'lmstudio'
  | 'jan'
  | 'koboldcpp'
  | 'llamacpp'
  | 'localai'
  | 'vllm'
  | 'tabbyapi'
  | 'openrouter'
  | 'huggingface'
  | 'groq'
  | 'deepseek'
  | 'together'
  | 'mistral'
  | 'cerebras'
  | 'sambanova'
  | 'fireworks'
  | 'siliconflow'
  | 'nvidia'
  | 'xai';

export interface StudioSettings {
  companyNameAr: string;
  companyNameEn: string;
  activityAr: string;
  phone: string;
  whatsapp: string;
  logoUrl: string;
  bannerUrl: string;
  brandsSheetUrl: string;
  developerName: string;
  developerHandle: string;
  exchangeRate: number;
  language: StudioLanguage;
  theme: StudioTheme;
  currency: StudioCurrency;
  // Connected provider configs
  preferredProvider: AiProviderId;
  ollamaBaseUrl: string;
  ollamaModel: string;
  lmStudioBaseUrl: string;
  lmStudioModel: string;
  janBaseUrl: string;
  janModel: string;
  llamaCppBaseUrl: string;
  koboldBaseUrl: string;
  comfyUiBaseUrl: string;
  a1111BaseUrl: string;
  hfModel: string;
  openRouterModel: string;
  pollinationsModel: string;
  ramProfileGb: 8 | 16 | 32;
  lastBackupAt?: string;
  favoriteSections?: StudioSection[];
  pinLockHash?: string;
  accentPalette?: 'laser-cyan' | 'emerald-gold' | 'crimson-fire' | 'violet-ultra';
  tourDismissed?: boolean;
  ecoMode?: boolean;
  localAiBaseUrl?: string;
  vllmBaseUrl?: string;
  tabbyBaseUrl?: string;
}

export interface ContentFactoryPack {
  id: string;
  topic: string;
  dialect: 'iraqi' | 'msa';
  createdAt: string;
  items: {
    index: number;
    adIdea: string;
    script: string;
    designBrief: string;
    videoPlan: string;
    socialCaption: string;
    suggestedDay: string;
    bestTime: string;
    platform: 'facebook' | 'instagram' | 'tiktok' | 'youtube';
  }[];
}

export interface SocialScheduledPost {
  id: string;
  platform: 'facebook' | 'instagram' | 'tiktok' | 'youtube' | 'telegram';
  title: string;
  caption: string;
  hashtags: string;
  scheduledAt: string;
  bestTimeReason?: string;
  mediaDataUrl?: string;
  mediaType?: 'image' | 'video';
  status: 'draft' | 'scheduled' | 'ready_manual' | 'published_manual';
  logNote?: string;
  createdAt: string;
}

export interface StudioNote {
  id: string;
  title: string;
  content: string;
  category: 'idea' | 'customer' | 'edit' | 'qc' | 'general';
  color: 'blue' | 'emerald' | 'amber' | 'rose' | 'slate';
  pinned: boolean;
  checklist?: { id: string; text: string; done: boolean }[];
  createdAt: string;
  updatedAt: string;
}

export interface CustomerRecord {
  id: string;
  name: string;
  company?: string;
  phone: string;
  address: string;
  notes?: string;
  createdAt: string;
}

export interface TrashItem {
  id: string;
  kind: 'product' | 'note' | 'quotation' | 'project' | 'customer';
  label: string;
  deletedAt: string;
  payload: unknown;
}

export interface QuotationProItem {
  id: string;
  nameAr: string;
  nameEn: string;
  brand?: string;
  specs: string;
  unit?: string;
  imageUrl?: string;
  quantity: number;
  unitPriceUsd: number;
}

export interface QuotationProDoc {
  id: string;
  docType: 'quotation' | 'invoice' | 'proforma';
  status: 'draft' | 'sent' | 'approved' | 'paid';
  quoteNumber: string;
  issueDate: string;
  expiryDate: string;
  customerName: string;
  customerCompany: string;
  customerPhone: string;
  customerAddress: string;
  paymentMethod?: string;
  currency: StudioCurrency;
  exchangeRate: number;
  template: 'ultra-dark' | 'corporate-blue' | 'classic-print';
  items: QuotationProItem[];
  discountUsd: number;
  transportUsd: number;
  taxPercent: number;
  notesAr?: string;
  termsAr: string;
  termsEn: string;
  signatoryName: string;
  showStamp: boolean;
  showQr: boolean;
  showBannerHeader: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface WorkflowRule {
  id: string;
  name: string;
  triggerLabel: string;
  stepsSummary: string;
  targetSection: StudioSection;
  enabled: boolean;
  lastRunAt?: string;
  runCount: number;
}

export interface CommandChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  provider?: string;
  actionSuggestions?: {
    label: string;
    targetSection: StudioSection;
    promptPayload?: string;
  }[];
  timestamp: string;
}

export interface StudioDatabase {
  settings: StudioSettings;
  branches: StudioBranch[];
  activeProjectId: string;
  projects: StudioProject[];
  productLibrary: ProductMediaItem[];
  notes: StudioNote[];
  customers: CustomerRecord[];
  trash: TrashItem[];
  contentPacks: ContentFactoryPack[];
  socialPosts: SocialScheduledPost[];
  quotations: QuotationProDoc[];
  workflows: WorkflowRule[];
  chatHistory: CommandChatMessage[];
  publishLogs: { id: string; timestamp: string; platform: string; action: string; details: string }[];
  activityLog?: ActivityLogItem[];
  customPlugins: {
    id: string;
    name: string;
    category: string;
    authMode?: 'keyless' | 'local' | 'key';
    endpointUrl: string;
    modelName: string;
    notes: string;
  }[];
}

export interface ActivityLogItem {
  id: string;
  action: string;
  section: StudioSection;
  timestamp: string;
}
