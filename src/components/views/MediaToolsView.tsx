import { useRef, useState } from 'react';
import {
  Download,
  ImageDown,
  PackagePlus,
  Trash2,
  Upload,
} from 'lucide-react';
import { STUDIO_ASSETS } from '../../data/studioDefaults';
import type { ProductMediaItem, StudioDatabase } from '../../types/studio';

interface Props {
  onUpdateDb: (updater: (prev: StudioDatabase) => StudioDatabase) => void;
  onNotify: (text: string, type?: 'success' | 'error' | 'info') => void;
}

interface ProcessedImage {
  id: string;
  originalName: string;
  originalBytes: number;
  outputDataUrl: string;
  outputBytes: number;
  format: 'image/webp' | 'image/jpeg' | 'image/png';
  width: number;
  height: number;
}

function formatKb(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function dataUrlSizeBytes(dataUrl: string) {
  const b64 = dataUrl.split(',')[1] || '';
  return Math.floor((b64.length * 3) / 4);
}

export function MediaToolsView({ onUpdateDb, onNotify }: Props) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [maxSize, setMaxSize] = useState<number>(1080);
  const [format, setFormat] = useState<'image/webp' | 'image/jpeg' | 'image/png'>('image/webp');
  const [quality, setQuality] = useState<number>(0.84);
  const [squareWhiteBg, setSquareWhiteBg] = useState<boolean>(true);
  const [results, setResults] = useState<ProcessedImage[]>([]);
  const [processing, setProcessing] = useState(false);

  const processFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setProcessing(true);
    const nextItems: ProcessedImage[] = [];

    for (const file of Array.from(files).slice(0, 12)) {
      try {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const r = new FileReader();
          r.onload = () => resolve(String(r.result || ''));
          r.onerror = () => reject(new Error('read error'));
          r.readAsDataURL(file);
        });

        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = () => reject(new Error('img error'));
          el.src = dataUrl;
        });

        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) continue;

        if (squareWhiteBg) {
          canvas.width = maxSize;
          canvas.height = maxSize;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, maxSize, maxSize);
          const pad = Math.round(maxSize * 0.06);
          const s = Math.min((maxSize - pad * 2) / img.width, (maxSize - pad * 2) / img.height);
          const dw = img.width * s;
          const dh = img.height * s;
          ctx.drawImage(img, (maxSize - dw) / 2, (maxSize - dh) / 2, dw, dh);
        } else {
          const s = Math.min(1, maxSize / Math.max(img.width, img.height));
          const dw = Math.max(1, Math.round(img.width * s));
          const dh = Math.max(1, Math.round(img.height * s));
          canvas.width = dw;
          canvas.height = dh;
          if (format === 'image/jpeg') {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, dw, dh);
          }
          ctx.drawImage(img, 0, 0, dw, dh);
        }

        const outUrl = canvas.toDataURL(format, format === 'image/png' ? undefined : quality);
        nextItems.push({
          id: `opt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          originalName: file.name,
          originalBytes: file.size,
          outputDataUrl: outUrl,
          outputBytes: dataUrlSizeBytes(outUrl),
          format,
          width: canvas.width,
          height: canvas.height,
        });
      } catch {
        onNotify(`تعذر معالجة الصورة: ${file.name}`, 'error');
      }
    }

    setResults((prev) => [...nextItems, ...prev].slice(0, 24));
    setProcessing(false);
    if (nextItems.length > 0) {
      onNotify(`تم تحسين وضغط ${nextItems.length} صورة محلياً داخل جهازك!`, 'success');
    }
  };

  const extFor = (fmt: ProcessedImage['format']) =>
    fmt === 'image/webp' ? 'webp' : fmt === 'image/jpeg' ? 'jpg' : 'png';

  const handleDownload = (item: ProcessedImage) => {
    const a = document.createElement('a');
    const base = item.originalName.replace(/\.[^.]+$/, '');
    a.href = item.outputDataUrl;
    a.download = `${base}-jannah.${extFor(item.format)}`;
    a.click();
  };

  const handleSaveToLibrary = (item: ProcessedImage) => {
    const cleanName = item.originalName.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
    const newProduct: ProductMediaItem = {
      id: `prod-opt-${Date.now()}`,
      nameAr: cleanName || 'منتج محسن',
      nameEn: cleanName || 'Optimized Product',
      brand: 'JANAT AL-HARITH',
      brandLogoUrl: STUDIO_ASSETS.logoOfficial,
      category: 'مضخات',
      specs: 'صورة محسنة ومجهزة للكتالوج والواتساب',
      suggestedAdHook: `${cleanName} متوفر الآن لدى شركة جنة الحارث مع توصيل مجاني داخل بغداد!`,
      englishVideoPrompt: `Clean studio product shot of ${cleanName}, white background, crisp commercial lighting`,
      suggestedSubtitle: `${cleanName} · 07713213240`,
      imageUrl: item.outputDataUrl,
      createdAt: new Date().toISOString(),
    };
    onUpdateDb((prev) => ({ ...prev, productLibrary: [newProduct, ...prev.productLibrary] }));
    onNotify(`تم حفظ "${cleanName}" مباشرة في مكتبة المنتجات!`, 'success');
  };

  return (
    <div className="space-y-6">
      <div className="studio-panel rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-600 to-emerald-600 text-white shadow-lg">
              <ImageDown className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-[var(--studio-text)]">أدوات ضغط وتحويل الصور محلياً (خفيف 100%)</h2>
              <p className="text-xs text-[var(--studio-muted)]">
                يعمل بالكامل داخل متصفحك بدون إنترنت وبدون أي استهلاك ثقيل لذاكرة 8GB RAM — مثالي لتجهيز صور الكتالوج والواتساب.
              </p>
            </div>
          </div>

          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => void processFiles(e.target.files)}
          />
          <button
            type="button"
            disabled={processing}
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-l from-blue-600 to-emerald-600 px-5 py-2.5 text-sm font-black text-white shadow-lg disabled:opacity-60"
          >
            <Upload className="h-4 w-4" />
            {processing ? 'جاري المعالجة...' : 'اختر صور للمعالجة (حتى 12)'}
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 border-t border-[var(--studio-border)] pt-4">
          <div>
            <label className="mb-1 block text-xs font-bold text-[var(--studio-muted)]">أقصى مقاس</label>
            <select
              value={maxSize}
              onChange={(e) => setMaxSize(Number(e.target.value))}
              className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs text-[var(--studio-text)]"
            >
              <option value={1280}>1280 px (HD كتالوج)</option>
              <option value={1080}>1080 px (سوشيال قياسي)</option>
              <option value={800}>800 px (واتساب سريع)</option>
              <option value={512}>512 px (خفيف جداً)</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[var(--studio-muted)]">صيغة التصدير</label>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as 'image/webp' | 'image/jpeg' | 'image/png')}
              className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs text-[var(--studio-text)]"
            >
              <option value="image/webp">WebP (أصغر حجم وأعلى وضوح)</option>
              <option value="image/jpeg">JPG (متوافق مع كل الأجهزة)</option>
              <option value="image/png">PNG (بدون فقدان جودة)</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[var(--studio-muted)]">
              الجودة: {Math.round(quality * 100)}%
            </label>
            <input
              type="range"
              min={0.45}
              max={0.98}
              step={0.02}
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
              className="w-full accent-emerald-500 mt-2"
            />
          </div>
          <label className="flex items-center gap-2 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs font-bold text-[var(--studio-text)] cursor-pointer mt-5 sm:mt-0">
            <input
              type="checkbox"
              checked={squareWhiteBg}
              onChange={(e) => setSquareWhiteBg(e.target.checked)}
            />
            توحيد مربع 1:1 بخلفية بيضاء نظيفة
          </label>
        </div>
      </div>

      {results.length === 0 ? (
        <div
          onClick={() => fileRef.current?.click()}
          className="studio-panel rounded-2xl border-2 border-dashed border-[var(--studio-border-strong)] p-12 text-center cursor-pointer hover:border-emerald-500/60 transition"
        >
          <ImageDown className="mx-auto h-10 w-10 text-emerald-400 mb-3" />
          <div className="text-sm font-black text-[var(--studio-text)]">اضغط هنا لرفع صور المنتجات وتحسينها فوراً</div>
          <p className="mt-1 text-xs text-[var(--studio-muted)]">
            يدعم JPG / PNG / WebP — يتم التحويل داخل جهازك بدون رفع أي ملف لسيرفر خارجي.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {results.map((item) => {
            const savedPct = item.originalBytes > 0
              ? Math.round((1 - item.outputBytes / item.originalBytes) * 100)
              : 0;
            return (
              <div key={item.id} className="studio-panel rounded-2xl overflow-hidden flex flex-col">
                <div className="h-44 bg-white flex items-center justify-center p-2 border-b border-[var(--studio-border)]">
                  <img src={item.outputDataUrl} alt={item.originalName} className="h-full w-full object-contain" />
                </div>
                <div className="p-4 space-y-2.5 flex-1 flex flex-col">
                  <div className="truncate text-xs font-black text-[var(--studio-text)]">{item.originalName}</div>
                  <div className="flex items-center justify-between text-[11px] font-mono-tech">
                    <span className="text-[var(--studio-muted)]">
                      {formatKb(item.originalBytes)} ← <strong className="text-emerald-400">{formatKb(item.outputBytes)}</strong>
                    </span>
                    <span className={`rounded-md px-1.5 py-0.5 font-bold ${savedPct >= 0 ? 'bg-emerald-500/15 text-emerald-400' : 'bg-amber-500/15 text-amber-400'}`}>
                      {savedPct >= 0 ? `-${savedPct}%` : `+${Math.abs(savedPct)}%`}
                    </span>
                  </div>
                  <div className="text-[10px] text-[var(--studio-muted)]">
                    {item.width}×{item.height} px · {extFor(item.format).toUpperCase()}
                  </div>
                  <div className="mt-auto flex gap-1.5 pt-2">
                    <button
                      type="button"
                      onClick={() => handleDownload(item)}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-blue-600 py-1.5 text-[11px] font-bold text-white"
                    >
                      <Download className="h-3.5 w-3.5" /> تحميل
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSaveToLibrary(item)}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 py-1.5 text-[11px] font-bold text-emerald-400"
                    >
                      <PackagePlus className="h-3.5 w-3.5" /> للمكتبة
                    </button>
                    <button
                      type="button"
                      onClick={() => setResults((p) => p.filter((x) => x.id !== item.id))}
                      className="rounded-lg border border-rose-500/30 p-1.5 text-rose-400 hover:bg-rose-500/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
