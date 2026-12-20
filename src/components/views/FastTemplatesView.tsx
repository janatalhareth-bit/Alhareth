import { useState } from 'react';
import { Clock, Film, Flame, Layers, MapPin, Sparkles, Zap } from 'lucide-react';
import { STUDIO_ASSETS } from '../../data/studioDefaults';
import type { PromoBadgeId, StudioDatabase, StudioProject, StudioSection, TimelineClip } from '../../types/studio';

interface Props {
  db: StudioDatabase;
  onSaveProject: (project: StudioProject) => void;
  onNavigate: (section: StudioSection) => void;
  onNotify: (text: string, type?: 'success' | 'error' | 'info') => void;
}

interface FastTemplate {
  id: string;
  title: string;
  subtitle: string;
  aspect: '9:16' | '16:9' | '1:1';
  durationLabel: string;
  badge: PromoBadgeId;
  colorClass: string;
  icon: typeof Zap;
  buildClips: (productUrl: string, productTitle: string, phone: string) => TimelineClip[];
}

function makeClip(partial: Partial<TimelineClip> & Pick<TimelineClip, 'id' | 'title' | 'startSec' | 'durationSec' | 'sourceUrl'>): TimelineClip {
  return {
    track: 'video',
    speed: 1,
    mediaType: 'image',
    cameraMove: 'zoom-in',
    transition: 'fade',
    opacity: 1,
    scaleStart: 1,
    scaleEnd: 1.08,
    brightness: 103,
    contrast: 106,
    saturation: 108,
    chromaKeyEnabled: false,
    chromaKeyColor: '#00ff00',
    chromaKeyTolerance: 35,
    lut: 'industrial-blue',
    mask: 'none',
    textAnim: 'fade-up',
    volume: 1,
    ...partial,
  };
}

const FAST_TEMPLATES: FastTemplate[] = [
  {
    id: 'flash-discount',
    title: 'إعلان خصم سريع (Reels / TikTok)',
    subtitle: '3 مشاهد خاطفة مع شارة عرض خاص وحركة زووم سريعة — مثالي للإعلانات اليومية.',
    aspect: '9:16',
    durationLabel: '10 ثواني',
    badge: 'special-offer',
    colorClass: 'from-rose-600 to-amber-500',
    icon: Flame,
    buildClips: (prodUrl, prodTitle, phone) => [
      makeClip({
        id: `ft-d1-${Date.now()}`,
        title: 'افتتاحية العرض الخاص',
        startSec: 0,
        durationSec: 3,
        sourceUrl: prodUrl,
        cameraMove: 'zoom-in',
        subtitle: `عرض خاص اليوم · ${prodTitle}`,
        narration: `لا تفوّت العرض الخاص من شركة جنة الحارث على ${prodTitle}!`,
        lut: 'high-contrast',
        textAnim: 'pop',
      }),
      makeClip({
        id: `ft-d2-${Date.now()}`,
        title: 'ضمان الفحص والتشغيل',
        startSec: 3,
        durationSec: 3.5,
        sourceUrl: STUDIO_ASSETS.banner,
        cameraMove: 'pan-right',
        transition: 'slide-left',
        subtitle: 'وكالات أصلية · مفحوصة بالورشة',
        narration: 'جودة أصلية مع فحص وتشغيل فعلي قبل التسليم وتوصيل مجاني داخل بغداد.',
        lut: 'industrial-blue',
      }),
      makeClip({
        id: `ft-d3-${Date.now()}`,
        title: 'دعوة للطلب المباشر',
        startSec: 6.5,
        durationSec: 3.5,
        sourceUrl: prodUrl,
        cameraMove: 'zoom-out',
        transition: 'zoom-cross',
        subtitle: `اطلب هسه: ${phone} · توصيل مجاني`,
        narration: `الكمية محدودة! راسلنا أو خابرنا فوراً على ${phone}.`,
        lut: 'emerald-brand',
      }),
    ],
  },
  {
    id: 'new-arrival',
    title: 'وصول دفعة جديدة (New Arrival)',
    subtitle: 'تصميم مربع 1:1 احترافي لفيسبوك وإنستغرام يعلن وصول وجبة جديدة من المخازن.',
    aspect: '1:1',
    durationLabel: '12 ثانية',
    badge: 'original-100',
    colorClass: 'from-blue-600 to-cyan-500',
    icon: Sparkles,
    buildClips: (prodUrl, prodTitle, phone) => [
      makeClip({
        id: `ft-n1-${Date.now()}`,
        title: 'وصول وجبة جديدة',
        startSec: 0,
        durationSec: 3.5,
        sourceUrl: STUDIO_ASSETS.banner,
        cameraMove: 'zoom-in',
        subtitle: 'وصلت دفعة جديدة · شركة جنة الحارث',
        narration: 'وصلت وجبة جديدة وأصلية إلى مخازن شركة جنة الحارث في بغداد!',
      }),
      makeClip({
        id: `ft-n2-${Date.now()}`,
        title: 'استعراض المنتج الجديد',
        startSec: 3.5,
        durationSec: 4.5,
        sourceUrl: prodUrl,
        cameraMove: 'pan-left',
        transition: 'wipe',
        subtitle: `${prodTitle} · متوفر الآن`,
        narration: `${prodTitle} متوفر بكل القياسات وبسعر منافس للتجهيز الفوري.`,
        lut: 'cinematic-teal',
      }),
      makeClip({
        id: `ft-n3-${Date.now()}`,
        title: 'الفروع والتواصل',
        startSec: 8,
        durationSec: 4,
        sourceUrl: STUDIO_ASSETS.logoOfficial,
        cameraMove: 'zoom-out',
        transition: 'fade',
        subtitle: `سيد سلطان علي · الكرغولية | ${phone}`,
        narration: `زورونا بفروعنا الثلاثة أو اتصلوا على ${phone} والتوصيل مجاني داخل بغداد.`,
        lut: 'none',
      }),
    ],
  },
  {
    id: 'three-branches',
    title: 'جولة الفروع الثلاثة (16:9)',
    subtitle: 'فيديو تعريفي أفقي يعرض هوية الشركة والوكالات ومواقع الفروع الثلاثة في بغداد.',
    aspect: '16:9',
    durationLabel: '16 ثانية',
    badge: 'free-delivery',
    colorClass: 'from-emerald-600 to-teal-500',
    icon: MapPin,
    buildClips: (_prodUrl, _prodTitle, phone) => [
      makeClip({
        id: `ft-b1-${Date.now()}`,
        title: 'افتتاحية جنة الحارث',
        startSec: 0,
        durationSec: 4,
        sourceUrl: STUDIO_ASSETS.banner,
        cameraMove: 'zoom-in',
        subtitle: 'شركة جنة الحارث · وكالات عالمية أصلية',
        narration: 'شركة جنة الحارث... أقرب إلك مما تتوقع بثلاثة فروع داخل بغداد.',
        lut: 'none',
      }),
      makeClip({
        id: `ft-b2-${Date.now()}`,
        title: 'فروع سيد سلطان علي',
        startSec: 4,
        durationSec: 4,
        sourceUrl: STUDIO_ASSETS.centrifugal,
        cameraMove: 'pan-right',
        transition: 'slide-left',
        subtitle: 'الفرع 1 و2: بغداد - سيد سلطان علي',
        narration: 'قرب مدرسة المنصور للبنات، وفرعنا الثاني على الشارع الرئيسي بسيد سلطان علي.',
      }),
      makeClip({
        id: `ft-b3-${Date.now()}`,
        title: 'فرع الكرغولية',
        startSec: 8,
        durationSec: 4,
        sourceUrl: STUDIO_ASSETS.fireSystem,
        cameraMove: 'pan-left',
        transition: 'wipe',
        subtitle: 'الفرع 3: الكرغولية - السايد الواحد قرب محطة الجادات',
        narration: 'وفرعنا الثالث بالكرغولية السايد الواحد قرب محطة وقود الجادات.',
        lut: 'warm-gold',
      }),
      makeClip({
        id: `ft-b4-${Date.now()}`,
        title: 'التوصيل المجاني',
        startSec: 12,
        durationSec: 4,
        sourceUrl: STUDIO_ASSETS.submersible,
        cameraMove: 'zoom-out',
        transition: 'fade',
        subtitle: `توصيل مجاني داخل بغداد · ${phone}`,
        narration: `وإذا بعيد عليك الطريق... توصيل مجاني لباب محلك أو مشروعك! ${phone}.`,
        lut: 'emerald-brand',
      }),
    ],
  },
  {
    id: 'hero-pump',
    title: 'عرض مضخة بطلة (Hero Spotlight)',
    subtitle: 'فيديو سينمائي 16:9 يركّز على منتج واحد بـ 3 زوايا وحركات كاميرا مختلفه.',
    aspect: '16:9',
    durationLabel: '13 ثانية',
    badge: 'warranty',
    colorClass: 'from-indigo-600 to-blue-500',
    icon: Layers,
    buildClips: (prodUrl, prodTitle, phone) => [
      makeClip({
        id: `ft-h1-${Date.now()}`,
        title: 'لقطة الافتتاح Hero',
        startSec: 0,
        durationSec: 4.5,
        sourceUrl: prodUrl,
        cameraMove: 'zoom-in',
        scaleStart: 1.0,
        scaleEnd: 1.15,
        subtitle: `${prodTitle}`,
        narration: `تعرف على الأداء الحقيقي مع ${prodTitle} من شركة جنة الحارث.`,
        mask: 'cinematic-bars',
        lut: 'industrial-blue',
      }),
      makeClip({
        id: `ft-h2-${Date.now()}`,
        title: 'استعراض التفاصيل',
        startSec: 4.5,
        durationSec: 4.5,
        sourceUrl: prodUrl,
        cameraMove: 'tilt-up',
        scaleStart: 1.08,
        scaleEnd: 1.02,
        transition: 'zoom-cross',
        subtitle: 'فحص وتشغيل مضمون قبل التسليم',
        narration: 'كل قطعة تمر بفحص شامل بورشة الربط حتى تشتغل بكفاءة وهدوء تام.',
        mask: 'vignette',
        lut: 'cinematic-teal',
      }),
      makeClip({
        id: `ft-h3-${Date.now()}`,
        title: 'الختام والطلب',
        startSec: 9,
        durationSec: 4,
        sourceUrl: STUDIO_ASSETS.banner,
        cameraMove: 'zoom-out',
        transition: 'fade',
        subtitle: `للطلب: ${phone} · توصيل مجاني`,
        narration: `اطلبها الآن من شركة جنة الحارث على ${phone}.`,
        lut: 'none',
      }),
    ],
  },
  {
    id: 'fire-systems-pro',
    title: 'إعلان منظومات الحريق للعمارات (9:16)',
    subtitle: 'فيديو مخصص للمقاولين وأصحاب المشاريع يبرز أمان واعتمادية منظومات الإطفاء.',
    aspect: '9:16',
    durationLabel: '12 ثانية',
    badge: 'warranty',
    colorClass: 'from-red-700 to-rose-500',
    icon: Flame,
    buildClips: (_prodUrl, _prodTitle, phone) => [
      makeClip({
        id: `ft-f1-${Date.now()}`,
        title: 'أمان مشروعك خط أحمر',
        startSec: 0,
        durationSec: 4,
        sourceUrl: STUDIO_ASSETS.fireSystem,
        cameraMove: 'zoom-in',
        subtitle: 'منظومات حريق معتمدة ومفحوصة',
        narration: 'أمان عمارتك أو معملك ما ينترك للصدفة... منظومات حريق متكاملة من شركة جنة الحارث.',
        lut: 'high-contrast',
      }),
      makeClip({
        id: `ft-f2-${Date.now()}`,
        title: 'تجهيز كامل وفحص',
        startSec: 4,
        durationSec: 4,
        sourceUrl: STUDIO_ASSETS.banner,
        cameraMove: 'pan-right',
        transition: 'slide-left',
        subtitle: 'مضخة رئيسية + جوكي + لوحة تحكم',
        narration: 'تجهيز كامل واختبار ضغط وتشغيل داخل ورشتنا قبل التسليم للموقع.',
        lut: 'industrial-blue',
      }),
      makeClip({
        id: `ft-f3-${Date.now()}`,
        title: 'احجز عرض سعر',
        startSec: 8,
        durationSec: 4,
        sourceUrl: STUDIO_ASSETS.fireSystem,
        cameraMove: 'zoom-out',
        transition: 'fade',
        subtitle: `عرض سعر رسمي: ${phone}`,
        narration: `راسلنا على ${phone} ونجهزلك عرض سعر رسمي PDF خلال دقائق!`,
        lut: 'emerald-brand',
      }),
    ],
  },
  {
    id: 'workshop-trust',
    title: 'ثقة الفحص والتشغيل بالورشة',
    subtitle: 'رسالة ثقة قوية للزبائن توضّح إن كل مضخة تُفحص فعلياً قبل التسليم.',
    aspect: '1:1',
    durationLabel: '11 ثانية',
    badge: 'original-100',
    colorClass: 'from-emerald-700 to-cyan-600',
    icon: Sparkles,
    buildClips: (prodUrl, prodTitle, phone) => [
      makeClip({
        id: `ft-w1-${Date.now()}`,
        title: 'أحنا ما نبيع كارتون مسدود',
        startSec: 0,
        durationSec: 3.5,
        sourceUrl: prodUrl,
        cameraMove: 'zoom-in',
        subtitle: 'كل جهاز يُفحص فعلياً بالورشة',
        narration: 'بشركة جنة الحارث ما نسلمك كارتون مسدود — نفحص ونشغل كل جهاز كدامك!',
        lut: 'cinematic-teal',
      }),
      makeClip({
        id: `ft-w2-${Date.now()}`,
        title: 'جودة أصلية 100%',
        startSec: 3.5,
        durationSec: 3.5,
        sourceUrl: STUDIO_ASSETS.electricMotor,
        cameraMove: 'pan-left',
        transition: 'wipe',
        subtitle: `${prodTitle} · ضمان الفحص`,
        narration: 'ثبات بالعزم وصوت هادئ وأداء يتحمل الشغل الثقيل.',
        lut: 'industrial-blue',
      }),
      makeClip({
        id: `ft-w3-${Date.now()}`,
        title: 'اطلب بثقة',
        startSec: 7,
        durationSec: 4,
        sourceUrl: STUDIO_ASSETS.logoOfficial,
        cameraMove: 'zoom-out',
        transition: 'fade',
        subtitle: `توصيل مجاني داخل بغداد · ${phone}`,
        narration: `اطلبها الآن على ${phone} وتوصلك لباب مكانك مجاناً داخل بغداد.`,
        lut: 'none',
      }),
    ],
  },
  {
    id: 'free-delivery-baghdad',
    title: 'إعلان التوصيل المجاني داخل بغداد',
    subtitle: 'فيديو سريع يذكّر الزبائن بميزة التوصيل المجاني داخل بغداد.',
    aspect: '9:16',
    durationLabel: '9 ثواني',
    badge: 'free-delivery',
    colorClass: 'from-teal-600 to-emerald-500',
    icon: Zap,
    buildClips: (prodUrl, _prodTitle, phone) => [
      makeClip({
        id: `ft-fd1-${Date.now()}`,
        title: 'توصيل مجاني داخل بغداد',
        startSec: 0,
        durationSec: 3,
        sourceUrl: STUDIO_ASSETS.banner,
        cameraMove: 'zoom-in',
        subtitle: 'توصيل مجاني داخل بغداد!',
        narration: 'لا تكلف نفسك طريق ولا كروة... توصيل مجاني داخل بغداد من شركة جنة الحارث!',
        lut: 'emerald-brand',
      }),
      makeClip({
        id: `ft-fd2-${Date.now()}`,
        title: 'مضخات أصلية',
        startSec: 3,
        durationSec: 3,
        sourceUrl: prodUrl,
        cameraMove: 'pan-right',
        transition: 'slide-left',
        subtitle: 'وكالات عالمية · فحص قبل التسليم',
        narration: 'كل الأنواع والقياسات جاهزة للتجهيز الفوري.',
        lut: 'industrial-blue',
      }),
      makeClip({
        id: `ft-fd3-${Date.now()}`,
        title: 'تواصل واتساب',
        startSec: 6,
        durationSec: 3,
        sourceUrl: STUDIO_ASSETS.logoOfficial,
        cameraMove: 'zoom-out',
        transition: 'fade',
        subtitle: `واتساب واتصال: ${phone}`,
        narration: `دزلنا رسالة هسه على ${phone}.`,
        lut: 'none',
      }),
    ],
  },
  {
    id: 'six-brands-showcase',
    title: 'استعراض الوكالات العالمية الـ 6',
    subtitle: 'عرض سريع لكل شعارات الوكالات المعتمدة لتعزيز اسم الشركة بالسوق.',
    aspect: '16:9',
    durationLabel: '14 ثانية',
    badge: 'original-100',
    colorClass: 'from-blue-800 to-indigo-600',
    icon: Layers,
    buildClips: (_prodUrl, _prodTitle, phone) => [
      makeClip({
        id: `ft-br1-${Date.now()}`,
        title: 'وكالات جنة الحارث',
        startSec: 0,
        durationSec: 3.5,
        sourceUrl: STUDIO_ASSETS.banner,
        cameraMove: 'zoom-in',
        subtitle: '6 وكالات عالمية أصلية تحت سقف واحد',
        narration: 'شركة جنة الحارث تجمعلك أقوى الوكالات العالمية للمضخات ومنظومات الحريق.',
        lut: 'none',
      }),
      makeClip({
        id: `ft-br2-${Date.now()}`,
        title: 'TURKSAN & HLEM',
        startSec: 3.5,
        durationSec: 3.5,
        sourceUrl: STUDIO_ASSETS.brandTurksan,
        cameraMove: 'zoom-in',
        transition: 'slide-left',
        subtitle: 'TURKSAN POMPA · HLEM',
        narration: 'مضخات تركية ومنظومات حريق معتمدة للمشاريع الكبرى.',
        lut: 'none',
      }),
      makeClip({
        id: `ft-br3-${Date.now()}`,
        title: 'IRANIAN PUMP & GENERAL TECH',
        startSec: 7,
        durationSec: 3.5,
        sourceUrl: STUDIO_ASSETS.brandIranian,
        cameraMove: 'zoom-out',
        transition: 'wipe',
        subtitle: 'IRANIAN PUMP · GENERAL TECH · D&FU ALHARETH',
        narration: 'غاطسات ومضخات إيرانية وماطورات كهربائية أصلية.',
        lut: 'none',
      }),
      makeClip({
        id: `ft-br4-${Date.now()}`,
        title: 'ختام جنة الحارث',
        startSec: 10.5,
        durationSec: 3.5,
        sourceUrl: STUDIO_ASSETS.logoOfficial,
        cameraMove: 'zoom-out',
        transition: 'fade',
        subtitle: `${phone} · 3 فروع ببغداد`,
        narration: `للطلب والتجهيز اتصل على ${phone}.`,
        lut: 'none',
      }),
    ],
  },
];

export function FastTemplatesView({ db, onSaveProject, onNavigate, onNotify }: Props) {
  const [selectedProductId, setSelectedProductId] = useState(db.productLibrary[0]?.id || '');
  const selectedProduct = db.productLibrary.find((p) => p.id === selectedProductId);

  const handleLaunchTemplate = (tpl: FastTemplate) => {
    const productUrl = selectedProduct?.imageUrl || STUDIO_ASSETS.centrifugal;
    const productTitle = selectedProduct?.nameAr || 'مضخات جنة الحارث';
    const now = new Date().toISOString();
    const project: StudioProject = {
      id: `proj-tpl-${tpl.id}-${Date.now()}`,
      title: `${tpl.title} — ${productTitle}`,
      brief: tpl.subtitle,
      adType: 'social',
      dialect: 'iraqi',
      aspectRatio: tpl.aspect,
      fps: 30,
      showLogo: true,
      showPhoneBar: true,
      showBranchesEndCard: true,
      showBrandsStrip: true,
      subtitleStyle: tpl.aspect === '9:16' ? 'reels-glow' : 'emerald-box',
      promoBadge: tpl.badge,
      brandLogoUrl: selectedProduct?.brandLogoUrl,
      characterConsistencyNotes: '',
      productConsistencyNotes: productTitle,
      musicVolume: 0.25,
      voiceVolume: 1,
      bpm: 118,
      clips: tpl.buildClips(productUrl, productTitle, db.settings.phone),
      createdAt: now,
      updatedAt: now,
    };
    onSaveProject(project);
    onNotify(`تم تجهيز قالب "${tpl.title}" خلال ثانية — جاهز للمونتاج والتصدير!`, 'success');
    onNavigate('editor');
  };

  return (
    <div className="space-y-6">
      <div className="studio-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-emerald-600 text-white shadow-lg">
            <Zap className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-black text-[var(--studio-text)]">قوالب الإعلانات السريعة (بدون انتظار AI)</h2>
            <p className="text-xs text-[var(--studio-muted)]">
              اختر المنتج واضغط على أي قالب لتوليد تايملاين جاهز في أقل من ثانية وفتحه مباشرة في محرر هوليوود.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 min-w-[260px]">
          <span className="text-xs font-bold text-[var(--studio-muted)] shrink-0">المنتج:</span>
          <select
            value={selectedProductId}
            onChange={(e) => setSelectedProductId(e.target.value)}
            className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs text-[var(--studio-text)]"
          >
            {db.productLibrary.map((p) => (
              <option key={p.id} value={p.id}>{p.nameAr} — {p.brand}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {FAST_TEMPLATES.map((tpl) => {
          const Icon = tpl.icon;
          return (
            <div
              key={tpl.id}
              className="studio-panel rounded-2xl overflow-hidden flex flex-col border border-[var(--studio-border)] hover:border-blue-500/40 transition"
            >
              <div className={`bg-gradient-to-l ${tpl.colorClass} p-5 text-white flex items-start justify-between gap-3`}>
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-2 text-[11px] font-bold bg-black/20 px-2.5 py-0.5 rounded-full">
                    <Clock className="h-3 w-3" /> {tpl.durationLabel} · {tpl.aspect}
                  </div>
                  <h3 className="text-lg font-black">{tpl.title}</h3>
                </div>
                <div className="rounded-xl bg-white/20 p-2.5">
                  <Icon className="h-6 w-6" />
                </div>
              </div>
              <div className="p-5 flex-1 flex flex-col gap-4">
                <p className="text-xs leading-relaxed text-[var(--studio-muted)]">{tpl.subtitle}</p>
                <div className="flex items-center gap-3 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)]/60 p-3">
                  <img
                    src={selectedProduct?.imageUrl || STUDIO_ASSETS.centrifugal}
                    alt={selectedProduct?.nameAr || 'منتج'}
                    className="h-12 w-12 rounded-lg bg-white object-contain p-1 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-[var(--studio-text)]">
                      {selectedProduct?.nameAr || 'مضخات جنة الحارث'}
                    </div>
                    <div className="text-[11px] text-emerald-400">
                      {selectedProduct?.brand || 'JANAT AL-HARITH'} · 3–4 مشاهد جاهزة
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleLaunchTemplate(tpl)}
                  className="mt-auto inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-blue-600 to-emerald-600 px-4 py-2.5 text-sm font-black text-white shadow-lg transition hover:brightness-110"
                >
                  <Film className="h-4 w-4" />
                  إنشاء وفتح في المحرر الآن
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
