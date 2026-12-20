import { useMemo, useRef, useState } from 'react';
import {
  Box,
  Camera,
  CheckCircle2,
  FilePlus2,
  Film,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
} from 'lucide-react';
import { findBrandLogoUrl, OFFICIAL_BRAND_LOGOS, PARTNER_BRANDS } from '../../data/studioDefaults';
import type { ProductMediaItem, StudioDatabase, StudioSection } from '../../types/studio';

interface Props {
  db: StudioDatabase;
  onUpdateDb: React.Dispatch<React.SetStateAction<StudioDatabase>>;
  onSendToEditor: (product: ProductMediaItem) => void;
  onSendToQuotation: (product: ProductMediaItem) => void;
  onProduceAd: (product: ProductMediaItem) => void;
  onNavigate: (section: StudioSection, payload?: string) => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const CATEGORIES = [
  'مضخات طرد مركزي',
  'مضخات غاطسة',
  'منظومات الحريق',
  'ماطورات الكهرباء',
  'مضخات الدهن والزفت',
  'معدات صناعية',
];

function createEmptyDraft(): Omit<ProductMediaItem, 'id' | 'createdAt'> {
  return {
    nameAr: '',
    nameEn: '',
    brand: 'شركة جنة الحارث',
    brandLogoUrl: undefined,
    category: 'مضخات طرد مركزي',
    specs: '',
    suggestedAdHook: '',
    englishVideoPrompt: '',
    suggestedSubtitle: '',
    imageUrl: '',
  };
}

export function ProductLibraryView({
  db,
  onUpdateDb,
  onSendToEditor,
  onSendToQuotation,
  onProduceAd,
  onNavigate,
  onNotify,
}: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<Omit<ProductMediaItem, 'id' | 'createdAt'>>(createEmptyDraft);
  const [uploadedMime, setUploadedMime] = useState<string>('image/jpeg');
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [analyzing, setAnalyzing] = useState(false);
  const [search, setSearch] = useState('');
  const [brandFilter, setBrandFilter] = useState<string>('all');
  const [dragging, setDragging] = useState(false);
  const [aiFilled, setAiFilled] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.productLibrary.filter((item) => {
      if (brandFilter !== 'all' && !item.brand.toLowerCase().includes(brandFilter.toLowerCase())) {
        return false;
      }
      if (!q) return true;
      return (
        item.nameAr.toLowerCase().includes(q) ||
        item.nameEn.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.specs.toLowerCase().includes(q)
      );
    });
  }, [db.productLibrary, search, brandFilter]);

  const handleFileSelected = (file: File | undefined | null) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('يرجى اختيار ملف صورة صالح (JPG / PNG / WebP).', 'error');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      onNotify('حجم الصورة كبير جداً (الحد الأقصى 8MB).', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setUploadedMime(file.type || 'image/jpeg');
      setUploadedFileName(file.name || '');
      setDraft((prev) => ({ ...prev, imageUrl: dataUrl }));
      setAiFilled(false);
      onNotify('تم تحميل الصورة — اضغط "تحليل وإضافة تلقائية" لاستخراج البيانات!', 'info');
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyzeWithAi = async () => {
    if (!draft.imageUrl) {
      onNotify('ارفع صورة منتج أولاً لتحليلها.', 'error');
      return;
    }
    setAnalyzing(true);
    try {
      const res = await fetch('/api/ai/analyze-product-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: draft.imageUrl, mimeType: uploadedMime }),
      });
      const data = (await res.json()) as Partial<ProductMediaItem> & { error?: string };
      if (!res.ok || data.error) {
        // Friendly local keyword fallback from filename so user never dead-ends without Gemini key
        const lower = (uploadedFileName || '').toLowerCase();
        const cleaned = uploadedFileName.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
        let guessedBrand = 'شركة جنة الحارث';
        let guessedCat = 'مضخات طرد مركزي';
        if (lower.includes('hlem')) guessedBrand = 'HLEM';
        else if (lower.includes('turksan')) guessedBrand = 'TURKSAN POMPA';
        else if (lower.includes('iran')) guessedBrand = 'IRANIAN PUMP';
        else if (lower.includes('general')) guessedBrand = 'GENERAL TECH';
        else if (lower.includes('dfu') || lower.includes('alhareth')) guessedBrand = 'D&FU ALHARETH';
        if (lower.includes('fire') || lower.includes('حريق')) guessedCat = 'منظومات الحريق';
        else if (lower.includes('sub') || lower.includes('غاطس')) guessedCat = 'مضخات غاطسة';
        else if (lower.includes('motor') || lower.includes('ماطور')) guessedCat = 'ماطورات الكهرباء';
        else if (lower.includes('oil') || lower.includes('دهن') || lower.includes('زفت')) guessedCat = 'مضخات الدهن والزفت';

        setDraft((prev) => ({
          ...prev,
          nameAr: prev.nameAr || cleaned || guessedCat,
          nameEn: prev.nameEn || cleaned || guessedCat,
          brand: guessedBrand,
          brandLogoUrl: findBrandLogoUrl(guessedBrand),
          category: guessedCat,
          specs: prev.specs || 'متوفر لدى شركة جنة الحارث · مفحوص بورشة الربط',
          suggestedAdHook: prev.suggestedAdHook || `${cleaned || guessedCat} أصلي مع توصيل مجاني داخل بغداد!`,
          suggestedSubtitle: prev.suggestedSubtitle || `${guessedBrand} · 07713213240`,
          englishVideoPrompt: prev.englishVideoPrompt || `Clean industrial studio product showcase of ${cleaned || guessedCat}, crisp rim light`,
        }));
        onNotify('تمت التعبئة الأولية من اسم الملف — راجع البيانات قبل الحفظ (لتحليل الصورة بالرؤية فعّل Gemini).', 'info');
        return;
      }
      const detectedBrand = data.brand || 'شركة جنة الحارث';
      setDraft((prev) => ({
        ...prev,
        nameAr: data.nameAr || prev.nameAr,
        nameEn: data.nameEn || prev.nameEn,
        brand: detectedBrand,
        brandLogoUrl: findBrandLogoUrl(detectedBrand),
        category: data.category || prev.category,
        specs: data.specs || prev.specs,
        suggestedAdHook: data.suggestedAdHook || prev.suggestedAdHook,
        englishVideoPrompt: data.englishVideoPrompt || prev.englishVideoPrompt,
        suggestedSubtitle: data.suggestedSubtitle || prev.suggestedSubtitle,
      }));
      setAiFilled(true);
      onNotify('تم تحليل الصورة وتعبئة اسم المنتج والعلامة والمواصفات والبرومبت تلقائياً!', 'success');
    } catch {
      onNotify('تعذر الاتصال بالخادم لتحليل الصورة.', 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSaveProduct = () => {
    if (!draft.imageUrl) {
      onNotify('ارفع صورة للمنتج قبل الحفظ.', 'error');
      return;
    }
    if (!draft.nameAr.trim()) {
      onNotify('أدخل اسم المنتج بالعربية أو استخدم التحليل التلقائي.', 'error');
      return;
    }
    const newItem: ProductMediaItem = {
      id: `prod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ...draft,
      nameAr: draft.nameAr.trim(),
      nameEn: draft.nameEn.trim() || draft.nameAr.trim(),
      brand: draft.brand.trim() || 'شركة جنة الحارث',
      brandLogoUrl: draft.brandLogoUrl || findBrandLogoUrl(draft.brand),
      createdAt: new Date().toISOString(),
    };
    onUpdateDb((prev) => ({
      ...prev,
      productLibrary: [newItem, ...prev.productLibrary],
    }));
    setDraft(createEmptyDraft());
    setAiFilled(false);
    onNotify(`تم حفظ "${newItem.nameAr}" في مكتبة المنتجات الإبداعية!`, 'success');
  };

  const handleDelete = (id: string, name: string) => {
    onUpdateDb((prev) => {
      const target = prev.productLibrary.find((p) => p.id === id);
      return {
        ...prev,
        productLibrary: prev.productLibrary.filter((p) => p.id !== id),
        trash: target
          ? [
              {
                id: `tr-prod-${Date.now()}`,
                kind: 'product' as const,
                label: target.nameAr,
                deletedAt: new Date().toISOString(),
                payload: target,
              },
              ...prev.trash,
            ].slice(0, 60)
          : prev.trash,
      };
    });
    onNotify(`تم نقل "${name}" إلى سلة المحذوفات (قابل للاسترجاع).`, 'info');
  };

  return (
    <div className="space-y-6">
      {/* Header + Official Brand Strip */}
      <div className="studio-panel overflow-hidden p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-emerald-500 text-white shadow-md">
                <Camera className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-black text-[var(--studio-text)]">
                  مكتبة المنتجات الذكية (إضافة منتج من صورة بالـ AI)
                </h2>
                <p className="text-xs text-[var(--studio-muted)]">
                  ارفع صورة أي مضخة أو ماطور — الذكاء الاصطناعي يقرأها ويضيف الاسم والوكالة والمواصفات وجملة الإعلان والبرومبت تلقائياً.
                </p>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {OFFICIAL_BRAND_LOGOS.slice(1).map((logo) => (
              <button
                key={logo.id}
                type="button"
                onClick={() => setBrandFilter(brandFilter === logo.name ? 'all' : logo.name)}
                className={`flex h-10 items-center justify-center rounded-lg border bg-white px-2 transition ${
                  brandFilter === logo.name
                    ? 'border-emerald-400 ring-2 ring-emerald-400/40 scale-105'
                    : 'border-slate-200 hover:border-blue-400 opacity-90 hover:opacity-100'
                }`}
                title={`تصفية حسب ${logo.name}`}
              >
                <img src={logo.url} alt={logo.name} className="h-7 max-w-[78px] object-contain" />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Add Product from Image — AI Auto-Fill Studio */}
      <div className="studio-panel p-5">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-black text-[var(--studio-text)]">
            <Sparkles className="h-4 w-4 text-emerald-400" />
            إضافة منتج جديد من صورة (الذكاء الاصطناعي يعبّي كل الحقول)
          </h3>
          {aiFilled && (
            <span className="flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1 text-[11px] font-bold text-emerald-400 border border-emerald-500/30">
              <CheckCircle2 className="h-3.5 w-3.5" />
              تمت التعبئة تلقائياً بالذكاء الاصطناعي
            </span>
          )}
        </div>

        <div className="grid gap-5 lg:grid-cols-12">
          {/* Upload / Preview Dropzone */}
          <div className="lg:col-span-4 space-y-3">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                handleFileSelected(e.dataTransfer.files?.[0]);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`group relative flex min-h-[240px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed p-4 text-center transition ${
                dragging
                  ? 'border-emerald-400 bg-emerald-500/10'
                  : 'border-[var(--studio-border-strong)] bg-[var(--studio-bg)]/60 hover:border-blue-500/70'
              }`}
            >
              {draft.imageUrl ? (
                <>
                  <img
                    src={draft.imageUrl}
                    alt="معاينة المنتج"
                    className="max-h-[220px] w-full rounded-xl object-contain"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-2 text-[11px] font-bold text-white opacity-0 transition group-hover:opacity-100">
                    اضغط لتغيير الصورة
                  </div>
                </>
              ) : (
                <div className="space-y-2">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600/15 text-blue-400">
                    <Upload className="h-6 w-6" />
                  </div>
                  <div className="text-xs font-extrabold text-[var(--studio-text)]">
                    اسحب صورة المنتج هنا أو اضغط للاختيار
                  </div>
                  <div className="text-[11px] text-[var(--studio-muted)]">
                    JPG / PNG / WebP — حتى 8MB
                  </div>
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleFileSelected(e.target.files?.[0])}
              />
            </div>

            <button
              type="button"
              onClick={handleAnalyzeWithAi}
              disabled={!draft.imageUrl || analyzing}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-blue-600 to-emerald-600 px-4 py-3 text-xs font-black text-white shadow-lg transition hover:brightness-110 disabled:opacity-45"
            >
              {analyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  جاري فحص الصورة واستخراج البيانات...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  تحليل الصورة وتعبئة الحقول بالذكاء الاصطناعي
                </>
              )}
            </button>
          </div>

          {/* Auto-Filled Editable Fields */}
          <div className="lg:col-span-8 grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-bold text-[var(--studio-muted)]">
                اسم المنتج (عربي) *
              </label>
              <input
                value={draft.nameAr}
                onChange={(e) => setDraft((p) => ({ ...p, nameAr: e.target.value }))}
                placeholder="مثال: مضخة طرد مركزي صناعية"
                className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs text-[var(--studio-text)]"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold text-[var(--studio-muted)]">
                اسم المنتج (إنجليزي)
              </label>
              <input
                dir="ltr"
                value={draft.nameEn}
                onChange={(e) => setDraft((p) => ({ ...p, nameEn: e.target.value }))}
                placeholder="e.g. Industrial Centrifugal Pump"
                className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs text-[var(--studio-text)]"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold text-[var(--studio-muted)]">
                الوكالة / العلامة التجارية
              </label>
              <select
                value={draft.brand}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    brand: e.target.value,
                    brandLogoUrl: findBrandLogoUrl(e.target.value),
                  }))
                }
                className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs text-[var(--studio-text)]"
              >
                <option value="شركة جنة الحارث">شركة جنة الحارث</option>
                {PARTNER_BRANDS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold text-[var(--studio-muted)]">
                التصنيف
              </label>
              <select
                value={draft.category}
                onChange={(e) => setDraft((p) => ({ ...p, category: e.target.value }))}
                className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs text-[var(--studio-text)]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-[11px] font-bold text-[var(--studio-muted)]">
                المواصفات الظاهرة (للفواتير والإعلانات)
              </label>
              <input
                value={draft.specs}
                onChange={(e) => setDraft((p) => ({ ...p, specs: e.target.value }))}
                placeholder="مثال: هيكل معدني أزرق · قاعدة تثبيت · مفحوصة بورشة الربط"
                className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs text-[var(--studio-text)]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-[11px] font-bold text-[var(--studio-muted)]">
                جملة إعلانية عراقية مقترحة (Hook)
              </label>
              <input
                value={draft.suggestedAdHook}
                onChange={(e) => setDraft((p) => ({ ...p, suggestedAdHook: e.target.value }))}
                placeholder="مثال: إذا تدور على قوة وثبات... الحل يم شركة جنة الحارث!"
                className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs text-[var(--studio-text)]"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold text-[var(--studio-muted)]">
                سطر ترجمة قصير للفيديو (Subtitle)
              </label>
              <input
                value={draft.suggestedSubtitle}
                onChange={(e) => setDraft((p) => ({ ...p, suggestedSubtitle: e.target.value }))}
                placeholder="أصلية 100% · توصيل مجاني داخل بغداد"
                className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs text-[var(--studio-text)]"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold text-[var(--studio-muted)]">
                برومبت الفيديو الإنجليزي (AI Video Prompt)
              </label>
              <input
                dir="ltr"
                value={draft.englishVideoPrompt}
                onChange={(e) => setDraft((p) => ({ ...p, englishVideoPrompt: e.target.value }))}
                placeholder="Cinematic commercial shot of..."
                className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs text-[var(--studio-text)]"
              />
            </div>

            <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="text-[11px] text-[var(--studio-muted)]">
                تُحفظ محلياً في جهازك وتُستخدم فوراً في المحرر، عروض الأسعار، ووضع عرض المحل.
              </div>
              <button
                type="button"
                onClick={handleSaveProduct}
                className="flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-black text-white shadow-md hover:bg-emerald-500"
              >
                <Plus className="h-4 w-4" />
                حفظ المنتج في المكتبة
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Saved Products Gallery */}
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="text-sm font-black text-[var(--studio-text)]">
            المنتجات المحفوظة ({filtered.length} / {db.productLibrary.length})
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute start-3 top-2.5 h-3.5 w-3.5 text-[var(--studio-muted)]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="بحث بالاسم أو الوكالة..."
                className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface)] py-2 ps-8 pe-3 text-xs text-[var(--studio-text)]"
              />
            </div>
            {brandFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setBrandFilter('all')}
                className="rounded-xl border border-blue-500/40 bg-blue-600/15 px-3 py-2 text-[11px] font-bold text-blue-400"
              >
                إظهار الكل ({brandFilter} ×)
              </button>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((item) => {
            const logoUrl = item.brandLogoUrl || findBrandLogoUrl(item.brand);
            return (
              <div
                key={item.id}
                className="studio-panel group flex flex-col overflow-hidden transition hover:border-blue-500/50"
              >
                <div className="relative h-48 overflow-hidden bg-gradient-to-br from-slate-900 to-slate-800 p-3 flex items-center justify-center">
                  <img
                    src={item.imageUrl}
                    alt={item.nameAr}
                    className="max-h-full max-w-full rounded-lg object-contain transition duration-300 group-hover:scale-105"
                  />
                  {logoUrl && (
                    <div className="absolute end-2.5 top-2.5 flex h-9 items-center rounded-lg border border-slate-200 bg-white px-2 shadow-md">
                      <img src={logoUrl} alt={item.brand} className="h-6 max-w-[68px] object-contain" />
                    </div>
                  )}
                  <span className="absolute start-2.5 bottom-2.5 rounded-md bg-black/75 px-2 py-0.5 text-[10px] font-bold text-emerald-300 backdrop-blur-xs">
                    {item.category}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-4 space-y-2.5">
                  <div>
                    <h4 className="text-sm font-black text-[var(--studio-text)]">{item.nameAr}</h4>
                    <div className="flex items-center justify-between text-[11px] text-[var(--studio-muted)]">
                      <span dir="ltr">{item.nameEn}</span>
                      <span className="font-bold text-blue-400">{item.brand}</span>
                    </div>
                  </div>

                  {item.specs && (
                    <p className="text-[11px] leading-relaxed text-[var(--studio-muted)] line-clamp-2">
                      {item.specs}
                    </p>
                  )}

                  {item.suggestedAdHook && (
                    <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-2.5 py-1.5 text-[11px] text-emerald-300">
                      "{item.suggestedAdHook}"
                    </div>
                  )}

                  {/* Quick One-Click Dispatch Actions */}
                  <div className="mt-auto grid grid-cols-2 gap-1.5 pt-2">
                    <button
                      type="button"
                      onClick={() => onSendToEditor(item)}
                      className="flex items-center justify-center gap-1 rounded-lg bg-blue-600/15 px-2 py-1.5 text-[11px] font-bold text-blue-400 hover:bg-blue-600 hover:text-white transition"
                    >
                      <Film className="h-3.5 w-3.5" />
                      لمحرر الفيديو
                    </button>
                    <button
                      type="button"
                      onClick={() => onSendToQuotation(item)}
                      className="flex items-center justify-center gap-1 rounded-lg bg-emerald-600/15 px-2 py-1.5 text-[11px] font-bold text-emerald-400 hover:bg-emerald-600 hover:text-white transition"
                    >
                      <FilePlus2 className="h-3.5 w-3.5" />
                      لعرض السعر
                    </button>
                    <button
                      type="button"
                      onClick={() => onProduceAd(item)}
                      className="flex items-center justify-center gap-1 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-elevated)] px-2 py-1.5 text-[11px] font-bold text-[var(--studio-text)] hover:border-blue-500/50"
                    >
                      <Wand2 className="h-3.5 w-3.5 text-amber-400" />
                      إعلان فوري
                    </button>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => onNavigate('visualizer')}
                        className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-elevated)] px-2 py-1.5 text-[11px] font-bold text-[var(--studio-text)] hover:border-emerald-500/50"
                        title="عرض 360°"
                      >
                        <Box className="h-3.5 w-3.5 text-emerald-400" />
                        360°
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id, item.nameAr)}
                        className="rounded-lg border border-red-500/25 bg-red-500/10 px-2 py-1.5 text-red-400 hover:bg-red-500 hover:text-white transition"
                        title="حذف المنتج"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
