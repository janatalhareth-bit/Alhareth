import { useRef, useState } from 'react';
import { Download, PackagePlus, Stamp, Trash2, Upload } from 'lucide-react';
import { OFFICIAL_BRAND_LOGOS, STUDIO_ASSETS } from '../../data/studioDefaults';
import type { ProductMediaItem, StudioDatabase } from '../../types/studio';

interface Props {
  db: StudioDatabase;
  onUpdateDb: (updater: (prev: StudioDatabase) => StudioDatabase) => void;
  onNotify: (text: string, type?: 'success' | 'error' | 'info') => void;
}

interface StampedResult {
  id: string;
  name: string;
  dataUrl: string;
}

function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export function BatchWatermarkView({ db, onUpdateDb, onNotify }: Props) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [brandLogoUrl, setBrandLogoUrl] = useState<string>(STUDIO_ASSETS.logoOfficial);
  const [position, setPosition] = useState<'top-right' | 'top-left' | 'bottom-right' | 'bottom-left'>('top-right');
  const [showPhoneBar, setShowPhoneBar] = useState(true);
  const [stripText, setStripText] = useState(`توصيل مجاني داخل بغداد  |  ${db.settings.phone}`);
  const [opacity, setOpacity] = useState(0.95);
  const [processing, setProcessing] = useState(false);
  const [results, setResults] = useState<StampedResult[]>([]);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setProcessing(true);
    const [jhcLogo, brandLogo] = await Promise.all([
      loadImg(STUDIO_ASSETS.logoOfficial),
      loadImg(brandLogoUrl),
    ]);
    const next: StampedResult[] = [];

    for (const file of Array.from(files).slice(0, 15)) {
      try {
        const srcUrl = await new Promise<string>((resolve, reject) => {
          const r = new FileReader();
          r.onload = () => resolve(String(r.result || ''));
          r.onerror = () => reject(new Error('read fail'));
          r.readAsDataURL(file);
        });
        const img = await loadImg(srcUrl);
        if (!img) continue;

        const maxDim = 1280;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const W = Math.max(400, Math.round(img.width * scale));
        const H = Math.max(400, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext('2d');
        if (!ctx) continue;

        ctx.drawImage(img, 0, 0, W, H);

        // Watermark Logo Plate
        const logoBox = Math.max(76, Math.round(Math.min(W, H) * 0.13));
        const pad = Math.round(Math.min(W, H) * 0.035);
        const isRight = position.includes('right');
        const isBottom = position.includes('bottom');
        const lx = isRight ? W - logoBox - pad : pad;
        const ly = isBottom ? H - logoBox - pad - (showPhoneBar ? Math.round(H * 0.075) : 0) : pad;

        ctx.save();
        ctx.globalAlpha = opacity;
        ctx.beginPath();
        ctx.roundRect(lx, ly, logoBox, logoBox, 16);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.shadowColor = 'rgba(0,0,0,0.35)';
        ctx.shadowBlur = 12;
        if (jhcLogo) ctx.drawImage(jhcLogo, lx + 6, ly + 6, logoBox - 12, logoBox - 12);
        ctx.restore();

        // Optional Partner Brand Badge on opposite top corner
        if (brandLogo && brandLogoUrl !== STUDIO_ASSETS.logoOfficial) {
          const bw = Math.round(logoBox * 1.45);
          const bh = Math.round(logoBox * 0.72);
          const bx = isRight ? pad : W - bw - pad;
          ctx.save();
          ctx.globalAlpha = opacity;
          ctx.beginPath();
          ctx.roundRect(bx, pad, bw, bh, 12);
          ctx.fillStyle = '#ffffff';
          ctx.fill();
          ctx.drawImage(brandLogo, bx + 8, pad + 6, bw - 16, bh - 12);
          ctx.restore();
        }

        // Bottom Phone & Free Delivery Bar
        if (showPhoneBar) {
          const barH = Math.max(48, Math.round(H * 0.078));
          const grad = ctx.createLinearGradient(0, H - barH, W, H);
          grad.addColorStop(0, 'rgba(7, 22, 54, 0.94)');
          grad.addColorStop(1, 'rgba(6, 78, 59, 0.94)');
          ctx.fillStyle = grad;
          ctx.fillRect(0, H - barH, W, barH);
          ctx.fillStyle = '#ffffff';
          ctx.direction = 'rtl';
          ctx.textAlign = 'center';
          ctx.font = `800 ${Math.max(18, Math.round(barH * 0.44))}px Cairo, sans-serif`;
          ctx.fillText(`${db.settings.companyNameAr}  ·  ${stripText}`, W / 2, H - barH / 2 + Math.round(barH * 0.16), W - 36);
        }

        next.push({
          id: `wm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          dataUrl: canvas.toDataURL('image/jpeg', 0.9),
        });
      } catch {
        onNotify(`تعذر ختم الصورة: ${file.name}`, 'error');
      }
    }

    setResults((p) => [...next, ...p].slice(0, 30));
    setProcessing(false);
    if (next.length > 0) onNotify(`تم ختم ${next.length} صورة بشعار جنة الحارث والرقم بنجاح!`, 'success');
  };

  const downloadOne = (item: StampedResult) => {
    const a = document.createElement('a');
    a.href = item.dataUrl;
    a.download = `jannah-stamped-${item.name.replace(/\.[^.]+$/, '')}.jpg`;
    a.click();
  };

  const downloadAll = () => {
    results.forEach((item, idx) => {
      window.setTimeout(() => downloadOne(item), idx * 180);
    });
    onNotify(`جاري تنزيل ${results.length} صورة مختومة...`, 'info');
  };

  const saveToLibrary = (item: StampedResult) => {
    const cleanName = item.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
    const prod: ProductMediaItem = {
      id: `prod-wm-${Date.now()}`,
      nameAr: cleanName || 'منتج مختوم',
      nameEn: cleanName || 'Stamped Product',
      brand: 'JANAT AL-HARITH',
      brandLogoUrl,
      category: 'مضخات',
      specs: 'صورة مختومة بشعار شركة جنة الحارث وجاهزة للنشر',
      suggestedAdHook: `${cleanName} متوفر الآن لدى شركة جنة الحارث!`,
      englishVideoPrompt: `Product showcase of ${cleanName}, industrial studio lighting`,
      suggestedSubtitle: `${cleanName} · ${db.settings.phone}`,
      imageUrl: item.dataUrl,
      createdAt: new Date().toISOString(),
    };
    onUpdateDb((p) => ({ ...p, productLibrary: [prod, ...p.productLibrary] }));
    onNotify(`تم حفظ "${cleanName}" في مكتبة المنتجات!`, 'success');
  };

  return (
    <div className="space-y-6">
      <div className="studio-panel rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-emerald-600 text-white shadow-lg">
              <Stamp className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-[var(--studio-text)]">مُختِم العلامة المائية الجماعي (Batch Watermark)</h2>
              <p className="text-xs text-[var(--studio-muted)]">
                ارفع حتى 15 صورة بضغطة واحدة — تنختم محلياً بشعار الشركة والوكالة وشريط التوصيل والرقم جاهزة للنشر!
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => void handleFiles(e.target.files)} />
            <button
              type="button"
              disabled={processing}
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-l from-blue-600 to-emerald-600 px-5 py-2.5 text-sm font-black text-white shadow-lg disabled:opacity-60"
            >
              <Upload className="h-4 w-4" />
              {processing ? 'جاري الختم...' : 'ارفع صور المنتجات'}
            </button>
            {results.length > 1 && (
              <button
                type="button"
                onClick={downloadAll}
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2.5 text-xs font-black text-emerald-400"
              >
                <Download className="h-4 w-4" /> تنزيل الكل ({results.length})
              </button>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 border-t border-[var(--studio-border)] pt-4">
          <label className="text-xs space-y-1 text-[var(--studio-muted)]">
            <span>مكان شعار جنة الحارث</span>
            <select value={position} onChange={(e) => setPosition(e.target.value as typeof position)} className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-[var(--studio-text)]">
              <option value="top-right">أعلى اليمين</option>
              <option value="top-left">أعلى اليسار</option>
              <option value="bottom-right">أسفل اليمين</option>
              <option value="bottom-left">أسفل اليسار</option>
            </select>
          </label>
          <label className="text-xs space-y-1 text-[var(--studio-muted)]">
            <span>شعار وكالة إضافي (اختياري)</span>
            <select value={brandLogoUrl} onChange={(e) => setBrandLogoUrl(e.target.value)} className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-[var(--studio-text)]">
              {OFFICIAL_BRAND_LOGOS.map((lg) => (
                <option key={lg.id} value={lg.url}>{lg.labelAr}</option>
              ))}
            </select>
          </label>
          <label className="text-xs space-y-1 text-[var(--studio-muted)]">
            <span>الوضوح: {Math.round(opacity * 100)}%</span>
            <input type="range" min={0.35} max={1} step={0.05} value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} className="w-full accent-emerald-500 mt-2" />
          </label>
          <label className="flex items-center gap-2 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs font-bold text-[var(--studio-text)] cursor-pointer mt-4 sm:mt-0">
            <input type="checkbox" checked={showPhoneBar} onChange={(e) => setShowPhoneBar(e.target.checked)} />
            إضافة شريط الهاتف والتوصيل بالأسفل
          </label>
        </div>

        {showPhoneBar && (
          <input
            value={stripText}
            onChange={(e) => setStripText(e.target.value)}
            className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs text-[var(--studio-text)]"
          />
        )}
      </div>

      {results.length === 0 ? (
        <div
          onClick={() => fileRef.current?.click()}
          className="studio-panel rounded-2xl border-2 border-dashed border-[var(--studio-border-strong)] p-12 text-center cursor-pointer hover:border-blue-500/60 transition"
        >
          <Stamp className="mx-auto h-10 w-10 text-blue-400 mb-3" />
          <div className="text-sm font-black text-[var(--studio-text)]">اضغط لرفع صور المضخات وختمها دفعة واحدة</div>
          <p className="mt-1 text-xs text-[var(--studio-muted)]">المعالجة فورية 100% داخل جهازك بدون رفع أي صورة للإنترنت.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {results.map((item) => (
            <div key={item.id} className="studio-panel rounded-2xl overflow-hidden flex flex-col">
              <div className="h-52 bg-black/40 flex items-center justify-center">
                <img src={item.dataUrl} alt={item.name} className="h-full w-full object-contain" />
              </div>
              <div className="p-3.5 flex items-center gap-2">
                <button type="button" onClick={() => downloadOne(item)} className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-blue-600 py-1.5 text-[11px] font-bold text-white">
                  <Download className="h-3.5 w-3.5" /> تنزيل
                </button>
                <button type="button" onClick={() => saveToLibrary(item)} className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 py-1.5 text-[11px] font-bold text-emerald-400">
                  <PackagePlus className="h-3.5 w-3.5" /> للمكتبة
                </button>
                <button type="button" onClick={() => setResults((p) => p.filter((x) => x.id !== item.id))} className="rounded-lg border border-rose-500/30 p-1.5 text-rose-400">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
