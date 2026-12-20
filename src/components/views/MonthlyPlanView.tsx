import React, { useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  CalendarDays,
  FileSpreadsheet,
  Send,
  Sparkles,
  CheckCircle2,
  Sun,
  MoonStar,
  CloudRain,
  Layers,
} from 'lucide-react';
import type { SocialScheduledPost, StudioDatabase } from '../../types/studio';

interface Props {
  db: StudioDatabase;
  onAddSocialPost: (post: SocialScheduledPost) => void;
  onNotify: (msg: string) => void;
}

type SeasonId = 'general' | 'summer' | 'ramadan' | 'winter';

interface DayPlanItem {
  day: number;
  platform: 'facebook' | 'instagram' | 'tiktok' | 'youtube' | 'telegram';
  pillar: string;
  title: string;
  caption: string;
  bestTime: string;
}

const SEASON_META: Record<SeasonId, { label: string; icon: React.ElementType; color: string; angle: string }> = {
  general: {
    label: 'عام طوال السنة',
    icon: Layers,
    color: 'blue',
    angle: 'تركيز على المضخات الأصلية، الضمان، والتوصيل المجاني داخل بغداد.',
  },
  summer: {
    label: 'صيف بغداد',
    icon: Sun,
    color: 'amber',
    angle: 'مواجهة انقطاع وضعف الماء وحرارة الصيف بمضخات بوستر وغطاسات قوية.',
  },
  ramadan: {
    label: 'رمضان المبارك',
    icon: MoonStar,
    color: 'emerald',
    angle: 'محتوى دافئ وخفيف بأوقات النشر بعد الإفطار وعروض تجهيز سريعة.',
  },
  winter: {
    label: 'شتاء وأمطار',
    icon: CloudRain,
    color: 'cyan',
    angle: 'تصريف مياه الأمطار، غطاسات السراديب، وصيانة منظومات الحريق والمضخات.',
  },
};

function buildMonthlyPlan(season: SeasonId, db: StudioDatabase): DayPlanItem[] {
  const brands = ['HLEM', 'TURKSAN POMPA', 'IRANIAN PUMP', 'GENERAL TECH', 'D&FU ALHARETH'];
  const products = db.productLibrary;
  const platforms: DayPlanItem['platform'][] = ['facebook', 'instagram', 'tiktok', 'telegram', 'youtube'];
  const pillars = ['تعريف بمنتج', 'نصيحة هندسية', 'سؤال تفاعلي', 'عرض خاص', 'ضمان وجودة', 'تصويت للجمهور'];

  const seasonHooks: Record<SeasonId, string[]> = {
    general: [
      'أداء قوي يعتمد عليه بالمشاريع والمنازل',
      'أصلي 100% ومفحوص قبل التسليم',
      'توصيل مجاني داخل بغداد للطلبيات كافة',
      'شلون تختار القدرة المناسبة لمشروعك؟',
    ],
    summer: [
      'ضغط مياه ضعيف بعز حرارة الصيف؟ الحل عندنا!',
      'تحمّل تشغيل مستمر بدرجات حرارة بغداد العالية',
      'غطاس ومضخة جاهزين للتشغيل الشاق صيفاً',
      'لا تخلي المي ينقطع ببيتك أو معملك هالصيف',
    ],
    ramadan: [
      'رمضان كريم عليكم • عروض خاصة من شركة جنة الحارث',
      'تجهيز سريع وموثوق قبل الزحمة — توصيل مجاني داخل بغداد',
      'فريقنا جاهز لاستشاراتكم بعد الإفطار على الواتساب',
      'خيارات أصلية بأسعار منافسة للمشاريع والمقاولين في الشهر الفضيل',
    ],
    winter: [
      'جاهزين لموسم الأمطار؟ غطاسات تصريف عالية الأداء',
      'حماية السراديب والمواقع من تجمع المياه بالشتاء',
      'صيانة وفحص منظومات الحريق والمضخات قبل المطر',
      'نصائح حماية المضخة من الرطوبة والأملاح بالشتاء',
    ],
  };

  const plan: DayPlanItem[] = [];
  for (let d = 1; d <= 30; d++) {
    const product = products[(d - 1) % Math.max(1, products.length)];
    const brand = brands[(d - 1) % brands.length];
    const platform = platforms[(d - 1) % platforms.length];
    const pillar = pillars[(d - 1) % pillars.length];
    const hook = seasonHooks[season][(d - 1) % seasonHooks[season].length];
    const bestTime =
      season === 'ramadan'
        ? d % 2 === 0
          ? '09:30 مساءً'
          : '11:00 مساءً'
        : platform === 'tiktok'
          ? '08:30 مساءً'
          : '06:30 مساءً';

    const title = `اليوم ${d}: ${pillar} — ${product?.nameAr || brand}`;
    const caption = `${hook}\n\n${product?.nameAr || `مضخات ${brand} الأصلية`} — ${
      product?.specs ? product.specs.slice(0, 120) : 'كفاءة صناعية ممتازة وضمان أصلي'
    }\n\n✅ توصيل مجاني داخل بغداد\n✅ ضمان وفحص قبل التسليم\n📞 للطلب والاستفسار: ${db.settings.phone}\n📍 بغداد - سيد سلطان علي (فرعين) | الكرغولية - السايد الواحد`;

    plan.push({ day: d, platform, pillar, title, caption, bestTime });
  }
  return plan;
}

export const MonthlyPlanView: React.FC<Props> = ({ db, onAddSocialPost, onNotify }) => {
  const [season, setSeason] = useState<SeasonId>('general');
  const [pushedDays, setPushedDays] = useState<number[]>([]);
  const [filterPlatform, setFilterPlatform] = useState<string>('all');

  const items = useMemo(() => buildMonthlyPlan(season, db), [season, db]);
  const visible = useMemo(
    () => (filterPlatform === 'all' ? items : items.filter((i) => i.platform === filterPlatform)),
    [items, filterPlatform]
  );

  const pushToSocial = (item: DayPlanItem) => {
    const dt = new Date();
    dt.setDate(dt.getDate() + item.day);
    const post: SocialScheduledPost = {
      id: `mp-${Date.now()}-${item.day}`,
      platform: item.platform,
      title: item.title,
      caption: item.caption,
      hashtags: '#شركة_جنة_الحارث #بغداد #مضخات #توصيل_مجاني #أصلي',
      scheduledAt: dt.toISOString().slice(0, 16),
      bestTimeReason: `أفضل وقت مقترح: ${item.bestTime} (${SEASON_META[season].label})`,
      status: 'scheduled',
      createdAt: new Date().toISOString(),
    };
    onAddSocialPost(post);
    setPushedDays((prev) => (prev.includes(item.day) ? prev : [...prev, item.day]));
    onNotify(`تم إرسال منشور اليوم ${item.day} إلى جدول النشر!`);
  };

  const pushAllWeek = () => {
    items.slice(0, 7).forEach((item) => pushToSocial(item));
    onNotify('تمت إضافة خطة أول 7 أيام إلى جدول السوشيال ميديا!');
  };

  const exportExcel = () => {
    const rows = items.map((i) => ({
      اليوم: i.day,
      الموسم: SEASON_META[season].label,
      المنصة: i.platform.toUpperCase(),
      المحور: i.pillar,
      العنوان: i.title,
      'أفضل وقت': i.bestTime,
      'نص المنشور': i.caption,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'خطة 30 يوم');
    XLSX.writeFile(wb, `jannah-30-day-plan-${season}.xlsx`);
    onNotify('تم تصدير خطة 30 يوم كملف Excel (.xlsx) حقيقي!');
  };

  return (
    <div className="space-y-6">
      <div className="studio-panel p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-blue-400 text-xs font-bold mb-1">
            <CalendarDays className="w-4 h-4" />
            <span>خطة محتوى شهرية جاهزة لسوق بغداد والعراق</span>
          </div>
          <h2 className="text-xl font-black text-white">تقويم 30 يوم للنشر والتسويق</h2>
          <p className="text-xs text-slate-400 mt-1">{SEASON_META[season].angle}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={pushAllWeek}
            className="px-3.5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            جدولة أول 7 أيام
          </button>
          <button
            onClick={exportExcel}
            className="px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            تصدير Excel (.xlsx)
          </button>
        </div>
      </div>

      {/* Season + Platform Filters */}
      <div className="studio-panel p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(Object.keys(SEASON_META) as SeasonId[]).map((sid) => {
            const meta = SEASON_META[sid];
            const Icon = meta.icon;
            return (
              <button
                key={sid}
                onClick={() => setSeason(sid)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition ${
                  season === sid
                    ? 'bg-blue-600 border-blue-500 text-white'
                    : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {meta.label}
              </button>
            );
          })}
        </div>
        <select
          value={filterPlatform}
          onChange={(e) => setFilterPlatform(e.target.value)}
          className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
        >
          <option value="all">كل المنصات (30 يوم)</option>
          <option value="facebook">Facebook</option>
          <option value="instagram">Instagram</option>
          <option value="tiktok">TikTok</option>
          <option value="telegram">Telegram</option>
          <option value="youtube">YouTube</option>
        </select>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {visible.map((item) => {
          const isPushed = pushedDays.includes(item.day);
          return (
            <div key={item.day} className="studio-panel p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-blue-400">اليوم {item.day}</span>
                <div className="flex items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded-md bg-slate-800 text-[10px] font-bold text-slate-300 uppercase">
                    {item.platform}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-[10px] font-bold text-emerald-400">
                    {item.bestTime}
                  </span>
                </div>
              </div>
              <div className="text-xs font-bold text-white">{item.title}</div>
              <p className="text-[11px] text-slate-300 leading-relaxed whitespace-pre-line line-clamp-4 flex-1">
                {item.caption}
              </p>
              <button
                onClick={() => pushToSocial(item)}
                className={`w-full py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                  isPushed
                    ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/40'
                    : 'bg-slate-800 hover:bg-blue-600 text-white border border-slate-700'
                }`}
              >
                {isPushed ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    تم الإرسال لجدول النشر
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    إرسال لجدول السوشيال
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
