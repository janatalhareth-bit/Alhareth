import {
  CheckCircle2,
  Download,
  HelpCircle,
  Laptop,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { DEVELOPER_CREDIT, STUDIO_ASSETS, STUDIO_UPGRADES_LOG } from '../../data/studioDefaults';
import { exportStudioBackup } from '../../lib/studioDb';
import { downloadWindowsBatLauncher } from './StudioAnalyticsView';
import type { StudioDatabase } from '../../types/studio';

interface Props {
  db: StudioDatabase;
  onUpdateDb: (updater: (prev: StudioDatabase) => StudioDatabase) => void;
  onNotify: (text: string, type?: 'success' | 'error' | 'info') => void;
}

export function StudioGuideView({ db, onUpdateDb, onNotify }: Props) {
  const handleBackup = () => {
    exportStudioBackup(db);
    onUpdateDb((prev) => ({
      ...prev,
      settings: { ...prev.settings, lastBackupAt: new Date().toISOString() },
    }));
    onNotify('تم تنزيل نسخة احتياطية كاملة لكل بيانات الاستوديو JSON!', 'success');
  };

  return (
    <div className="space-y-6">
      {/* Header Hero */}
      <div className="studio-panel rounded-2xl p-6 bg-gradient-to-l from-blue-950/60 via-[var(--studio-surface)] to-emerald-950/40 border-blue-500/30 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="rounded-2xl bg-white p-2 shadow-md shrink-0">
            <img src={STUDIO_ASSETS.logoOfficial} alt="JHC" className="h-12 w-12 object-contain" />
          </div>
          <div>
            <h2 className="text-lg font-black text-[var(--studio-text)] flex items-center gap-2">
              <HelpCircle className="h-5 w-5 text-emerald-400" />
              دليل التشغيل وتنزيل المشروع كامل + قائمة الـ {STUDIO_UPGRADES_LOG.length} تطويراً
            </h2>
            <p className="text-xs text-[var(--studio-muted)] mt-0.5">
              كل ما تحتاجه لتشغيل <strong>JANNAH AI CREATIVE STUDIO — ULTRA</strong> يومياً على Windows 10/11 وحفظ بياناتك بالكامل · المطور {DEVELOPER_CREDIT.name} {DEVELOPER_CREDIT.handle}.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => downloadWindowsBatLauncher(onNotify)}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-black text-white shadow-lg"
          >
            <Laptop className="h-4 w-4" /> تنزيل مشغّل Windows (.bat)
          </button>
          <button
            type="button"
            onClick={handleBackup}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-black text-white shadow-lg"
          >
            <Download className="h-4 w-4" /> تنزيل نسخة احتياطية كاملة JSON
          </button>
        </div>
      </div>

      {/* Step-by-Step Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="studio-panel rounded-2xl p-5 space-y-2.5">
          <div className="inline-flex items-center gap-2 text-sm font-black text-blue-400">
            <Laptop className="h-4 w-4" /> 1) التشغيل والتنزيل على Windows
          </div>
          <ol className="list-decimal list-inside space-y-1.5 text-xs leading-relaxed text-[var(--studio-text)]">
            <li>اضغط زر <strong>تثبيت التطبيق (PWA)</strong> أعلى الشاشة لتنزيل الاستوديو كبرنامج مستقل على سطح المكتب.</li>
            <li>أو نزّل ملف <strong>START_JANNAH_STUDIO.bat</strong> من الأعلى واضغط عليه مرتين — يفتح بنافذة تطبيق نظيفة.</li>
            <li>لتحويل المشروع الكامل إلى ملف <strong>.exe</strong>: شغّل <code>npm install</code> ثم <code>npm run build</code> واتبع <code>/windows/README_WINDOWS_EXE.md</code>.</li>
          </ol>
        </div>

        <div className="studio-panel rounded-2xl p-5 space-y-2.5">
          <div className="inline-flex items-center gap-2 text-sm font-black text-emerald-400">
            <Send className="h-4 w-4" /> 2) النشر على فيسبوك / انستا / تيك توك / تليجرام
          </div>
          <ul className="space-y-1.5 text-xs leading-relaxed text-[var(--studio-text)]">
            <li>• <strong>Telegram (نشر حقيقي مباشر):</strong> أضف <code>TELEGRAM_BOT_TOKEN</code> و<code>TELEGRAM_CHAT_ID</code> في ملف <code>.env</code> على الخادم حتى يرسل المنشورات فوراً لقناتك!</li>
            <li>• <strong>Facebook / Instagram / TikTok / YouTube:</strong> لا نستخدم أي نشر وهمي بدون ربط OAuth؛ زر واحد ينسخ النص والهاشتاكات ورقم الهاتف ويفتح صفحة المنصة مباشرة.</li>
          </ul>
        </div>

        <div className="studio-panel rounded-2xl p-5 space-y-2.5">
          <div className="inline-flex items-center gap-2 text-sm font-black text-amber-400">
            <ShieldCheck className="h-4 w-4" /> 3) الحفظ المحلي والمزودات المجانية
          </div>
          <ul className="space-y-1.5 text-xs leading-relaxed text-[var(--studio-text)]">
            <li>• جميع المشاريع والمنتجات والفواتير والملاحظات تُحفظ داخل جهازك (IndexedDB) تلقائياً.</li>
            <li>• استخدم اختصار <strong>Ctrl + K</strong> للبحث السريع بأي أداة أو منتج أو عرض سعر.</li>
            <li>• نعمل بمسار <strong>Auto-Free</strong> (8 نماذج Pollinations نصوص + 4 محركات صور + ويكيبيديا + DuckDuckGo + MyMemory) بدون أي مفتاح API.</li>
          </ul>
        </div>
      </div>

      {/* 50+ Upgrades Checklist */}
      <div className="studio-panel rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-black text-[var(--studio-text)]">
            <Sparkles className="h-4 w-4 text-emerald-400" />
            سجل التطويرات والميزات المفعّلة داخل النظام ({STUDIO_UPGRADES_LOG.length} ميزة وتطوير)
          </h3>
          <span className="rounded-full bg-emerald-500/15 px-3 py-1 font-mono-tech text-[11px] font-bold text-emerald-400">
            50+ READY ✓
          </span>
        </div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {STUDIO_UPGRADES_LOG.map((feat, idx) => (
            <div key={idx} className="flex items-start gap-2 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)]/60 p-2.5 text-[11.5px] leading-snug">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
              <span className="text-[var(--studio-text)]">
                <strong className="font-mono-tech text-blue-400 me-1">{idx + 1}.</strong>
                {feat}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
