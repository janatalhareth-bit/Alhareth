import { Code2, Download, Laptop, MapPin, Moon, Settings, Sun, Upload } from 'lucide-react';
import { DEVELOPER_CREDIT, OFFICIAL_BRAND_LOGOS, PARTNER_BRANDS } from '../../data/studioDefaults';
import { exportStudioBackup, importStudioBackup } from '../../lib/studioDb';
import { downloadWindowsBatLauncher } from './StudioAnalyticsView';
import type { StudioDatabase } from '../../types/studio';

interface StudioSettingsViewProps {
  db: StudioDatabase;
  onUpdateDb: (updater: (prev: StudioDatabase) => StudioDatabase) => void;
  onReplaceDb: (next: StudioDatabase) => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function StudioSettingsView({
  db,
  onUpdateDb,
  onReplaceDb,
  onNotify,
}: StudioSettingsViewProps) {
  const handleRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const next = await importStudioBackup(file);
      onReplaceDb(next);
      onNotify('تمت استعادة النسخة الاحتياطية بنجاح!', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'ملف النسخة الاحتياطية غير صالح.', 'error');
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-6 animate-view">
      {/* Developer Hero Card */}
      <div className="studio-panel flex flex-wrap items-center justify-between gap-4 rounded-2xl border-blue-500/30 bg-gradient-to-l from-blue-950/40 via-[var(--studio-surface)] to-emerald-950/30 p-6">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-emerald-600 text-white shadow-lg">
            <Code2 className="h-7 w-7" />
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-widest text-emerald-400">Software Architecture & Development</div>
            <h2 className="font-mono-tech text-xl font-extrabold text-[var(--studio-text)]" dir="ltr">
              {DEVELOPER_CREDIT.name}
            </h2>
            <div className="font-mono-tech text-sm font-semibold text-blue-400" dir="ltr">{DEVELOPER_CREDIT.handle}</div>
          </div>
        </div>
        <img
          src={db.settings.bannerUrl}
          alt="بانر جنة الحارث"
          className="h-16 w-auto rounded-xl border border-white/15 bg-white object-contain p-1"
        />
      </div>

      {/* Company Settings */}
      <div className="studio-panel space-y-5 rounded-2xl p-6">
        <div className="flex items-center gap-3 border-b border-[var(--studio-border)] pb-4">
          <Settings className="h-5 w-5 text-blue-400" />
          <div>
            <h2 className="text-base font-bold text-[var(--studio-text)]">إعدادات الاستوديو وهوية شركة جنة الحارث</h2>
            <p className="text-xs text-[var(--studio-muted)]">
              جميع المشاريع والفواتير تُحفظ محلياً تلقائياً عبر IndexedDB مع دعم النسخ الاحتياطي JSON
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1 text-xs text-[var(--studio-muted)]">
            <span>اسم الشركة (عربي)</span>
            <input value={db.settings.companyNameAr} onChange={(e) => onUpdateDb((p) => ({ ...p, settings: { ...p.settings, companyNameAr: e.target.value } }))} className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-[var(--studio-text)]" />
          </label>
          <label className="space-y-1 text-xs text-[var(--studio-muted)]">
            <span>الهاتف الرئيسي / واتساب</span>
            <input value={db.settings.phone} onChange={(e) => onUpdateDb((p) => ({ ...p, settings: { ...p.settings, phone: e.target.value } }))} className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 font-mono-tech text-[var(--studio-text)]" />
          </label>
          <label className="space-y-1 text-xs text-[var(--studio-muted)]">
            <span>ملف الذاكرة للجهاز (RAM Optimization)</span>
            <select value={db.settings.ramProfileGb} onChange={(e) => onUpdateDb((p) => ({ ...p, settings: { ...p.settings, ramProfileGb: Number(e.target.value) as 8 | 16 | 32 } }))} className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-[var(--studio-text)]">
              <option value={8}>8 GB RAM (خفيف ومُحسّن)</option>
              <option value={16}>16 GB RAM (متوازن)</option>
              <option value={32}>32 GB+ RAM (أداء كامل)</option>
            </select>
          </label>
          <label className="space-y-1 text-xs text-[var(--studio-muted)]">
            <span>سعر صرف الدولار (دينار عراقي)</span>
            <input type="number" value={db.settings.exchangeRate} onChange={(e) => onUpdateDb((p) => ({ ...p, settings: { ...p.settings, exchangeRate: Math.max(100, Number(e.target.value) || 1500) } }))} className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 font-mono-tech text-[var(--studio-text)]" />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onUpdateDb((p) => ({ ...p, settings: { ...p.settings, theme: p.settings.theme === 'dark' ? 'light' : 'dark' } }))}
            className="flex items-center gap-2 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-elevated)] px-4 py-2 text-xs font-semibold text-[var(--studio-text)]"
          >
            {db.settings.theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-blue-500" />}
            <span>{db.settings.theme === 'dark' ? 'التبديل للوضع النهاري' : 'التبديل للوضع الليلي'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              exportStudioBackup(db);
              onUpdateDb((p) => ({ ...p, settings: { ...p.settings, lastBackupAt: new Date().toISOString() } }));
              onNotify('تم تصدير النسخة الاحتياطية JSON بنجاح.', 'success');
            }}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
          >
            <Download className="h-4 w-4" />
            <span>تصدير نسخة احتياطية JSON</span>
          </button>
          <label className="flex cursor-pointer items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500">
            <Upload className="h-4 w-4" />
            <span>استعادة نسخة احتياطية</span>
            <input type="file" accept="application/json" className="hidden" onChange={(e) => void handleRestore(e)} />
          </label>
        </div>
      </div>

      {/* Partner Brands & 3 Official Branches */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="studio-panel space-y-3 rounded-2xl p-5">
          <h3 className="text-sm font-bold text-[var(--studio-text)]">الوكالات والشعارات الرسمية المعتمدة</h3>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {OFFICIAL_BRAND_LOGOS.map((lg) => (
              <div
                key={lg.id}
                className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-2.5 shadow-sm"
              >
                <img src={lg.url} alt={lg.name} className="h-12 max-w-full object-contain" />
                <span className="mt-1 font-mono-tech text-[10px] font-bold text-slate-700">{lg.name}</span>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 pt-1 font-mono-tech text-[11px] text-blue-400">
            {PARTNER_BRANDS.map((b) => (
              <span key={b} className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-elevated)] px-2.5 py-1">{b}</span>
            ))}
          </div>
        </div>

        <div className="studio-panel space-y-3 rounded-2xl p-5">
          <h3 className="flex items-center gap-2 text-sm font-bold text-[var(--studio-text)]">
            <MapPin className="h-4 w-4 text-emerald-400" />
            الفروع الرسمية الثلاثة (توصيل مجاني داخل بغداد)
          </h3>
          <div className="space-y-2.5">
            {db.branches.map((b, i) => (
              <div key={b.id} className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-elevated)] p-3.5 text-xs space-y-1">
                <div className="font-bold text-blue-400">فرع #{i + 1}</div>
                <div className="leading-relaxed text-[var(--studio-text)]">{b.addressAr}</div>
                <div className="font-mono-tech text-emerald-400">{b.phone}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Windows 10/11 Desktop Launcher & EXE Guide */}
      <div className="studio-panel rounded-2xl border-emerald-500/30 p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-600/20 text-emerald-400 border border-emerald-500/30">
            <Laptop className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-black text-[var(--studio-text)]">تشغيل كبرنامج سطح مكتب على Windows 10 / 11</h3>
            <p className="text-xs text-[var(--studio-muted)] max-w-2xl leading-relaxed">
              نزّل ملف التشغيل المباشر <strong>START_JANNAH_STUDIO.bat</strong> لفتح الاستوديو بنافذة برنامج مستقلة عبر Edge/Chrome بدون شريط متصفح، أو ثبّته من زر التثبيت (PWA) أعلى الشاشة. لإصدار ملف <strong>.exe</strong> رسمي راجع دليل <code>/windows/README_WINDOWS_EXE.md</code>.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => downloadWindowsBatLauncher(onNotify)}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-l from-blue-600 to-emerald-600 px-4 py-2.5 text-xs font-black text-white shadow-lg"
        >
          <Download className="h-4 w-4" />
          تنزيل START_JANNAH_STUDIO.bat
        </button>
      </div>
    </div>
  );
}
