import { useCallback, useEffect, useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  Bot,
  Box,
  CalendarDays,
  Clapperboard,
  CloudSun,
  Compass,
  Cpu,
  Factory,
  FileCheck2,
  Film,
  Flame,
  FolderArchive,
  HelpCircle,
  Image as ImageIcon,
  ImageDown,
  Keyboard,
  Layers,
  Maximize2,
  Menu,
  MessageCircle,
  Mic,
  Minimize2,
  MonitorPlay,
  Moon,
  PackagePlus,
  Palette,
  Plug,
  QrCode,
  Radar,
  Scale,
  Search,
  Settings,
  Share2,
  ShieldCheck,
  Sparkles,
  Stamp,
  Star,
  StickyNote,
  Store,
  Sun,
  Swords,
  Users,
  Wand2,
  Waves,
  Workflow,
  X,
  Zap,
} from 'lucide-react';
import { CommandPalette } from './components/CommandPalette';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ToastContainer, type ToastMessage } from './components/Toast';
import { AdLabView } from './components/views/AdLabView';
import { AiAssistantsView } from './components/views/AiAssistantsView';
import { ArenaView } from './components/views/ArenaView';
import { AutoMontageView } from './components/views/AutoMontageView';
import { BatchWatermarkView } from './components/views/BatchWatermarkView';
import { CarouselCollageView } from './components/views/CarouselCollageView';
import { CatalogPdfView } from './components/views/CatalogPdfView';
import { CinematicDirectorView } from './components/views/CinematicDirectorView';
import { ComparisonStudioView } from './components/views/ComparisonStudioView';
import { ContentFactoryView } from './components/views/ContentFactoryView';
import { CustomersDeliveryView } from './components/views/CustomersDeliveryView';
import { DailyAutopilotView } from './components/views/DailyAutopilotView';
import { FastTemplatesView } from './components/views/FastTemplatesView';
import { HollywoodEditorView } from './components/views/HollywoodEditorView';
import { HooksStudioView } from './components/views/HooksStudioView';
import { ImageStudioUltraView } from './components/views/ImageStudioUltraView';
import { MasterCommandView } from './components/views/MasterCommandView';
import { MediaAudioProView } from './components/views/MediaAudioProView';
import { MediaToolsView } from './components/views/MediaToolsView';
import { MonthlyPlanView } from './components/views/MonthlyPlanView';
import { MultiArenaView } from './components/views/MultiArenaView';
import { NotesHubView } from './components/views/NotesHubView';
import { OneClickProductionView } from './components/views/OneClickProductionView';
import { PluginCenterView } from './components/views/PluginCenterView';
import { PresentationModeView } from './components/views/PresentationModeView';
import { PrintKitView } from './components/views/PrintKitView';
import { ProductLibraryView } from './components/views/ProductLibraryView';
import { ProductVisualizerView } from './components/views/ProductVisualizerView';
import { PumpSelectorView } from './components/views/PumpSelectorView';
import { QualityControlView } from './components/views/QualityControlView';
import { QuotationProMaxView } from './components/views/QuotationProMaxView';
import { SalesReplyView } from './components/views/SalesReplyView';
import { SocialAutopilotView } from './components/views/SocialAutopilotView';
import { SocialDesignerView } from './components/views/SocialDesignerView';
import { StudioAnalyticsView } from './components/views/StudioAnalyticsView';
import { StudioGuideView } from './components/views/StudioGuideView';
import { StudioSettingsView } from './components/views/StudioSettingsView';
import { TrashAndVaultView } from './components/views/TrashAndVaultView';
import { ViralRadarView } from './components/views/ViralRadarView';
import { VoiceSoundLabView } from './components/views/VoiceSoundLabView';
import { WarrantyCertView } from './components/views/WarrantyCertView';
import { WorkflowsView } from './components/views/WorkflowsView';
import { createInitialStudioDatabase, DEVELOPER_CREDIT, STUDIO_ASSETS } from './data/studioDefaults';
import { exportStudioBackup, loadStudioDb, saveStudioDb } from './lib/studioDb';
import type {
  ActivityLogItem,
  CustomerRecord,
  ProductMediaItem,
  QuotationProDoc,
  SocialScheduledPost,
  StudioDatabase,
  StudioNote,
  StudioProject,
  StudioSection,
  TimelineClip,
  TrashItem,
} from './types/studio';

interface NavGroup {
  label: string;
  items: { id: StudioSection; label: string; icon: typeof Sparkles }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'القيادة والإنتاج',
    items: [
      { id: 'dashboard', label: 'لوحة الإحصائيات', icon: BarChart3 },
      { id: 'daily-autopilot', label: 'مهمة اليوم والتلقائي', icon: CloudSun },
      { id: 'command', label: 'Master Command', icon: Sparkles },
      { id: 'assistants', label: 'المساعدون الأذكياء (×8)', icon: Bot },
      { id: 'arena', label: 'حلبة مقارنة النماذج (×3)', icon: Swords },
      { id: 'multi-arena', label: 'مصفوفة 5 محركات مجانية', icon: Cpu },
      { id: 'notes', label: 'ملاحظات ومهام الاستوديو', icon: StickyNote },
      { id: 'product-library', label: 'مكتبة المنتجات (AI)', icon: PackagePlus },
      { id: 'pump-selector', label: 'مساعد اختيار المضخة', icon: Compass },
      { id: 'one-click', label: 'إنتاج حملة بضغطة', icon: Wand2 },
      { id: 'fast-templates', label: 'قوالب الفيديو (×8)', icon: Zap },
      { id: 'hooks', label: 'خطّافات الريلز العراقية', icon: Flame },
      { id: 'video-radar', label: 'رادار الفيديو والهوكات', icon: Radar },
      { id: 'director', label: 'المخرج السينمائي', icon: Clapperboard },
      { id: 'editor', label: 'محرر هوليوود', icon: Film },
      { id: 'montage', label: 'المونتاج التلقائي', icon: Sparkles },
      { id: 'audio-pro', label: 'المايك والمؤثرات WAV', icon: Waves },
    ],
  },
  {
    label: 'المختبرات والتصميم',
    items: [
      { id: 'social-designer', label: 'مصمم البوست والغلاف', icon: Palette },
      { id: 'carousel', label: 'كاروسيل وكولاج + QR', icon: Layers },
      { id: 'comparison', label: 'مقارنة المنتجين (VS)', icon: Scale },
      { id: 'watermark', label: 'ختم العلامة المائية', icon: Stamp },
      { id: 'media-tools', label: 'ضغط وتحويل الصور', icon: ImageDown },
      { id: 'ad-lab', label: 'مختبر الإعلانات (×9)', icon: Clapperboard },
      { id: 'visualizer', label: 'مصور المنتجات 360°', icon: Box },
      { id: 'voice-lab', label: 'مختبر الصوت العراقي', icon: Mic },
      { id: 'image-studio', label: 'استوديو الصور ULTRA', icon: ImageIcon },
      { id: 'presentation', label: 'عرض المحل السينمائي', icon: MonitorPlay },
    ],
  },
  {
    label: 'عروض الأسعار والمطبوعات والنشر',
    items: [
      { id: 'quotations', label: 'عروض الأسعار Pro', icon: FileCheck2 },
      { id: 'customers', label: 'دفتر الزبائن ووصل تسليم', icon: Users },
      { id: 'warranty', label: 'شهادة الفحص والضمان', icon: Award },
      { id: 'catalog', label: 'كتالوج الشركة (PDF)', icon: BookOpen },
      { id: 'print-kit', label: 'مطبوعات وQR الفروع', icon: QrCode },
      { id: 'sales-replies', label: 'ردود المبيعات العراقية', icon: MessageCircle },
      { id: 'content-factory', label: 'مصنع المحتوى (×5)', icon: Factory },
      { id: 'monthly-plan', label: 'خطة المحتوى (30 يوم)', icon: CalendarDays },
      { id: 'social', label: 'النشر والتقويم (+TG)', icon: Share2 },
    ],
  },
  {
    label: 'المزودات والدليل والنظام',
    items: [
      { id: 'plugins', label: 'المزودات والإضافات', icon: Plug },
      { id: 'qc', label: 'الفحص العام الشامل', icon: ShieldCheck },
      { id: 'workflows', label: 'أتمتة سير العمل', icon: Workflow },
      { id: 'vault', label: 'التنزيل ZIP وسلة المحذوفات', icon: FolderArchive },
      { id: 'guide', label: 'دليل التشغيل والتنزيل', icon: HelpCircle },
      { id: 'settings', label: 'الإعدادات والمطور', icon: Settings },
    ],
  },
];

const KIOSK_ALLOWED = new Set<StudioSection>([
  'quotations',
  'customers',
  'pump-selector',
  'sales-replies',
  'catalog',
  'print-kit',
  'warranty',
  'product-library',
]);

const QUICK_TOP_TABS: { id: StudioSection; label: string }[] = [
  { id: 'daily-autopilot', label: 'مهمة اليوم' },
  { id: 'command', label: 'القيادة' },
  { id: 'video-radar', label: 'الرادار' },
  { id: 'multi-arena', label: '5 محركات' },
  { id: 'editor', label: 'المحرر' },
  { id: 'quotations', label: 'عرض سعر' },
  { id: 'social', label: 'النشر' },
];

const PALETTE_OPTIONS: { id: NonNullable<StudioDatabase['settings']['accentPalette']>; label: string; color: string }[] = [
  { id: 'laser-cyan', label: 'ليزر سماوي', color: '#00e5ff' },
  { id: 'emerald-gold', label: 'زمردي ذهبي', color: '#fbbf24' },
  { id: 'crimson-fire', label: 'لهب قرمزي', color: '#ff2e63' },
  { id: 'violet-ultra', label: 'ألترا بنفسجي', color: '#9d4edd' },
];

export default function App() {
  const [db, setDb] = useState<StudioDatabase>(() => createInitialStudioDatabase());
  const [hydrated, setHydrated] = useState(false);
  const [section, setSection] = useState<StudioSection>('command');
  const [pendingPayload, setPendingPayload] = useState<string | undefined>(undefined);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [zenMode, setZenMode] = useState(false);
  const [kioskMode, setKioskMode] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
        return;
      }
      if (e.key === 'Escape') {
        setShortcutsOpen(false);
        return;
      }
      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (!isEditable && e.key === '?') {
        e.preventDefault();
        setShortcutsOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const notify = useCallback((text: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, text, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4200);
  }, []);

  useEffect(() => {
    void loadStudioDb().then((loaded) => {
      setDb(loaded);
      setHydrated(true);
    });
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const t = window.setTimeout(() => {
      void saveStudioDb(db);
    }, 400);
    return () => window.clearTimeout(t);
  }, [db, hydrated]);

  useEffect(() => {
    const root = document.documentElement;
    if (db.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.classList.toggle('eco-mode', Boolean(db.settings.ecoMode));
    root.dataset.palette = db.settings.accentPalette || 'laser-cyan';
    root.dir = db.settings.language === 'ar' ? 'rtl' : 'ltr';
    root.lang = db.settings.language;
  }, [db.settings.theme, db.settings.language, db.settings.accentPalette, db.settings.ecoMode]);

  const activeProject = db.projects.find((p) => p.id === db.activeProjectId) || db.projects[0];

  const logActivity = useCallback((action: string, targetSection: StudioSection) => {
    const entry: ActivityLogItem = {
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      action,
      section: targetSection,
      timestamp: new Date().toISOString(),
    };
    setDb((prev) => ({
      ...prev,
      activityLog: [entry, ...(prev.activityLog || [])].slice(0, 30),
    }));
  }, []);

  const handleNavigate = (next: StudioSection, payload?: string) => {
    setSection(next);
    if (payload) setPendingPayload(payload);
    setMobileMenuOpen(false);
    const label = NAV_GROUPS.flatMap((g) => g.items).find((i) => i.id === next)?.label || next;
    if (next !== section) {
      logActivity(`انتقال إلى: ${label}`, next);
    }
  };

  const handleUpdateProject = (updated: StudioProject) => {
    setDb((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => (p.id === updated.id ? updated : p)),
    }));
  };

  const handleSaveNewProject = (project: StudioProject) => {
    setDb((prev) => ({
      ...prev,
      activeProjectId: project.id,
      projects: [project, ...prev.projects.filter((p) => p.id !== project.id)].slice(0, 15),
    }));
    logActivity(`حفظ مشروع فيديو جديد: ${project.title}`, 'editor');
  };

  const handleProductToEditor = (product: ProductMediaItem) => {
    const startSec = activeProject.clips.reduce((acc, c) => acc + c.durationSec / Math.max(0.5, c.speed), 0);
    const clip: TimelineClip = {
      id: `prod-clip-${Date.now()}`,
      track: 'video',
      title: product.nameAr,
      startSec,
      durationSec: 4.5,
      speed: 1,
      sourceUrl: product.imageUrl,
      mediaType: 'image',
      cameraMove: 'zoom-in',
      prompt: product.englishVideoPrompt,
      narration: product.suggestedAdHook,
      subtitle: product.suggestedSubtitle || product.nameAr,
      transition: 'fade',
      opacity: 1,
      scaleStart: 1,
      scaleEnd: 1.1,
      brightness: 103,
      contrast: 106,
      saturation: 106,
      chromaKeyEnabled: false,
      chromaKeyColor: '#00ff00',
      chromaKeyTolerance: 35,
      lut: 'industrial-blue',
      mask: 'none',
      textAnim: 'fade-up',
      volume: 1,
    };
    handleUpdateProject({
      ...activeProject,
      brandLogoUrl: product.brandLogoUrl || activeProject.brandLogoUrl,
      clips: [...activeProject.clips, clip],
      updatedAt: new Date().toISOString(),
    });
    notify(`تم إرسال "${product.nameAr}" إلى محرر هوليوود!`, 'success');
    setSection('editor');
  };

  const handleProductToQuotation = (product: ProductMediaItem) => {
    const today = new Date().toISOString().slice(0, 10);
    const exp = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
    const newDoc: QuotationProDoc = {
      id: `doc-${Date.now()}`,
      docType: 'quotation',
      status: 'draft',
      quoteNumber: `JH-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`,
      issueDate: today,
      expiryDate: exp,
      customerName: 'السيد العميل المحترم',
      customerCompany: '',
      customerPhone: db.settings.phone,
      customerAddress: 'بغداد، العراق',
      paymentMethod: 'نقداً عند التسليم',
      currency: 'USD',
      exchangeRate: db.settings.exchangeRate,
      template: 'corporate-blue',
      items: [
        {
          id: `qi-${Date.now()}`,
          nameAr: product.nameAr,
          nameEn: product.nameEn,
          brand: product.brand,
          specs: product.specs || 'أصلي مع ضمان الفحص والتشغيل',
          unit: 'قطعة',
          imageUrl: product.imageUrl,
          quantity: 1,
          unitPriceUsd: 0,
        },
      ],
      discountUsd: 0,
      transportUsd: 0,
      taxPercent: 0,
      termsAr: 'التوصيل مجاني داخل بغداد. الفحص والتشغيل مضمونان في ورشة شركة جنة الحارث.',
      termsEn: 'Free delivery inside Baghdad. Testing guaranteed at Jannah Al-Harith workshop.',
      signatoryName: 'إدارة المبيعات الفنية — شركة جنة الحارث',
      showStamp: true,
      showQr: true,
      showBannerHeader: true,
      createdAt: new Date().toISOString(),
    };
    setDb((prev) => ({ ...prev, quotations: [newDoc, ...prev.quotations].slice(0, 60) }));
    notify(`تم إنشاء عرض سعر يحتوي "${product.nameAr}"!`, 'success');
    setSection('quotations');
  };

  const handleProductToAd = (product: ProductMediaItem) => {
    const prompt = `إعلان سينمائي احترافي باللهجة العراقية للمنتج: ${product.nameAr} (${product.brand}). ${product.specs}. جملة مقترحة: ${product.suggestedAdHook}`;
    handleNavigate('one-click', prompt);
  };

  const handleSendImageToEditor = (dataUrl: string, title: string, subtitle?: string) => {
    const startSec = activeProject.clips.reduce((acc, c) => acc + c.durationSec / Math.max(0.5, c.speed), 0);
    const clip: TimelineClip = {
      id: `slide-clip-${Date.now()}`,
      track: 'video',
      title,
      startSec,
      durationSec: 4.5,
      speed: 1,
      sourceUrl: dataUrl,
      mediaType: 'image',
      cameraMove: 'zoom-in',
      subtitle: subtitle || title,
      transition: 'fade',
      opacity: 1,
      scaleStart: 1,
      scaleEnd: 1.06,
      brightness: 100,
      contrast: 102,
      saturation: 100,
      chromaKeyEnabled: false,
      chromaKeyColor: '#00ff00',
      chromaKeyTolerance: 35,
      lut: 'none',
      mask: 'none',
      textAnim: 'none',
      volume: 1,
    };
    handleUpdateProject({
      ...activeProject,
      clips: [...activeProject.clips, clip],
      updatedAt: new Date().toISOString(),
    });
    notify(`تم إرسال "${title}" كشريحة إلى محرر هوليوود!`, 'success');
    setSection('editor');
  };

  const handleAddCustomer = (c: CustomerRecord) => {
    setDb((prev) => ({ ...prev, customers: [c, ...prev.customers] }));
  };

  const handleDeleteCustomer = (id: string) => {
    setDb((prev) => {
      const target = prev.customers.find((c) => c.id === id);
      if (!target) return prev;
      const trashEntry: TrashItem = {
        id: `trash-cust-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        kind: 'customer' as const,
        label: target.name,
        deletedAt: new Date().toISOString(),
        payload: target,
      };
      return {
        ...prev,
        customers: prev.customers.filter((c) => c.id !== id),
        trash: [trashEntry, ...prev.trash].slice(0, 100),
      };
    });
    notify('تم نقل الزبون إلى سلة المحذوفات (يمكن استرجاعه).', 'info');
  };

  const handleCreateQuoteForCustomer = (c: CustomerRecord) => {
    const today = new Date().toISOString().slice(0, 10);
    const exp = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
    const newDoc: QuotationProDoc = {
      id: `doc-${Date.now()}`,
      docType: 'quotation',
      status: 'draft',
      quoteNumber: `JH-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`,
      issueDate: today,
      expiryDate: exp,
      customerName: c.name,
      customerCompany: c.company || '',
      customerPhone: c.phone,
      customerAddress: c.address,
      paymentMethod: 'نقداً عند التسليم',
      currency: 'USD',
      exchangeRate: db.settings.exchangeRate,
      template: 'corporate-blue',
      items: [
        {
          id: `qi-${Date.now()}`,
          nameAr: db.productLibrary[0]?.nameAr || 'مضخة صناعية أصلية',
          nameEn: db.productLibrary[0]?.nameEn || 'Industrial Pump',
          brand: db.productLibrary[0]?.brand || '',
          specs: db.productLibrary[0]?.specs || 'أصلي مع ضمان الفحص والتشغيل',
          unit: 'قطعة',
          imageUrl: db.productLibrary[0]?.imageUrl,
          quantity: 1,
          unitPriceUsd: 0,
        },
      ],
      discountUsd: 0,
      transportUsd: 0,
      taxPercent: 0,
      termsAr: 'التوصيل مجاني داخل بغداد. الفحص والتشغيل مضمونان في ورشة شركة جنة الحارث.',
      termsEn: 'Free delivery inside Baghdad. Testing guaranteed at Jannah Al-Harith workshop.',
      signatoryName: 'إدارة المبيعات الفنية — شركة جنة الحارث',
      showStamp: true,
      showQr: true,
      showBannerHeader: true,
      createdAt: new Date().toISOString(),
    };
    setDb((prev) => ({ ...prev, quotations: [newDoc, ...prev.quotations].slice(0, 60) }));
    notify(`تم إنشاء عرض سعر باسم «${c.name}»!`, 'success');
    setSection('quotations');
  };

  const handleRestoreTrash = (item: TrashItem) => {
    setDb((prev) => {
      const nextTrash = prev.trash.filter((t) => t.id !== item.id);
      if (item.kind === 'note') {
        return { ...prev, trash: nextTrash, notes: [item.payload as StudioNote, ...prev.notes] };
      }
      if (item.kind === 'product') {
        return { ...prev, trash: nextTrash, productLibrary: [item.payload as ProductMediaItem, ...prev.productLibrary] };
      }
      if (item.kind === 'quotation') {
        return { ...prev, trash: nextTrash, quotations: [item.payload as QuotationProDoc, ...prev.quotations] };
      }
      if (item.kind === 'project') {
        return { ...prev, trash: nextTrash, projects: [item.payload as StudioProject, ...prev.projects] };
      }
      if (item.kind === 'customer') {
        return { ...prev, trash: nextTrash, customers: [item.payload as CustomerRecord, ...prev.customers] };
      }
      return { ...prev, trash: nextTrash };
    });
    notify(`تم استرجاع «${item.label}» بنجاح!`, 'success');
    logActivity(`استرجاع من السلة: ${item.label}`, 'vault');
  };

  const handleToggleFavorite = (id: StudioSection) => {
    setDb((prev) => {
      const favs = prev.settings.favoriteSections ?? ['one-click', 'editor', 'quotations', 'social', 'qc', 'vault'];
      const next = favs.includes(id) ? favs.filter((f) => f !== id) : [...favs, id].slice(-8);
      return { ...prev, settings: { ...prev.settings, favoriteSections: next } };
    });
  };

  const handleAddSocialPost = (post: SocialScheduledPost) => {
    setDb((prev) => ({ ...prev, socialPosts: [post, ...prev.socialPosts] }));
  };

  const currentNavItem = NAV_GROUPS.flatMap((g) => g.items).find((i) => i.id === section);
  const favSections = db.settings.favoriteSections ?? ['one-click', 'editor', 'quotations', 'social', 'qc', 'vault'];
  const visibleNavGroups = kioskMode
    ? NAV_GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => KIOSK_ALLOWED.has(i.id)) })).filter((g) => g.items.length > 0)
    : NAV_GROUPS;

  return (
    <div className="min-h-screen bg-[var(--studio-bg)] text-[var(--studio-text)] flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-xs lg:hidden no-print"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Broadcast Studio Sidebar */}
      <aside
        className={`no-print fixed inset-y-0 start-0 z-50 flex w-64 shrink-0 flex-col border-e border-[var(--studio-border)] bg-[var(--studio-surface)] transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen ${
          zenMode ? 'lg:hidden' : 'lg:translate-x-0'
        } ${
          mobileMenuOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Identity */}
        <div className="border-b border-[var(--studio-border)] p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative shrink-0 rounded-xl bg-white p-1 border border-blue-500/40 shadow-md">
                <img
                  src={STUDIO_ASSETS.logoOfficial}
                  alt="شعار جنة الحارث"
                  className="h-9 w-9 object-contain"
                />
              </div>
              <div className="min-w-0">
                <div className="truncate font-display text-sm font-black tracking-tight text-[var(--studio-text)]">
                  JANNAH STUDIO
                </div>
                <div className="truncate font-mono-tech text-[10px] font-bold tracking-wider text-laser">
                  ULTRA EDITION
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-lg p-1.5 text-[var(--studio-muted)] lg:hidden"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
          {visibleNavGroups.map((group) => (
            <div key={group.label} className="space-y-1">
              <div className="px-2.5 pb-1 text-[10px] font-bold tracking-wider text-[var(--studio-muted)]">
                {group.label}
              </div>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                const isFav = favSections.includes(item.id);
                return (
                  <div key={item.id} className="group relative flex items-center">
                    <button
                      type="button"
                      onClick={() => handleNavigate(item.id)}
                      className={`relative flex w-full items-center gap-2.5 rounded-xl px-3 py-2 pe-8 text-xs font-semibold transition ${
                        active
                          ? 'nav-laser-active text-[var(--studio-text)] font-bold border'
                          : 'text-[var(--studio-text)]/85 hover:bg-[var(--studio-elevated)] border border-transparent'
                      }`}
                    >
                      {active && (
                        <span className="absolute inset-y-1.5 start-0 w-1 rounded-full bg-gradient-to-b from-[var(--laser-2)] to-[var(--laser-3)]" />
                      )}
                      <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[var(--laser-2)]' : 'text-[var(--studio-muted)] group-hover:text-[var(--laser-3)]'}`} />
                      <span className="truncate">{item.label}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleFavorite(item.id)}
                      title={isFav ? 'إزالة من المفضلة' : 'تثبيت في المفضلة'}
                      className={`absolute end-2 rounded p-1 transition ${
                        isFav ? 'text-amber-400 opacity-100' : 'text-[var(--studio-muted)] opacity-0 group-hover:opacity-70'
                      }`}
                    >
                      <Star className={`h-3 w-3 ${isFav ? 'fill-amber-400' : ''}`} />
                    </button>
                  </div>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Bottom Identity + Developer Credit */}
        <div className="border-t border-[var(--studio-border)] bg-[var(--studio-bg)]/50 p-3.5 space-y-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-bold text-[var(--studio-text)]">{db.settings.companyNameAr}</span>
            <span className="font-mono-tech text-emerald-400">{db.settings.phone}</span>
          </div>
          <div className="flex items-center justify-between border-t border-[var(--studio-border)] pt-2 font-mono-tech text-[10px]" dir="ltr">
            <span className="text-[var(--studio-muted)]">DEV</span>
            <span className="font-bold text-blue-400">
              {DEVELOPER_CREDIT.name} <span className="text-emerald-400">{DEVELOPER_CREDIT.handle}</span>
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Broadcast Bar */}
        <header className="no-print studio-glass laser-line sticky top-0 z-30 border-b px-4 py-2.5 lg:px-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-elevated)] p-2 text-[var(--studio-text)] lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-sm font-extrabold text-[var(--studio-text)] lg:text-base">
                  {currentNavItem?.label || 'Master Command'}
                </h1>
              </div>
            </div>

            {/* Quick Workspace Tab Bar (Desktop) */}
            <div className="hidden items-center gap-1 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)]/70 p-1 xl:flex">
              {QUICK_TOP_TABS.map((t) => {
                const active = section === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleNavigate(t.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      active
                        ? 'btn-laser'
                        : 'text-[var(--studio-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-elevated)]'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              {db.projects.length > 0 && (
                <select
                  value={db.activeProjectId}
                  onChange={(e) => setDb((prev) => ({ ...prev, activeProjectId: e.target.value }))}
                  className="hidden max-w-[190px] truncate rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--studio-text)] md:block"
                  title="تبديل المشروع النشط"
                >
                  {db.projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              )}

              {/* Persistent 1-Click Full Studio Check Button */}
              <button
                type="button"
                onClick={() => handleNavigate('qc')}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-black transition ${
                  section === 'qc'
                    ? 'border-emerald-400 bg-emerald-600 text-white shadow-sm'
                    : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-600 hover:text-white'
                }`}
                title="تشغيل الفحص العام الشامل للاستوديو والمزودات"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">فحص شامل</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const next = !kioskMode;
                  setKioskMode(next);
                  if (next && !KIOSK_ALLOWED.has(section)) setSection('quotations');
                  notify(next ? 'تم تفعيل وضع الموظف السريع (مبيعات وعروض فقط).' : 'تم العودة إلى وضع الاستوديو الكامل.', 'info');
                }}
                className={`rounded-lg border p-2 transition ${
                  kioskMode
                    ? 'border-amber-500 bg-amber-500/20 text-amber-300'
                    : 'border-[var(--studio-border)] bg-[var(--studio-elevated)] text-[var(--studio-muted)] hover:text-[var(--studio-text)]'
                }`}
                title="وضع الموظف السريع (Kiosk)"
              >
                <Store className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => setZenMode((z) => !z)}
                className="hidden lg:inline-flex rounded-lg border border-[var(--studio-border)] bg-[var(--studio-elevated)] p-2 text-[var(--studio-muted)] hover:text-[var(--studio-text)]"
                title={zenMode ? 'إظهار القائمة الجانبية' : 'وضع التركيز الكامل (Zen Mode)'}
              >
                {zenMode ? <Minimize2 className="h-4 w-4 text-blue-400" /> : <Maximize2 className="h-4 w-4" />}
              </button>

              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-elevated)] px-2.5 py-1.5 text-xs font-bold text-[var(--studio-muted)] hover:border-blue-500/40 hover:text-[var(--studio-text)]"
                title="البحث السريع (Ctrl+K)"
              >
                <Search className="h-3.5 w-3.5 text-[var(--laser-2)]" />
                <span className="hidden sm:inline font-mono-tech text-[10px]">Ctrl+K</span>
              </button>

              <button
                type="button"
                onClick={() => setShortcutsOpen(true)}
                className="hidden sm:inline-flex items-center justify-center rounded-lg border border-[var(--studio-border)] bg-[var(--studio-elevated)] p-2 text-[var(--studio-muted)] hover:border-[var(--laser-2)] hover:text-[var(--studio-text)] transition"
                title="اختصارات لوحة المفاتيح (?)"
              >
                <Keyboard className="h-4 w-4" />
              </button>

              {/* 4-Color Laser Palette Switcher Dots */}
              <div
                className="hidden md:flex items-center gap-1.5 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-elevated)] px-2 py-1.5"
                title="اختيار ألوان الليزر"
              >
                {PALETTE_OPTIONS.map((p) => {
                  const selected = (db.settings.accentPalette || 'laser-cyan') === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() =>
                        setDb((prev) => ({
                          ...prev,
                          settings: { ...prev.settings, accentPalette: p.id },
                        }))
                      }
                      title={p.label}
                      aria-label={p.label}
                      className={`h-3.5 w-3.5 rounded-full transition transform ${
                        selected ? 'scale-125 ring-2 ring-white/80' : 'opacity-65 hover:opacity-100 hover:scale-110'
                      }`}
                      style={{ backgroundColor: p.color }}
                    />
                  );
                })}
              </div>

              {/* 1-Click 8GB RAM Eco Mode Toggle */}
              <button
                type="button"
                onClick={() => {
                  const next = !db.settings.ecoMode;
                  setDb((prev) => ({ ...prev, settings: { ...prev.settings, ecoMode: next } }));
                  notify(
                    next
                      ? 'تم تفعيل الوضع الخفيف 8GB (إيقاف المؤثرات الثقيلة لتسريع الأداء).'
                      : 'تم العودة إلى الوضع البصري الكامل Ultra.',
                    'info'
                  );
                }}
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 font-mono-tech text-[10px] font-black transition ${
                  db.settings.ecoMode
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                    : 'border-[var(--studio-border)] bg-[var(--studio-elevated)] text-[var(--studio-muted)] hover:border-emerald-400/50 hover:text-[var(--studio-text)]'
                }`}
                title="تبديل الوضع الخفيف لأجهزة 8GB RAM"
              >
                <Zap className="h-3.5 w-3.5" />
                <span>8GB</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setDb((prev) => ({
                    ...prev,
                    settings: { ...prev.settings, theme: prev.settings.theme === 'dark' ? 'light' : 'dark' },
                  }))
                }
                className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-elevated)] p-2 text-[var(--studio-text)] hover:border-[var(--laser-2)] transition"
                title="تبديل الوضع الليلي / النهاري"
              >
                {db.settings.theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-blue-600" />}
              </button>

              <PWAInstallButton lang={db.settings.language} />
            </div>
          </div>

          {/* Pinned Favorites Quick-Strip */}
          {!kioskMode && favSections.length > 0 && (
            <div className="mt-2 flex items-center gap-1.5 overflow-x-auto pb-0.5">
              <span className="shrink-0 inline-flex items-center gap-1 text-[10px] font-bold text-amber-400">
                <Star className="h-3 w-3 fill-amber-400" />
                المفضلة:
              </span>
              {favSections.map((fid) => {
                const item = NAV_GROUPS.flatMap((g) => g.items).find((i) => i.id === fid);
                if (!item) return null;
                const active = section === fid;
                return (
                  <button
                    key={fid}
                    type="button"
                    onClick={() => handleNavigate(fid)}
                    className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-bold border transition ${
                      active
                        ? 'border-blue-500/60 bg-blue-600/25 text-blue-300'
                        : 'border-[var(--studio-border)] bg-[var(--studio-bg)]/60 text-[var(--studio-muted)] hover:text-[var(--studio-text)]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => handleNavigate('vault')}
                className="ms-auto shrink-0 inline-flex items-center gap-1 rounded-lg border border-emerald-500/35 bg-emerald-600/15 px-2.5 py-1 text-[11px] font-bold text-emerald-300 hover:bg-emerald-600 hover:text-white transition"
              >
                <FolderArchive className="h-3 w-3" />
                تنزيل المشروع ZIP
              </button>
            </div>
          )}
        </header>

        {/* Active View */}
        <main className="flex-1 p-4 pb-24 lg:p-6 lg:pb-6 space-y-4">
          {/* Dismissible First-Run Quick Tour Card */}
          {hydrated && !db.settings.tourDismissed && (
            <div className="no-print studio-panel laser-line rounded-2xl p-4 space-y-3 animate-view">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-black text-laser flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4 text-[var(--laser-2)]" />
                    جولة سريعة في استوديو جنة الحارث — ULTRA
                  </h2>
                  <p className="mt-1 text-xs text-[var(--studio-muted)]">
                    كل أدوات الإنتاج الفيروسي والمبيعات والأتمتة جاهزة بين يديك — ابدأ من أي زر أدناه أو بدّل ألوان الليزر من الشريط العلوي.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setDb((prev) => ({ ...prev, settings: { ...prev.settings, tourDismissed: true } }))
                  }
                  className="shrink-0 rounded-lg border border-[var(--studio-border)] px-2.5 py-1 text-[11px] font-bold text-[var(--studio-muted)] hover:text-[var(--studio-text)] transition"
                >
                  فهمت، إخفاء
                </button>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => handleNavigate('one-click')}
                  className="btn-laser rounded-xl px-3 py-2 text-xs text-center flex items-center justify-center gap-1.5"
                >
                  <Wand2 className="h-3.5 w-3.5" />
                  حملة بضغطة
                </button>
                <button
                  type="button"
                  onClick={() => handleNavigate('editor')}
                  className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-elevated)] px-3 py-2 text-xs font-bold hover:border-[var(--laser-2)] transition flex items-center justify-center gap-1.5"
                >
                  <Film className="h-3.5 w-3.5 text-[var(--laser-2)]" />
                  المحرر الفيروسي
                </button>
                <button
                  type="button"
                  onClick={() => handleNavigate('quotations')}
                  className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-elevated)] px-3 py-2 text-xs font-bold hover:border-[var(--laser-3)] transition flex items-center justify-center gap-1.5"
                >
                  <FileCheck2 className="h-3.5 w-3.5 text-[var(--laser-3)]" />
                  عرض سعر Pro
                </button>
                <button
                  type="button"
                  onClick={() => handleNavigate('vault')}
                  className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-elevated)] px-3 py-2 text-xs font-bold hover:border-[var(--laser-1)] transition flex items-center justify-center gap-1.5"
                >
                  <FolderArchive className="h-3.5 w-3.5 text-[var(--laser-1)]" />
                  تنزيل المشروع ZIP
                </button>
              </div>
            </div>
          )}

          {/* Gentle 7-day backup reminder */}
          {hydrated &&
            db.quotations.length + db.notes.length > 0 &&
            (!db.settings.lastBackupAt || Date.now() - Date.parse(db.settings.lastBackupAt) > 7 * 86400000) && (
              <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs text-amber-200">
                <span>تذكير لطيف: احفظ نسخة احتياطية JSON لتأمين منتجاتك وملاحظاتك وعروض الأسعار على جهازك.</span>
                <button
                  type="button"
                  onClick={() => {
                    exportStudioBackup(db);
                    setDb((p) => ({ ...p, settings: { ...p.settings, lastBackupAt: new Date().toISOString() } }));
                    notify('تم تنزيل النسخة الاحتياطية JSON!', 'success');
                  }}
                  className="rounded-lg bg-amber-500 px-3 py-1 text-[11px] font-black text-slate-950 hover:bg-amber-400"
                >
                  حفظ نسخة الآن
                </button>
              </div>
            )}

          <div key={section} className="animate-view space-y-4">

          {section === 'dashboard' && (
            <StudioAnalyticsView db={db} onNavigate={handleNavigate} onNotify={notify} />
          )}
          {section === 'daily-autopilot' && (
            <DailyAutopilotView
              db={db}
              onAddSocialPost={handleAddSocialPost}
              onClearActivity={() => {
                setDb((prev) => ({ ...prev, activityLog: [] }));
                notify('تم مسح سجل النشاط.', 'info');
              }}
              onNavigate={handleNavigate}
              onNotify={notify}
            />
          )}
          {section === 'video-radar' && (
            <ViralRadarView
              db={db}
              activeProject={activeProject}
              onUpdateProject={handleUpdateProject}
              onAddNote={(note) => setDb((prev) => ({ ...prev, notes: [note, ...prev.notes] }))}
              onNavigate={handleNavigate}
              onNotify={notify}
            />
          )}
          {section === 'multi-arena' && (
            <MultiArenaView
              activeProject={activeProject}
              onUpdateProject={handleUpdateProject}
              onAddNote={(note) => setDb((prev) => ({ ...prev, notes: [note, ...prev.notes] }))}
              onNotify={notify}
            />
          )}
          {section === 'assistants' && (
            <AiAssistantsView db={db} onNavigate={handleNavigate} onNotify={notify} />
          )}
          {section === 'notes' && (
            <NotesHubView db={db} onUpdateDb={setDb} onNavigate={handleNavigate} onNotify={notify} />
          )}
          {section === 'pump-selector' && (
            <PumpSelectorView
              db={db}
              onSendToEditor={handleProductToEditor}
              onSendToQuotation={handleProductToQuotation}
              onNotify={notify}
            />
          )}
          {section === 'hooks' && (
            <HooksStudioView db={db} onUpdateDb={setDb} onNavigate={handleNavigate} onNotify={notify} />
          )}
          {section === 'watermark' && (
            <BatchWatermarkView db={db} onUpdateDb={setDb} onNotify={notify} />
          )}
          {section === 'warranty' && (
            <WarrantyCertView db={db} onNotify={notify} />
          )}
          {section === 'print-kit' && (
            <PrintKitView db={db} onNotify={notify} />
          )}
          {section === 'guide' && (
            <StudioGuideView db={db} onUpdateDb={setDb} onNotify={notify} />
          )}
          {section === 'command' && (
            <MasterCommandView
              db={db}
              activeProject={activeProject}
              onUpdateDb={setDb}
              onNavigate={handleNavigate}
              onNotify={notify}
            />
          )}
          {section === 'product-library' && (
            <ProductLibraryView
              db={db}
              onUpdateDb={setDb}
              onSendToEditor={handleProductToEditor}
              onSendToQuotation={handleProductToQuotation}
              onProduceAd={handleProductToAd}
              onNavigate={handleNavigate}
              onNotify={notify}
            />
          )}
          {section === 'presentation' && <PresentationModeView db={db} />}
          {section === 'one-click' && (
            <OneClickProductionView
              db={db}
              initialPrompt={pendingPayload}
              onSaveProject={handleSaveNewProject}
              onUpdateDb={setDb}
              onNavigate={handleNavigate}
              onNotify={notify}
            />
          )}
          {section === 'director' && (
            <CinematicDirectorView
              activeProject={activeProject}
              initialPrompt={pendingPayload}
              onUpdateProject={handleUpdateProject}
              onNavigate={handleNavigate}
              onNotify={notify}
            />
          )}
          {section === 'editor' && (
            <HollywoodEditorView
              activeProject={activeProject}
              settings={db.settings}
              onUpdateProject={handleUpdateProject}
              onNotify={notify}
            />
          )}
          {section === 'montage' && (
            <AutoMontageView
              activeProject={activeProject}
              onUpdateProject={handleUpdateProject}
              onNavigate={handleNavigate}
              onNotify={notify}
            />
          )}
          {section === 'ad-lab' && (
            <AdLabView
              activeProject={activeProject}
              onSaveProject={handleSaveNewProject}
              onNavigate={handleNavigate}
              onNotify={notify}
            />
          )}
          {section === 'visualizer' && (
            <ProductVisualizerView settings={db.settings} onNotify={notify} />
          )}
          {section === 'voice-lab' && (
            <VoiceSoundLabView
              activeProject={activeProject}
              onUpdateProject={handleUpdateProject}
              onNotify={notify}
            />
          )}
          {section === 'image-studio' && (
            <ImageStudioUltraView settings={db.settings} onNotify={notify} />
          )}
          {section === 'content-factory' && (
            <ContentFactoryView
              db={db}
              initialPrompt={pendingPayload}
              onUpdateDb={setDb}
              onNavigate={handleNavigate}
              onNotify={notify}
            />
          )}
          {section === 'social' && (
            <SocialAutopilotView db={db} onUpdateDb={setDb} onNotify={notify} />
          )}
          {section === 'quotations' && (
            <QuotationProMaxView db={db} onUpdateDb={setDb} onNotify={notify} />
          )}
          {section === 'fast-templates' && (
            <FastTemplatesView
              db={db}
              onSaveProject={handleSaveNewProject}
              onNavigate={handleNavigate}
              onNotify={notify}
            />
          )}
          {section === 'social-designer' && (
            <SocialDesignerView
              db={db}
              onUpdateDb={setDb}
              onSendImageToEditor={handleSendImageToEditor}
              onNotify={notify}
            />
          )}
          {section === 'comparison' && (
            <ComparisonStudioView
              db={db}
              onSendImageToEditor={handleSendImageToEditor}
              onNotify={notify}
            />
          )}
          {section === 'media-tools' && (
            <MediaToolsView onUpdateDb={setDb} onNotify={notify} />
          )}
          {section === 'sales-replies' && (
            <SalesReplyView db={db} onNotify={notify} />
          )}
          {section === 'catalog' && (
            <CatalogPdfView db={db} onNotify={notify} />
          )}
          {section === 'qc' && (
            <QualityControlView
              activeProject={activeProject}
              settings={db.settings}
              db={db}
              onUpdateProject={handleUpdateProject}
              onNotify={notify}
            />
          )}
          {section === 'workflows' && (
            <WorkflowsView
              db={db}
              onUpdateDb={setDb}
              onNavigate={handleNavigate}
              onNotify={notify}
            />
          )}
          {section === 'arena' && (
            <ArenaView
              db={db}
              onAddNote={(note) => setDb((prev) => ({ ...prev, notes: [note, ...prev.notes] }))}
              onNavigate={handleNavigate}
              onNotify={(msg) => notify(msg, 'info')}
            />
          )}
          {section === 'carousel' && (
            <CarouselCollageView db={db} onNotify={(msg) => notify(msg, 'success')} />
          )}
          {section === 'monthly-plan' && (
            <MonthlyPlanView
              db={db}
              onAddSocialPost={handleAddSocialPost}
              onNotify={(msg) => notify(msg, 'success')}
            />
          )}
          {section === 'customers' && (
            <CustomersDeliveryView
              db={db}
              onAddCustomer={handleAddCustomer}
              onDeleteCustomer={handleDeleteCustomer}
              onCreateQuoteForCustomer={handleCreateQuoteForCustomer}
              onNotify={(msg) => notify(msg, 'success')}
            />
          )}
          {section === 'audio-pro' && (
            <MediaAudioProView
              db={db}
              activeProject={activeProject}
              onUpdateProject={(patch) => handleUpdateProject({ ...activeProject, ...patch, updatedAt: new Date().toISOString() })}
              onNotify={(msg) => notify(msg, 'success')}
            />
          )}
          {section === 'vault' && (
            <TrashAndVaultView
              db={db}
              onRestoreTrash={handleRestoreTrash}
              onPurgeTrash={(id) => setDb((prev) => ({ ...prev, trash: prev.trash.filter((t) => t.id !== id) }))}
              onClearTrash={() => {
                setDb((prev) => ({ ...prev, trash: [] }));
                notify('تم تفريغ سلة المحذوفات نهائياً.', 'info');
              }}
              onReplaceDb={(next) => setDb(next)}
              onUpdateSettings={(patch) =>
                setDb((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }))
              }
              onNotify={(msg) => notify(msg, 'info')}
            />
          )}
          {section === 'plugins' && (
            <PluginCenterView db={db} onUpdateDb={setDb} onNotify={notify} />
          )}
          {section === 'settings' && (
            <StudioSettingsView
              db={db}
              onUpdateDb={setDb}
              onReplaceDb={(next) => setDb(next)}
              onNotify={notify}
            />
          )}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation Dock */}
      <nav className="lg:hidden no-print fixed bottom-0 inset-x-0 z-30 studio-glass border-t flex items-center justify-around px-1 py-1.5">
        {(
          [
            { id: 'dashboard', label: 'الرئيسية', icon: BarChart3 },
            { id: 'command', label: 'القيادة', icon: Sparkles },
            { id: 'editor', label: 'المحرر', icon: Film },
            { id: 'quotations', label: 'الفواتير', icon: FileCheck2 },
            { id: 'social', label: 'النشر', icon: Share2 },
          ] as { id: StudioSection; label: string; icon: typeof Sparkles }[]
        ).map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.id)}
              className={`flex flex-col items-center gap-0.5 rounded-xl px-3 py-1 text-[10px] font-bold transition ${
                active ? 'text-[var(--laser-2)] nav-laser-active border' : 'text-[var(--studio-muted)] border border-transparent'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Keyboard Shortcuts Help Modal */}
      {shortcutsOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4"
          onClick={() => setShortcutsOpen(false)}
        >
          <div
            className="studio-panel laser-line w-full max-w-md rounded-2xl p-5 space-y-4 animate-view"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--studio-border)] pb-3">
              <div className="flex items-center gap-2">
                <Keyboard className="h-5 w-5 text-[var(--laser-2)]" />
                <h3 className="text-sm font-black">اختصارات لوحة المفاتيح السريعة</h3>
              </div>
              <button
                type="button"
                onClick={() => setShortcutsOpen(false)}
                className="rounded-lg p-1 text-[var(--studio-muted)] hover:text-[var(--studio-text)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2 text-xs">
              {[
                { key: 'Ctrl + K', desc: 'فتح لوحة البحث والتنقل السريع بين كل الأقسام' },
                { key: '?', desc: 'إظهار أو إخفاء نافذة الاختصارات هذه' },
                { key: 'Space', desc: 'تشغيل أو إيقاف المعاينة في محرر هوليوود' },
                { key: 'S', desc: 'تقسيم المقطع عند المؤشر الزمني في المحرر' },
                { key: 'Delete', desc: 'حذف المقطع المحدد من التايم لاين' },
                { key: 'Ctrl + Z / Y', desc: 'تراجع / إعادة الخطوات في محرر الفيديو' },
                { key: 'Esc', desc: 'إغلاق النوافذ المنبثقة السريعة' },
              ].map((row) => (
                <div
                  key={row.key}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)]/50 px-3 py-2"
                >
                  <span className="text-[var(--studio-muted)]">{row.desc}</span>
                  <kbd
                    dir="ltr"
                    className="shrink-0 rounded-md border border-[var(--studio-border-strong)] bg-[var(--studio-elevated)] px-2 py-0.5 font-mono-tech text-[11px] font-bold text-[var(--laser-2)]"
                  >
                    {row.key}
                  </kbd>
                </div>
              ))}
            </div>
            <div className="text-center font-mono-tech text-[10px] text-[var(--studio-muted)]" dir="ltr">
              {DEVELOPER_CREDIT.name} {DEVELOPER_CREDIT.handle}
            </div>
          </div>
        </div>
      )}

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        navItems={NAV_GROUPS.flatMap((g) => g.items.map((i) => ({ id: i.id, label: i.label, group: g.label })))}
        db={db}
        onNavigate={handleNavigate}
      />
      <OfflineIndicator lang={db.settings.language} />
      <ToastContainer toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))} />
    </div>
  );
}
