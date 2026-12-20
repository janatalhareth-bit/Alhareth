import React, { useState } from 'react';
import {
  ArchiveRestore,
  Download,
  FolderArchive,
  Globe,
  Laptop,
  RotateCcw,
  Trash2,
  Upload,
  Database,
  FileCode2,
  Film,
  AlertTriangle,
} from 'lucide-react';
import type { StudioDatabase, TrashItem } from '../../types/studio';
import { exportSelectiveBackup, exportStudioBackup, mergeStudioBackup } from '../../lib/studioDb';
import { exportOfflineHtmlCatalog } from '../../lib/offlineCatalog';
import { downloadWindowsBatLauncher } from './StudioAnalyticsView';

interface Props {
  db: StudioDatabase;
  onRestoreTrash: (item: TrashItem) => void;
  onPurgeTrash: (id: string) => void;
  onClearTrash: () => void;
  onReplaceDb: (next: StudioDatabase) => void;
  onUpdateSettings: (patch: Partial<StudioDatabase['settings']>) => void;
  onNotify: (msg: string) => void;
}

const KIND_LABELS: Record<TrashItem['kind'], string> = {
  product: 'منتج',
  note: 'ملاحظة',
  quotation: 'عرض سعر',
  project: 'مشروع',
  customer: 'زبون',
};

function downloadInlineScript(filename: string, content: string) {
  const blob = new Blob([content], { type: 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const TrashAndVaultView: React.FC<Props> = ({
  db,
  onRestoreTrash,
  onPurgeTrash,
  onClearTrash,
  onReplaceDb,
  onUpdateSettings,
  onNotify,
}) => {
  const [zipLoading, setZipLoading] = useState(false);

  const handleFullBackup = () => {
    exportStudioBackup(db);
    onUpdateSettings({ lastBackupAt: new Date().toISOString() });
    onNotify('تم تنزيل نسخة احتياطية كاملة (JSON) مع تحديث تاريخ آخر نسخ!');
  };

  const handleMonthlyArchive = () => {
    const ym = new Date().toISOString().slice(0, 7);
    const payload = {
      app: 'JANNAH AI CREATIVE STUDIO — ULTRA',
      month: ym,
      exportedAt: new Date().toISOString(),
      quotations: db.quotations,
      notes: db.notes,
      customers: db.customers,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jannah-monthly-archive-${ym}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(`تم تنزيل أرشيف شهر ${ym} (عروض + ملاحظات + زبائن)!`);
  };

  const handleMergeImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const merged = await mergeStudioBackup(db, file);
      onReplaceDb(merged);
      onNotify('تم الدمج الذكي بنجاح بدون حذف بياناتك الحالية!');
    } catch {
      onNotify('ملف النسخة الاحتياطية غير صالح.');
    }
    e.target.value = '';
  };

  const handleDownloadProjectZip = async () => {
    setZipLoading(true);
    try {
      const res = await fetch('/api/project/download-zip');
      if (!res.ok) {
        onNotify('تعذر إنشاء ملف ZIP للمشروع حالياً.');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `JANNAH-AI-CREATIVE-STUDIO-ULTRA-${new Date().toISOString().slice(0, 10)}.zip`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      onNotify('تم تنزيل المشروع الكامل بصيغة ZIP (نظيف بدون أسرار .env)!');
    } catch {
      onNotify('حدث خطأ أثناء تنزيل ملف ZIP.');
    } finally {
      setZipLoading(false);
    }
  };

  const downloadMp4ConverterBat = () => {
    const txt = `@echo off\r\nchcp 65001 >nul\r\ntitle JANNAH ULTRA - WebM to MP4 Converter\r\nwhere ffmpeg >nul 2>&1 || (echo Install FFmpeg: winget install Gyan.FFmpeg & pause & exit /b 1)\r\nfor %%f in (*.webm) do ffmpeg -y -i "%%f" -c:v libx264 -preset fast -crf 19 -pix_fmt yuv420p -c:a aac -b:a 192k "%%~nf.mp4"\r\necho Done!\r\npause\r\n`;
    downloadInlineScript('CONVERT_TO_MP4.bat', txt);
    onNotify('تم تنزيل أداة تحويل WebM إلى MP4 لويندوز!');
  };

  const downloadExeBuilderBat = () => {
    const txt = `@echo off\r\nchcp 65001 >nul\r\ntitle JANNAH ULTRA - Build Windows EXE\r\ncall npm install && call npm run build && call npm install --no-save electron electron-builder && call npx electron-builder --config windows/electron-builder.json --win\r\necho Done! Check release/ folder.\r\npause\r\n`;
    downloadInlineScript('BUILD_WINDOWS_EXE.bat', txt);
    onNotify('تم تنزيل سكربت بناء برنامج EXE لويندوز 10/11!');
  };

  return (
    <div className="space-y-6 animate-view">
      {/* HERO: COMPLETE PROJECT DOWNLOAD CENTER */}
      <div className="studio-panel laser-line p-6 border border-cyan-500/35 bg-gradient-to-l from-emerald-950/35 via-slate-900/60 to-blue-950/40 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-cyan-300 text-xs font-bold">
            <FolderArchive className="w-4 h-4" />
            <span>مركز تنزيل وتسليم المشروع الكامل — Windows 10/11 جاهز</span>
          </div>
          <h2 className="text-2xl font-black text-[var(--studio-text)]">تنزيل المشروع الكامل (.zip) + حزم التشغيل</h2>
          <p className="text-xs text-[var(--studio-muted)] max-w-[680px]">
            يشمل الكود الكامل، جميع الواجهات الليزرية، الشعارات الرسمية الـ 6، السيرفر، ومجلد
            <span className="font-mono-tech text-emerald-400"> windows/ </span>
            (المشغّل السريع + محول MP4 + باني EXE) — مستبعد تلقائياً <span className="font-mono-tech">node_modules</span> وملفات الأسرار <span className="font-mono-tech">.env</span>.
          </p>
          <div className="text-[11px] text-[var(--studio-muted)]">
            تطوير: <strong className="text-[var(--studio-text)]">{db.settings.developerName}</strong>{' '}
            <span className="font-mono-tech text-laser font-bold">{db.settings.developerHandle}</span>
          </div>
        </div>
        <button
          onClick={handleDownloadProjectZip}
          disabled={zipLoading}
          className="btn-laser px-6 py-4 rounded-2xl text-sm flex items-center justify-center gap-2 shrink-0 disabled:opacity-60"
        >
          <Download className="w-5 h-5" />
          {zipLoading ? 'جاري تجهيز ZIP...' : 'تنزيل المشروع الكامل (.zip)'}
        </button>
      </div>

      {/* Quick Download Pack Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          onClick={() => downloadWindowsBatLauncher((m) => onNotify(m))}
          className="studio-panel studio-panel-interactive p-4 rounded-2xl text-start space-y-1.5"
        >
          <Laptop className="w-5 h-5 text-cyan-400" />
          <div className="text-xs font-black text-[var(--studio-text)]">مشغّل سطح المكتب (.bat)</div>
          <div className="text-[11px] text-[var(--studio-muted)]">يفتح الاستوديو بنافذة مستقلة على Windows</div>
        </button>
        <button
          onClick={downloadExeBuilderBat}
          className="studio-panel studio-panel-interactive p-4 rounded-2xl text-start space-y-1.5"
        >
          <FileCode2 className="w-5 h-5 text-emerald-400" />
          <div className="text-xs font-black text-[var(--studio-text)]">باني ملف EXE التلقائي</div>
          <div className="text-[11px] text-[var(--studio-muted)]">يبني مثبّت Windows 10/11 بضغطة</div>
        </button>
        <button
          onClick={downloadMp4ConverterBat}
          className="studio-panel studio-panel-interactive p-4 rounded-2xl text-start space-y-1.5"
        >
          <Film className="w-5 h-5 text-amber-400" />
          <div className="text-xs font-black text-[var(--studio-text)]">محول WebM → HD MP4</div>
          <div className="text-[11px] text-[var(--studio-muted)]">اسحب الفيديو عليه لتحويل فوري بـ FFmpeg</div>
        </button>
        <button
          onClick={() => {
            exportOfflineHtmlCatalog(db);
            onNotify('تم تنزيل كتالوج HTML أوفلاين جاهز للإرسال بالواتساب!');
          }}
          className="studio-panel studio-panel-interactive p-4 rounded-2xl text-start space-y-1.5"
        >
          <Globe className="w-5 h-5 text-blue-400" />
          <div className="text-xs font-black text-[var(--studio-text)]">كتالوج HTML للواتساب</div>
          <div className="text-[11px] text-[var(--studio-muted)]">ملف واحد يعمل بدون نت مع أزرار واتساب</div>
        </button>
      </div>

      {/* BACKUPS & SMART MERGE */}
      <div className="studio-panel p-5 rounded-2xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[var(--studio-text)] flex items-center gap-2">
            <Database className="w-4 h-4 text-blue-400" />
            النسخ الاحتياطي والدمج الذكي والأرشيف الشهري
          </h3>
          {db.settings.lastBackupAt && (
            <span className="text-[10px] text-emerald-400 font-mono-tech">
              آخر نسخ: {new Date(db.settings.lastBackupAt).toLocaleDateString('ar-IQ')}
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleFullBackup}
            className="btn-laser flex-1 min-w-[180px] py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            نسخ احتياطي كامل JSON
          </button>
          <button
            onClick={handleMonthlyArchive}
            className="flex-1 min-w-[180px] py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <FolderArchive className="w-3.5 h-3.5" />
            أرشيف هذا الشهر JSON
          </button>
          <label className="flex-1 min-w-[180px] py-2.5 rounded-xl bg-[var(--studio-elevated)] hover:border-cyan-400/50 text-[var(--studio-text)] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer border border-[var(--studio-border)]">
            <Upload className="w-3.5 h-3.5" />
            دمج ذكي بدون حذف الحالي
            <input type="file" accept=".json" onChange={handleMergeImport} className="hidden" />
          </label>
        </div>
        <div className="pt-2 border-t border-[var(--studio-border)] space-y-2">
          <div className="text-[11px] font-bold text-[var(--studio-muted)]">تصدير جزئي محدد:</div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(
              [
                { id: 'products', label: 'المنتجات' },
                { id: 'quotations', label: 'عروض السعر' },
                { id: 'notes', label: 'الملاحظات' },
                { id: 'customers', label: 'الزبائن' },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                onClick={() => {
                  exportSelectiveBackup(db, s.id);
                  onNotify(`تم تصدير ${s.label} بنجاح!`);
                }}
                className="py-2 rounded-lg bg-[var(--studio-elevated)] hover:border-cyan-400/40 border border-[var(--studio-border)] text-xs text-[var(--studio-text)] font-bold"
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
        <div className="text-[11px] text-[var(--studio-muted)] flex items-center gap-1.5">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span>التشغيل مفتوح مباشرة بدون رمز PIN حسب طلبك — احفظ نسخة JSON دورياً عند نقل المشروع لحاسبة أخرى.</span>
        </div>
      </div>

      {/* UNIVERSAL RECYCLE BIN */}
      <div className="studio-panel p-5 rounded-2xl space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-[var(--studio-text)] flex items-center gap-2">
            <ArchiveRestore className="w-4 h-4 text-rose-400" />
            سلة المحذوفات الشاملة ({db.trash.length})
          </h3>
          {db.trash.length > 0 && (
            <button
              onClick={onClearTrash}
              className="px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 text-xs font-bold"
            >
              تفريغ السلة نهائياً
            </button>
          )}
        </div>
        {db.trash.length === 0 ? (
          <div className="py-10 text-center text-[var(--studio-muted)] text-xs">
            سلة المحذوفات فارغة — أي ملاحظة أو منتج أو عرض سعر أو زبون أو مشروع يُحذف سيظهر هنا لاسترجاعه بضغطة واحدة.
          </div>
        ) : (
          <div className="space-y-2">
            {db.trash.map((item) => (
              <div
                key={item.id}
                className="p-3 rounded-xl bg-[var(--studio-elevated)] border border-[var(--studio-border)] flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-blue-500/15 text-[10px] font-bold text-blue-400">
                      {KIND_LABELS[item.kind]}
                    </span>
                    <span className="text-xs font-bold text-[var(--studio-text)]">{item.label}</span>
                  </div>
                  <div className="text-[10px] text-[var(--studio-muted)] mt-0.5 font-mono-tech">
                    حُذف بتاريخ: {new Date(item.deletedAt).toLocaleString('ar-IQ')}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => onRestoreTrash(item)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600/30 text-xs font-bold flex items-center gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    استرجاع
                  </button>
                  <button
                    onClick={() => onPurgeTrash(item.id)}
                    className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 text-xs"
                    title="حذف نهائي"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
