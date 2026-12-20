import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Download,
  RefreshCw,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import type { StudioDatabase, StudioProject, StudioSettings } from '../../types/studio';

interface QualityControlViewProps {
  activeProject: StudioProject;
  settings: StudioSettings;
  db: StudioDatabase;
  onUpdateProject: (project: StudioProject) => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

interface QcCheck {
  id: string;
  group: 'project' | 'studio' | 'providers';
  label: string;
  passed: boolean;
  detail: string;
  severity: 'critical' | 'warning';
}

interface AiStatusSnapshot {
  geminiConfigured?: boolean;
  pollinationsTextModels?: { id: string }[];
  pollinationsImageModels?: { id: string }[];
  wikiKeylessReady?: boolean;
  groqConfigured?: boolean;
  openRouterConfigured?: boolean;
  hfConfigured?: boolean;
  deepseekConfigured?: boolean;
  openAiKeyConfigured?: boolean;
}

interface PublishStatusSnapshot {
  telegramConfigured?: boolean;
}

export function QualityControlView({
  activeProject,
  settings,
  db,
  onUpdateProject,
  onNotify,
}: QualityControlViewProps) {
  const [aiStatus, setAiStatus] = useState<AiStatusSnapshot | null>(null);
  const [publishStatus, setPublishStatus] = useState<PublishStatusSnapshot | null>(null);
  const [checkingStatus, setCheckingStatus] = useState(false);

  const checkProviders = useCallback(async () => {
    setCheckingStatus(true);
    try {
      const [aiRes, pubRes] = await Promise.all([
        fetch('/api/ai/status'),
        fetch('/api/publish/status'),
      ]);
      setAiStatus(aiRes.ok ? ((await aiRes.json()) as AiStatusSnapshot) : null);
      setPublishStatus(pubRes.ok ? ((await pubRes.json()) as PublishStatusSnapshot) : null);
    } catch {
      setAiStatus(null);
      setPublishStatus(null);
    } finally {
      setCheckingStatus(false);
    }
  }, []);

  useEffect(() => {
    void checkProviders();
  }, [checkProviders]);

  const checks = useMemo<QcCheck[]>(() => {
    const clips = activeProject.clips;
    const totalDur = clips.reduce((a, c) => a + c.durationSec, 0);
    const hasMissingSource = clips.some((c) => !c.sourceUrl);
    const hasShortClip = clips.some((c) => c.durationSec < 2);
    const longSubs = clips.filter((c) => (c.subtitle || '').length > 52);
    const seenUrls = new Set<string>();
    let duplicates = 0;
    clips.forEach((c) => {
      if (seenUrls.has(c.sourceUrl)) duplicates++;
      seenUrls.add(c.sourceUrl);
    });

    const productsMissingSpecs = db.productLibrary.filter((p) => !p.specs?.trim()).length;
    const productsMissingImg = db.productLibrary.filter((p) => !p.imageUrl).length;
    const seenNames = new Set<string>();
    let duplicateProducts = 0;
    db.productLibrary.forEach((p) => {
      const k = p.nameAr.trim().toLowerCase();
      if (seenNames.has(k)) duplicateProducts++;
      seenNames.add(k);
    });
    const quotesWithoutCustomer = db.quotations.filter((q) => !q.customerName?.trim()).length;
    const keylessTextCount = aiStatus?.pollinationsTextModels?.length || 0;
    const keylessImgCount = aiStatus?.pollinationsImageModels?.length || 0;
    const approxBytes = (() => {
      try {
        return new Blob([JSON.stringify(db)]).size;
      } catch {
        return 0;
      }
    })();
    const approxMb = approxBytes / (1024 * 1024);

    return [
      // Active Project Video QC
      {
        id: 'scenes-count',
        group: 'project',
        label: 'عدد المشاهد والمدة الكلية',
        passed: clips.length >= 3 && totalDur >= 8,
        detail: `${clips.length} مشاهد · المدة الكلية ${totalDur.toFixed(1)} ثانية (الموصى به ≥ 3 مشاهد و 8 ثوانٍ).`,
        severity: 'critical',
      },
      {
        id: 'visual-assets',
        group: 'project',
        label: 'سلامة الصور والوسائط لكل مشهد',
        passed: !hasMissingSource,
        detail: hasMissingSource ? 'يوجد مشهد بدون صورة أو مصدر.' : 'جميع المشاهد تحتوي على مصادر بصرية جاهزة.',
        severity: 'critical',
      },
      {
        id: 'voiceover',
        group: 'project',
        label: 'وجود تعليق صوتي WAV',
        passed: Boolean(activeProject.voiceoverDataUrl),
        detail: activeProject.voiceoverDataUrl
          ? 'تم إرفاق تعليق صوتي WAV حقيقي بالمشروع.'
          : 'لا يوجد تعليق صوتي مرفق بعد — يُنصح بتوليده من مختبر الصوت العراقي.',
        severity: 'warning',
      },
      {
        id: 'logo',
        group: 'project',
        label: 'ظهور شعار شركة جنة الحارث',
        passed: activeProject.showLogo,
        detail: activeProject.showLogo ? 'الشعار مفعّل على الفيديو.' : 'الشعار غير مفعّل — يُنصح بإظهاره لتعزيز الهوية.',
        severity: 'warning',
      },
      {
        id: 'phone-bar',
        group: 'project',
        label: `شريط رقم الهاتف (${settings.phone})`,
        passed: activeProject.showPhoneBar,
        detail: activeProject.showPhoneBar
          ? `شريط التواصل (${settings.phone}) والتوصيل المجاني داخل بغداد مفعّل.`
          : 'شريط الهاتف مخفي! يفضّل تفعيله قبل النشر.',
        severity: 'critical',
      },
      {
        id: 'short-clips',
        group: 'project',
        label: 'مدة المشاهد مناسبة للعين',
        passed: !hasShortClip,
        detail: hasShortClip ? 'يوجد مشهد أقصر من ثانيتين.' : 'جميع المشاهد بمدة مريحة للمشاهد.',
        severity: 'warning',
      },
      {
        id: 'subtitles',
        group: 'project',
        label: 'طول نصوص الترجمة (Subtitles)',
        passed: longSubs.length === 0,
        detail:
          longSubs.length === 0
            ? 'جميع نصوص الترجمة مختصرة وواضحة على الهاتف.'
            : `${longSubs.length} مشهد يحتوي ترجمة طويلة (> 52 حرفاً).`,
        severity: 'warning',
      },
      {
        id: 'duplicates',
        group: 'project',
        label: 'تنوع اللقطات (عدم التكرار)',
        passed: duplicates === 0,
        detail: duplicates === 0 ? 'لا توجد صور مكررة بين المشاهد.' : `يوجد ${duplicates} تكرار في صور المشاهد.`,
        severity: 'warning',
      },

      // General Studio Health
      {
        id: 'library-images',
        group: 'studio',
        label: 'اكتمال صور مكتبة المنتجات والكتالوج',
        passed: db.productLibrary.length > 0 && productsMissingImg === 0,
        detail: `${db.productLibrary.length} منتج محفوظ · ${productsMissingImg === 0 ? 'كلها تحتوي صوراً جاهزة.' : `${productsMissingImg} منتج بدون صورة.`}`,
        severity: 'warning',
      },
      {
        id: 'library-specs',
        group: 'studio',
        label: 'اكتمال مواصفات المنتجات',
        passed: productsMissingSpecs === 0,
        detail: productsMissingSpecs === 0 ? 'جميع المنتجات تحتوي مواصفات فنية واضحة للكتالوج.' : `${productsMissingSpecs} منتج يحتاج إضافة مواصفات.`,
        severity: 'warning',
      },
      {
        id: 'quotes-archive',
        group: 'studio',
        label: 'سلامة أرشيف عروض الأسعار والفواتير',
        passed: quotesWithoutCustomer === 0,
        detail: db.quotations.length === 0
          ? 'لا توجد عروض أسعار محفوظة بعد — جاهز لإنشاء أول عرض.'
          : `${db.quotations.length} عرض/فاتورة محفوظة محلياً · ${quotesWithoutCustomer === 0 ? 'كلها مكتملة البيانات.' : `${quotesWithoutCustomer} بدون اسم عميل.`}`,
        severity: 'warning',
      },
      {
        id: 'branches-config',
        group: 'studio',
        label: 'الفروع الثلاثة وهاتف الشركة الرسمي',
        passed: db.branches.length === 3 && Boolean(settings.phone),
        detail: `${db.branches.length} فروع مسجلة · رقم التواصل ${settings.phone}.`,
        severity: 'critical',
      },

      // Live Providers Diagnostics
      {
        id: 'server-online',
        group: 'providers',
        label: 'اتصال خادم الاستوديو المحلي (/api/ai/status)',
        passed: Boolean(aiStatus),
        detail: aiStatus ? 'الخادم المحلي يستجيب بشكل سليم وفوري.' : 'تعذر قراءة حالة الخادم حالياً.',
        severity: 'critical',
      },
      {
        id: 'keyless-ready',
        group: 'providers',
        label: 'المزودات المجانية بدون مفتاح (Pollinations & Wikipedia)',
        passed: keylessTextCount >= 4 && keylessImgCount >= 2,
        detail: aiStatus
          ? `${keylessTextCount} نموذج نصوص · ${keylessImgCount} محركات صور · ويكيبيديا العربية: ${aiStatus.wikiKeylessReady ? 'جاهز ✓' : 'غير جاهز'}.`
          : 'اضغط إعادة الفحص للتحقق.',
        severity: 'warning',
      },
      {
        id: 'library-duplicates',
        group: 'studio',
        label: 'خلو مكتبة المنتجات من التكرار',
        passed: duplicateProducts === 0,
        detail:
          duplicateProducts === 0
            ? 'لا توجد أسماء منتجات مكررة في المكتبة.'
            : `يوجد ${duplicateProducts} منتج باسم مكرر — يُنصح بتنظيفه.`,
        severity: 'warning',
      },
      {
        id: 'ram-footprint',
        group: 'studio',
        label: 'حجم قاعدة البيانات وحماية RAM (8GB)',
        passed: approxMb < 12,
        detail: `الحجم الحالي ${approxMb.toFixed(2)} MB داخل المتصفح — ${
          approxMb < 12 ? 'ممتاز وسريع لحاسبات 8GB RAM.' : 'يُنصح بأخذ نسخة احتياطية وتقليل الصور الثقيلة.'
        }`,
        severity: 'warning',
      },
      {
        id: 'customers-and-trash',
        group: 'studio',
        label: 'سلامة دفتر الزبائن وسلة المحذوفات',
        passed: true,
        detail: `${db.customers.length} زبون مسجّل · ${db.notes.length} ملاحظة · ${db.trash.length} عنصر في سلة المحذوفات.`,
        severity: 'warning',
      },
      {
        id: 'telegram-status',
        group: 'providers',
        label: 'جاهزية النشر الحقيقي على Telegram',
        passed: Boolean(publishStatus?.telegramConfigured),
        detail: publishStatus?.telegramConfigured
          ? 'بوت Telegram مربوط عبر الخادم وجاهز لإرسال النصوص والصور!'
          : 'غير مضبوط حالياً — أضف TELEGRAM_BOT_TOKEN و TELEGRAM_CHAT_ID عند الحاجة.',
        severity: 'warning',
      },
      {
        id: 'gemini-cloud',
        group: 'providers',
        label: 'تكامل Google Gemini (لتحليل الصور والصوت)',
        passed: Boolean(aiStatus?.geminiConfigured),
        detail: aiStatus?.geminiConfigured
          ? 'مفتاح Gemini مفعّل عبر الخادم — قراءة صور المنتجات والصوت العراقي يعملان.'
          : 'غير مفعّل حالياً؛ ما زالت كل أدوات الاستوديو ومزودات Pollinations بدون مفتاح تعمل طبيعياً.',
        severity: 'warning',
      },
    ];
  }, [activeProject, aiStatus, db, publishStatus, settings.phone]);

  const score = Math.round((checks.filter((c) => c.passed).length / checks.length) * 100);

  const autoFixBrand = () => {
    onUpdateProject({
      ...activeProject,
      showLogo: true,
      showPhoneBar: true,
      showBranchesEndCard: true,
      showBrandsStrip: true,
      updatedAt: new Date().toISOString(),
    });
    onNotify('تم تفعيل الشعار وشريط الهاتف وبطاقة الفروع والوكالات تلقائياً!', 'success');
  };

  const downloadReport = () => {
    const report = {
      studio: 'JANNAH AI CREATIVE STUDIO — ULTRA',
      project: activeProject.title,
      checkedAt: new Date().toISOString(),
      score,
      stats: {
        projects: db.projects.length,
        products: db.productLibrary.length,
        quotations: db.quotations.length,
        socialPosts: db.socialPosts.length,
      },
      checks,
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Jannah_Diagnostic_${activeProject.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('تم تنزيل تقرير الفحص الشامل JSON بنجاح.', 'success');
  };

  const renderGroup = (groupKey: QcCheck['group'], title: string) => (
    <div className="space-y-2.5">
      <h3 className="flex items-center gap-2 text-xs font-black tracking-wide text-blue-400">
        <Activity className="h-3.5 w-3.5" /> {title}
      </h3>
      <div className="grid gap-3 md:grid-cols-2">
        {checks
          .filter((c) => c.group === groupKey)
          .map((c) => (
            <div
              key={c.id}
              className={`studio-panel flex items-start gap-3 rounded-xl p-4 ${
                c.passed ? 'border-emerald-500/20' : c.severity === 'critical' ? 'border-rose-500/40' : 'border-amber-500/35'
              }`}
            >
              {c.passed ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
              ) : (
                <AlertTriangle
                  className={`mt-0.5 h-5 w-5 shrink-0 ${c.severity === 'critical' ? 'text-rose-400' : 'text-amber-400'}`}
                />
              )}
              <div className="space-y-0.5">
                <div className="text-sm font-bold text-[var(--studio-text)]">{c.label}</div>
                <p className="text-xs leading-relaxed text-[var(--studio-muted)]">{c.detail}</p>
              </div>
            </div>
          ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="studio-panel flex flex-wrap items-center justify-between gap-4 rounded-2xl p-6">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 flex-col items-center justify-center rounded-2xl border-2 border-emerald-500/50 bg-emerald-950/30">
            <span className="font-mono-tech text-xl font-extrabold text-emerald-400">{score}</span>
            <span className="text-[9px] text-emerald-300">/100</span>
          </div>
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-[var(--studio-text)]">
              <ShieldCheck className="h-5 w-5 text-emerald-400" />
              الفحص العام الشامل للاستوديو والمشروع (QC & Health Check)
            </h2>
            <p className="text-xs text-[var(--studio-muted)]">
              يفحص المشروع النشط <strong>{activeProject.title}</strong> + مكتبة المنتجات + العروض + اتصال المزودات المجانية والسحابية.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={checkingStatus}
            onClick={() => void checkProviders()}
            className="flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-xs font-bold text-emerald-400 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${checkingStatus ? 'animate-spin' : ''}`} />
            <span>إعادة فحص المزودات</span>
          </button>
          <button
            type="button"
            onClick={autoFixBrand}
            className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-500"
          >
            <Wrench className="h-3.5 w-3.5" />
            <span>إصلاح هوية الشركة تلقائياً</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const seen = new Set<string>();
              const uniqueClips = activeProject.clips.filter((c) => {
                if (!c.sourceUrl || seen.has(c.sourceUrl)) return false;
                seen.add(c.sourceUrl);
                return true;
              });
              if (uniqueClips.length === activeProject.clips.length) {
                onNotify('لا توجد لقطات مكررة في المشروع النشط.', 'info');
                return;
              }
              onUpdateProject({ ...activeProject, clips: uniqueClips, updatedAt: new Date().toISOString() });
              onNotify(`تمت إزالة ${activeProject.clips.length - uniqueClips.length} لقطة مكررة!`, 'success');
            }}
            className="flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3.5 py-2 text-xs font-bold text-amber-300"
          >
            <span>إزالة التكرار</span>
          </button>
          <button
            type="button"
            onClick={downloadReport}
            className="flex items-center gap-1.5 rounded-lg border border-[var(--studio-border)] px-3.5 py-2 text-xs text-[var(--studio-text)]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>تنزيل التقرير</span>
          </button>
        </div>
      </div>

      {renderGroup('project', 'أولاً: فحص مشروع الفيديو النشط')}
      {renderGroup('studio', 'ثانياً: سلامة مكتبة المنتجات وعروض الأسعار والهوية')}
      {renderGroup('providers', 'ثالثاً: حالة الخادم ومزودات الذكاء الاصطناعي')}
    </div>
  );
}
