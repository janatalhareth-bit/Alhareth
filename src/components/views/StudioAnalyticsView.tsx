import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BarChart3,
  BookOpen,
  Download,
  FileCheck2,
  Film,
  Laptop,
  MessageCircle,
  PackagePlus,
  Palette,
  Printer,
  Scale,
  Share2,
  Sparkles,
  Zap,
} from 'lucide-react';
import { DEVELOPER_CREDIT, OFFICIAL_BRAND_LOGOS, STUDIO_ASSETS } from '../../data/studioDefaults';
import type { StudioDatabase, StudioSection } from '../../types/studio';

interface Props {
  db: StudioDatabase;
  onNavigate: (section: StudioSection) => void;
  onNotify: (text: string, type?: 'success' | 'error' | 'info') => void;
}

const CHART_COLORS = ['#2563eb', '#10b981', '#06b6d4', '#f59e0b', '#ef4444', '#8b5cf6'];

export function downloadWindowsBatLauncher(onNotify: (text: string, type?: 'success' | 'error' | 'info') => void) {
  const url = window.location.origin;
  const batContent = `@echo off
chcp 65001 >nul
title JANNAH AI CREATIVE STUDIO — ULTRA
echo ====================================================
echo   JANNAH AI CREATIVE STUDIO - ULTRA
echo   JANAT AL-HARITH CO | 07713213240
echo   Developer: MUSTAFA SAAD @6g.r
echo ====================================================
echo.
set "APP_URL=${url}"

where msedge >nul 2>&1
if %errorlevel%==0 (
  start "" msedge --app="%APP_URL%" --window-size=1440,900
  exit /b
)
where chrome >nul 2>&1
if %errorlevel%==0 (
  start "" chrome --app="%APP_URL%" --window-size=1440,900
  exit /b
)
start "" "%APP_URL%"
exit /b
`;
  const blob = new Blob([batContent], { type: 'application/octet-stream' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'START_JANNAH_STUDIO.bat';
  a.click();
  URL.revokeObjectURL(a.href);
  onNotify('تم تنزيل مشغّل سطح المكتب Windows 10/11 (START_JANNAH_STUDIO.bat)!', 'success');
}

export function StudioAnalyticsView({ db, onNavigate, onNotify }: Props) {
  const productsByBrand = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of db.productLibrary) {
      const key = p.brand || 'أخرى';
      map.set(key, (map.get(key) || 0) + 1);
    }
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [db.productLibrary]);

  const socialByPlatform = useMemo(() => {
    const labels: Record<string, string> = {
      facebook: 'فيسبوك',
      instagram: 'إنستغرام',
      tiktok: 'تيك توك',
      youtube: 'يوتيوب',
    };
    const counts: Record<string, number> = { facebook: 0, instagram: 0, tiktok: 0, youtube: 0 };
    for (const post of db.socialPosts) {
      counts[post.platform] = (counts[post.platform] || 0) + 1;
    }
    return Object.entries(counts).map(([k, value]) => ({ name: labels[k] || k, value }));
  }, [db.socialPosts]);

  const quoteStats = useMemo(() => {
    const counts: Record<string, number> = { draft: 0, sent: 0, approved: 0, paid: 0 };
    for (const q of db.quotations) {
      counts[q.status] = (counts[q.status] || 0) + 1;
    }
    return [
      { name: 'مسودة', value: counts.draft },
      { name: 'مرسل', value: counts.sent },
      { name: 'معتمد', value: counts.approved },
      { name: 'مدفوع', value: counts.paid },
    ];
  }, [db.quotations]);

  const totalClips = useMemo(
    () => db.projects.reduce((acc, p) => acc + p.clips.length, 0),
    [db.projects],
  );

  const quickActions: { id: StudioSection; label: string; desc: string; icon: typeof Zap; color: string }[] = [
    { id: 'fast-templates', label: 'قالب فيديو سريع', desc: 'جاهز بأقل من ثانية', icon: Zap, color: 'text-amber-400' },
    { id: 'social-designer', label: 'مصمم بوست/ستوري', desc: '1:1 · 9:16 · غلاف', icon: Palette, color: 'text-pink-400' },
    { id: 'catalog', label: 'كتالوج الشركة PDF', desc: 'ملف A4 للزبائن', icon: BookOpen, color: 'text-blue-400' },
    { id: 'comparison', label: 'مقارنة منتجين VS', desc: 'صورة واتساب جاهزة', icon: Scale, color: 'text-cyan-400' },
    { id: 'sales-replies', label: 'ردود المبيعات العراقية', desc: 'واتساب + ذكاء اصطناعي', icon: MessageCircle, color: 'text-emerald-400' },
    { id: 'quotations', label: 'عرض سعر / فاتورة', desc: 'PDF + Excel + PNG', icon: FileCheck2, color: 'text-indigo-400' },
  ];

  return (
    <div className="space-y-6">
      {/* Studio Overview Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-blue-500/30 bg-gradient-to-l from-blue-950 via-slate-900 to-emerald-950 p-6 text-white shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="rounded-2xl bg-white p-2 shadow-lg shrink-0">
              <img src={STUDIO_ASSETS.logoOfficial} alt="شعار جنة الحارث" className="h-14 w-14 object-contain" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] font-bold text-emerald-300">
                <Sparkles className="h-3.5 w-3.5" /> JANNAH AI CREATIVE STUDIO — ULTRA
              </div>
              <h2 className="mt-0.5 text-xl font-black">{db.settings.companyNameAr} — لوحة الإحصائيات والتحكم</h2>
              <p className="mt-0.5 text-xs text-blue-100/80">
                كل أدوات الإنتاج والتصميم والعروض والردود تعمل محلياً بخفة تامة · المطور {DEVELOPER_CREDIT.name} {DEVELOPER_CREDIT.handle}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 no-print">
            <button
              type="button"
              onClick={() => {
                onNotify('جاري فتح تقرير الأداء وعروض الأسعار للطباعة / PDF!', 'info');
                window.setTimeout(() => window.print(), 120);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 px-4 py-2.5 text-xs font-black text-emerald-200 backdrop-blur-xs hover:bg-emerald-500/35 transition"
            >
              <Printer className="h-4 w-4" />
              طباعة تقرير الأداء PDF
            </button>
            <button
              type="button"
              onClick={() => downloadWindowsBatLauncher(onNotify)}
              className="inline-flex items-center gap-2 rounded-xl bg-white/15 border border-white/25 px-4 py-2.5 text-xs font-black text-white backdrop-blur-xs hover:bg-white/25 transition"
            >
              <Laptop className="h-4 w-4 text-emerald-300" />
              تنزيل مشغّل Windows 10/11
              <Download className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Crisp 6 Brand Logos Strip */}
        <div className="mt-5 grid grid-cols-3 sm:grid-cols-6 gap-2.5">
          {OFFICIAL_BRAND_LOGOS.map((b) => (
            <div key={b.id} className="rounded-xl bg-white px-2 py-1.5 flex items-center justify-center shadow-sm">
              <img src={b.url} alt={b.name} className="h-8 w-full object-contain" />
            </div>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'مشاريع الفيديو المحفوظة', value: db.projects.length, sub: `${totalClips} مشهد على التايملاين`, icon: Film, accent: 'text-blue-400' },
          { label: 'منتجات المكتبة والكتالوج', value: db.productLibrary.length, sub: `${productsByBrand.length} وكالة مسجلة`, icon: PackagePlus, accent: 'text-emerald-400' },
          { label: 'منشورات السوشيال المجدولة', value: db.socialPosts.length, sub: `${db.contentPacks.length} حزمة محتوى`, icon: Share2, accent: 'text-cyan-400' },
          { label: 'عروض الأسعار والفواتير', value: db.quotations.length, sub: `محفوظة محلياً بالكامل`, icon: FileCheck2, accent: 'text-amber-400' },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="studio-panel rounded-2xl p-5 flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-[var(--studio-muted)]">{kpi.label}</div>
                <div className="mt-1.5 font-mono-tech text-3xl font-black text-[var(--studio-text)]">{kpi.value}</div>
                <div className="mt-1 text-[11px] text-emerald-400">{kpi.sub}</div>
              </div>
              <div className={`rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] p-2.5 ${kpi.accent}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Launchpad */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {quickActions.map((act) => {
          const Icon = act.icon;
          return (
            <button
              key={act.id}
              type="button"
              onClick={() => onNavigate(act.id)}
              className="studio-panel rounded-2xl p-4 text-start flex items-center gap-3.5 border border-[var(--studio-border)] hover:border-blue-500/50 hover:bg-[var(--studio-elevated)] transition"
            >
              <div className={`rounded-xl bg-[var(--studio-bg)] border border-[var(--studio-border)] p-3 ${act.color}`}>
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-black text-[var(--studio-text)]">{act.label}</div>
                <div className="text-[11px] text-[var(--studio-muted)]">{act.desc}</div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Charts Grid */}
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="studio-panel rounded-2xl p-5 space-y-3 lg:col-span-2">
          <div className="flex items-center gap-2 text-sm font-black text-[var(--studio-text)]">
            <BarChart3 className="h-4 w-4 text-blue-400" />
            توزيع المنتجات حسب الوكالات
          </div>
          <div className="h-64 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={productsByBrand} margin={{ top: 8, right: 12, left: -12, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid rgba(59,130,246,0.4)',
                    borderRadius: '10px',
                    color: '#fff',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="value" name="عدد المنتجات" radius={[8, 8, 0, 0]}>
                  {productsByBrand.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="studio-panel rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-black text-[var(--studio-text)]">
            <Share2 className="h-4 w-4 text-emerald-400" />
            حالة عروض الأسعار والفواتير
          </div>
          <div className="h-64 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={quoteStats.some((q) => q.value > 0) ? quoteStats : [{ name: 'لا توجد عروض بعد', value: 1 }]}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={3}
                >
                  {(quoteStats.some((q) => q.value > 0) ? quoteStats : [{ name: 'empty', value: 1 }]).map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid rgba(16,185,129,0.4)',
                    borderRadius: '10px',
                    color: '#fff',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            {quoteStats.map((q, i) => (
              <div key={q.name} className="flex items-center justify-between rounded-lg bg-[var(--studio-bg)] px-2.5 py-1.5">
                <span className="flex items-center gap-1.5 text-[var(--studio-muted)]">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: CHART_COLORS[i] }} />
                  {q.name}
                </span>
                <span className="font-mono-tech font-bold text-[var(--studio-text)]">{q.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Social Distribution Bar */}
      <div className="studio-panel rounded-2xl p-5 space-y-3">
        <div className="text-sm font-black text-[var(--studio-text)]">المنشورات المجدولة حسب المنصة</div>
        <div className="h-52 w-full" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={socialByPlatform} margin={{ top: 8, right: 12, left: -12, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
              <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  border: '1px solid rgba(16,185,129,0.4)',
                  borderRadius: '10px',
                  color: '#fff',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="value" name="عدد المنشورات" fill="#10b981" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
