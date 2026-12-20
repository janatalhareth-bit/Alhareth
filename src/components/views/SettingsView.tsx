import React from 'react';
import {
  Database,
  Download,
  MonitorDown,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { exportBackupJson, importBackupJson } from '../../lib/db';
import type { BusinessDatabase, Currency, Language, ThemeMode } from '../../types/business';

interface SettingsViewProps {
  db: BusinessDatabase;
  lang: Language;
  currency: Currency;
  theme: ThemeMode;
  onSetLang: (l: Language) => void;
  onSetCurrency: (c: Currency) => void;
  onSetTheme: (t: ThemeMode) => void;
  onUpdateDb: (updater: (prev: BusinessDatabase) => BusinessDatabase, log?: { action: string; entityType: string; details: string }) => void;
  onReplaceDb: (next: BusinessDatabase, notice: string) => void;
  onLoadSampleData: () => void;
  onResetEmpty: () => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  db,
  lang,
  currency,
  theme,
  onSetLang,
  onSetCurrency,
  onSetTheme,
  onUpdateDb,
  onReplaceDb,
  onLoadSampleData,
  onResetEmpty,
  onToast,
}) => {
  const isAr = lang === 'ar';

  const handleRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const restored = await importBackupJson(file);
      onReplaceDb(restored, isAr ? 'تمت استعادة النسخة الاحتياطية بنجاح.' : 'Backup restored successfully.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Restore failed.');
    }
    e.target.value = '';
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateDb((prev) => ({ ...prev, settings: { ...prev.settings, logoUrl: reader.result as string } }));
        onToast('success', isAr ? 'تم تحديث شعار الشركة.' : 'Company logo updated.');
      }
    };
    reader.readAsDataURL(file);
  };

  const errorLogs = db.activityLogs.filter((l) => l.level === 'error' || l.level === 'warning');

  return (
    <div className="space-y-6 animate-view max-w-4xl">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
          {isAr ? 'الإعدادات والنسخ الاحتياطي' : 'Settings & Local Backup'}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {isAr ? 'بيانات شركة جنة الحارث · سعر الصرف · المظهر واللغة · النسخ الاحتياطي والاستعادة · Windows' : 'Company identity · Exchange rate · Theme & Language · Backup & Restore'}
        </p>
      </div>

      {/* Company Identity */}
      <div className="rounded-xl border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] p-6 space-y-4">
        <h2 className="font-display text-base font-bold">{isAr ? 'بيانات الشركة والهوية' : 'Company Identity'}</h2>
        <div className="flex items-center gap-4">
          <img src={db.settings.logoUrl} alt="Logo" className="w-16 h-16 rounded-lg border border-[#DCE4EE] dark:border-[#23324D] object-contain bg-white p-1" />
          <label className="inline-flex items-center gap-2 rounded-lg border border-[#DCE4EE] dark:border-[#23324D] px-3 py-2 text-xs font-semibold cursor-pointer hover:bg-[#EDF2F8] dark:hover:bg-[#18253D]">
            <Upload className="w-4 h-4" />
            <span>{isAr ? 'تغيير الشعار' : 'Change Logo'}</span>
            <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">{isAr ? 'اسم الشركة (عربي)' : 'Name (AR)'}</label>
            <input value={db.settings.nameAr} onChange={(e) => onUpdateDb((p) => ({ ...p, settings: { ...p.settings, nameAr: e.target.value } }))} className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">{isAr ? 'اسم الشركة (إنجليزي)' : 'Name (EN)'}</label>
            <input value={db.settings.nameEn} onChange={(e) => onUpdateDb((p) => ({ ...p, settings: { ...p.settings, nameEn: e.target.value } }))} className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">{isAr ? 'رقم الهاتف الرئيسي' : 'Main Phone'}</label>
            <input value={db.settings.phone} onChange={(e) => onUpdateDb((p) => ({ ...p, settings: { ...p.settings, phone: e.target.value } }))} className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm font-num" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">{isAr ? 'سعر الصرف (1 USD = ؟ IQD)' : 'Exchange Rate (1 USD to IQD)'}</label>
            <input type="number" min={100} value={db.settings.exchangeRate} onChange={(e) => onUpdateDb((p) => ({ ...p, settings: { ...p.settings, exchangeRate: Math.max(100, Number(e.target.value) || 1500) } }))} className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm font-num" />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold mb-1">{isAr ? 'النشاط التجاري' : 'Business Activity'}</label>
            <textarea rows={2} value={db.settings.activityAr} onChange={(e) => onUpdateDb((p) => ({ ...p, settings: { ...p.settings, activityAr: e.target.value } }))} className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm" />
          </div>
        </div>
      </div>

      {/* Appearance & Preferences */}
      <div className="rounded-xl border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] p-6 space-y-4">
        <h2 className="font-display text-base font-bold">{isAr ? 'المظهر واللغة والعملة الافتراضية' : 'Appearance, Language & Currency'}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1.5">{isAr ? 'اللغة' : 'Language'}</label>
            <div className="flex gap-1.5">
              <button type="button" onClick={() => onSetLang('ar')} className={`flex-1 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${lang === 'ar' ? 'bg-[#0B4F9E] text-white border-[#0B4F9E]' : 'border-[#DCE4EE] dark:border-[#23324D]'}`}>العربية RTL</button>
              <button type="button" onClick={() => onSetLang('en')} className={`flex-1 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${lang === 'en' ? 'bg-[#0B4F9E] text-white border-[#0B4F9E]' : 'border-[#DCE4EE] dark:border-[#23324D]'}`}>English</button>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">{isAr ? 'الوضع البصري' : 'Theme'}</label>
            <div className="flex gap-1.5">
              <button type="button" onClick={() => onSetTheme('light')} className={`flex-1 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${theme === 'light' ? 'bg-[#0B4F9E] text-white border-[#0B4F9E]' : 'border-[#DCE4EE] dark:border-[#23324D]'}`}>{isAr ? 'نهاري' : 'Light'}</button>
              <button type="button" onClick={() => onSetTheme('dark')} className={`flex-1 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${theme === 'dark' ? 'bg-[#0B4F9E] text-white border-[#0B4F9E]' : 'border-[#DCE4EE] dark:border-[#23324D]'}`}>{isAr ? 'ليلي' : 'Dark'}</button>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">{isAr ? 'العملة الأساسية' : 'Primary Currency'}</label>
            <div className="flex gap-1.5">
              <button type="button" onClick={() => onSetCurrency('USD')} className={`flex-1 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${currency === 'USD' ? 'bg-[#0F8A5F] text-white border-[#0F8A5F]' : 'border-[#DCE4EE] dark:border-[#23324D]'}`}>USD ($)</button>
              <button type="button" onClick={() => onSetCurrency('IQD')} className={`flex-1 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${currency === 'IQD' ? 'bg-[#0F8A5F] text-white border-[#0F8A5F]' : 'border-[#DCE4EE] dark:border-[#23324D]'}`}>IQD (د.ع)</button>
            </div>
          </div>
        </div>
      </div>

      {/* Local Backup & Restore */}
      <div className="rounded-xl border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Database className="w-5 h-5 text-[#0B4F9E]" />
          <h2 className="font-display text-base font-bold">{isAr ? 'النسخ الاحتياطي والاستعادة (حفظ محلي)' : 'Local Backup & Restore'}</h2>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          {isAr
            ? 'جميع بياناتك محفوظة محلياً داخل قاعدة IndexedDB على هذا الجهاز. قم بتصدير نسخة احتياطية JSON دورياً لحفظها على قرص خارجي أو فلاش.'
            : 'All records live locally inside IndexedDB on this device. Export regular JSON backups for safekeeping.'}
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              exportBackupJson(db);
              onToast('success', isAr ? 'تم تنزيل ملف النسخة الاحتياطية JSON.' : 'Backup JSON downloaded.');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B4F9E] hover:bg-[#093E7D] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{isAr ? 'تصدير نسخة احتياطية JSON' : 'Export JSON Backup'}</span>
          </button>
          <label className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE4EE] dark:border-[#23324D] px-4 py-2 text-xs font-semibold cursor-pointer hover:bg-[#EDF2F8] dark:hover:bg-[#18253D]">
            <Upload className="w-4 h-4 text-[#0F8A5F]" />
            <span>{isAr ? 'استعادة نسخة احتياطية' : 'Restore JSON Backup'}</span>
            <input type="file" accept=".json,application/json" onChange={handleRestore} className="hidden" />
          </label>
          <button
            type="button"
            onClick={onLoadSampleData}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 text-[#0F8A5F] px-4 py-2 text-xs font-semibold cursor-pointer hover:bg-[#E8F6F0]"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{isAr ? 'تحميل بيانات اختبار' : 'Load Test Data'}</span>
          </button>
          <button
            type="button"
            onClick={onResetEmpty}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 text-red-600 px-4 py-2 text-xs font-semibold cursor-pointer hover:bg-red-50"
          >
            <Trash2 className="w-4 h-4" />
            <span>{isAr ? 'تفريغ البيانات والبدء نظيفاً' : 'Reset to Clean State'}</span>
          </button>
        </div>
      </div>

      {/* Windows Packaging Note */}
      <div className="rounded-xl border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] p-6 space-y-2">
        <div className="flex items-center gap-2 text-[#0B4F9E] dark:text-[#60A5FA] font-display font-bold text-base">
          <MonitorDown className="w-5 h-5" />
          <span>{isAr ? 'بناء ملف تثبيت Windows (.exe)' : 'Windows .exe Installer'}</span>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          {isAr
            ? 'تم تضمين إعدادات Electron كاملة داخل مجلد electron/ لبناء مثبت Windows NSIS (.exe). يمكنك أيضاً تثبيت البرنامج مباشرةً الآن على Windows 10/11 عبر زر "تثبيت Windows" في الشريط العلوي.'
            : 'Complete Electron NSIS packaging configs live in electron/. You can also install directly as a Windows 10/11 app via the header Install button.'}
        </p>
      </div>

      {/* Warnings & Error Log */}
      {errorLogs.length > 0 && (
        <div className="rounded-xl border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] p-6 space-y-2">
          <h2 className="font-display text-base font-bold">{isAr ? 'سجل التنبيهات والأخطاء' : 'Warnings & Error Log'}</h2>
          <div className="divide-y divide-[#DCE4EE] dark:divide-[#23324D] text-xs">
            {errorLogs.slice(0, 15).map((l) => (
              <div key={l.id} className="py-2 flex justify-between gap-4">
                <span><strong>{l.action}:</strong> {l.details}</span>
                <span className="font-num text-slate-400 shrink-0">{l.timestamp.slice(0, 10)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
