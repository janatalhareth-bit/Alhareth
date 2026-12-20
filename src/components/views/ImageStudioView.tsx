import React, { useEffect, useRef, useState } from 'react';
import { Download, Image as ImageIcon, Upload } from 'lucide-react';
import { BRAND_ASSETS } from '../../data/defaults';
import { formatMoney } from '../../lib/format';
import type { BusinessDatabase, Currency, Language } from '../../types/business';

interface ImageStudioViewProps {
  db: BusinessDatabase;
  lang: Language;
  currency: Currency;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

type PresetSize = { id: string; label: string; w: number; h: number };
const PRESET_SIZES: PresetSize[] = [
  { id: 'ig_sq', label: 'Instagram (1:1)', w: 1080, h: 1080 },
  { id: 'fb_post', label: 'Facebook (16:9)', w: 1200, h: 675 },
  { id: 'catalog', label: 'Catalog (4:3)', w: 1200, h: 900 },
  { id: 'story', label: 'Story / Reel (9:16)', w: 1080, h: 1920 },
];

const BG_THEMES = [
  { id: 'white', labelAr: 'أبيض استوديو', labelEn: 'Studio White', c1: '#FFFFFF', c2: '#EEF3F9', text: '#0F172A' },
  { id: 'blue', labelAr: 'أزرق جنة الحارث', labelEn: 'Jannah Blue', c1: '#0B4F9E', c2: '#072C5C', text: '#FFFFFF' },
  { id: 'emerald', labelAr: 'أخضر تجاري', labelEn: 'Emerald Tech', c1: '#0F8A5F', c2: '#064E3B', text: '#FFFFFF' },
  { id: 'slate', labelAr: 'رمادي صناعي داكن', labelEn: 'Industrial Slate', c1: '#1E293B', c2: '#0F172A', text: '#FFFFFF' },
];

export const ImageStudioView: React.FC<ImageStudioViewProps> = ({ db, lang, currency, onToast }) => {
  const isAr = lang === 'ar';
  const rate = db.settings.exchangeRate || 1500;
  const [sizeId, setSizeId] = useState('ig_sq');
  const [bgId, setBgId] = useState('white');
  const [productImgUrl, setProductImgUrl] = useState<string>(BRAND_ASSETS.fireSystem);
  const [headline, setHeadline] = useState('منظومات حريق ومضخات أصلية');
  const [subline, setSubline] = useState('ضمان الفحص والتشغيل · ورشة جنة الحارث');
  const [priceUsd, setPriceUsd] = useState<number>(0);
  const [showLogo, setShowLogo] = useState(true);
  const [showFooter, setShowFooter] = useState(true);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(105);
  const [removeLightBg, setRemoveLightBg] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const size = PRESET_SIZES.find((s) => s.id === sizeId) ?? PRESET_SIZES[0];
  const theme = BG_THEMES.find((b) => b.id === bgId) ?? BG_THEMES[0];

  const loadImg = (src: string) =>
    new Promise<HTMLImageElement | null>((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });

  useEffect(() => {
    let mounted = true;
    const render = async () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const grad = ctx.createLinearGradient(0, 0, size.w, size.h);
      grad.addColorStop(0, theme.c1);
      grad.addColorStop(1, theme.c2);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size.w, size.h);

      const prod = await loadImg(productImgUrl);
      const logo = showLogo ? await loadImg(db.settings.logoUrl) : null;
      if (!mounted) return;

      // Draw untouched original product (preserves labels & specifications!)
      if (prod) {
        const areaW = size.w * 0.78;
        const areaH = size.h * 0.56;
        const r = prod.width / prod.height;
        let dw = areaW;
        let dh = areaW / r;
        if (dh > areaH) {
          dh = areaH;
          dw = dh * r;
        }
        const x = (size.w - dw) / 2;
        const y = size.h * 0.16 + (areaH - dh) / 2;

        ctx.save();
        ctx.filter = `brightness(${brightness}%) contrast(${contrast}%)`;
        if (removeLightBg) {
          // Simple offscreen light-background knockout preserving core product
          const off = document.createElement('canvas');
          off.width = prod.width;
          off.height = prod.height;
          const octx = off.getContext('2d');
          if (octx) {
            octx.drawImage(prod, 0, 0);
            const imgData = octx.getImageData(0, 0, off.width, off.height);
            const d = imgData.data;
            for (let i = 0; i < d.length; i += 4) {
              if (d[i] > 232 && d[i + 1] > 232 && d[i + 2] > 232) d[i + 3] = 0;
            }
            octx.putImageData(imgData, 0, 0);
            ctx.drawImage(off, x, y, dw, dh);
          }
        } else {
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.roundRect(x - 16, y - 16, dw + 32, dh + 32, 20);
          ctx.fill();
          ctx.drawImage(prod, x, y, dw, dh);
        }
        ctx.restore();
      }

      // Logo header
      if (showLogo) {
        ctx.fillStyle = 'rgba(255,255,255,0.96)';
        ctx.beginPath();
        ctx.roundRect(size.w - 300, 36, 260, 72, 14);
        ctx.fill();
        if (logo) ctx.drawImage(logo, size.w - 98, 46, 52, 52);
        ctx.fillStyle = '#0B4F9E';
        ctx.font = 'bold 26px Cairo, Tajawal, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(db.settings.nameAr, size.w - 110, 82);
      }

      // Price tag (optional)
      if (priceUsd > 0) {
        ctx.fillStyle = '#0F8A5F';
        ctx.beginPath();
        ctx.roundRect(40, 40, 270, 70, 14);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 30px IBM Plex Mono, Cairo, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(formatMoney(priceUsd, currency, rate), 175, 86);
      }

      // Headline & Subline
      ctx.fillStyle = theme.text;
      ctx.textAlign = 'center';
      ctx.font = `bold ${Math.round(size.w * 0.046)}px Cairo, Tajawal, sans-serif`;
      ctx.fillText(headline, size.w / 2, size.h * 0.81);
      ctx.font = `500 ${Math.round(size.w * 0.025)}px Tajawal, sans-serif`;
      ctx.globalAlpha = 0.85;
      ctx.fillText(subline, size.w / 2, size.h * 0.87);
      ctx.globalAlpha = 1;

      // Contact footer
      if (showFooter) {
        ctx.fillStyle = '#0B4F9E';
        ctx.fillRect(0, size.h - 74, size.w, 74);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `bold ${Math.round(size.w * 0.027)}px Cairo, IBM Plex Mono, sans-serif`;
        ctx.fillText(`${db.settings.phone}  ·  توصيل مجاني داخل بغداد`, size.w / 2, size.h - 26);
      }
    };
    void render();
    return () => {
      mounted = false;
    };
  }, [size, theme, productImgUrl, headline, subline, priceUsd, showLogo, showFooter, brightness, contrast, removeLightBg, db.settings.logoUrl, db.settings.nameAr, db.settings.phone, currency, rate]);

  const exportImage = (format: 'png' | 'jpeg') => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL(`image/${format}`, 0.94);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jannah-design-${sizeId}.${format === 'jpeg' ? 'jpg' : 'png'}`;
    a.click();
    onToast('success', isAr ? `تم تحميل التصميم بصيغة ${format.toUpperCase()}.` : `Exported ${format.toUpperCase()}.`);
  };

  return (
    <div className="space-y-5 animate-view">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
          {isAr ? 'استوديو الصور الإعلانية (Image Studio)' : 'Product Image Studio'}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {isAr
            ? 'الحفاظ الكامل على شكل وملصقات المنتج الأصلي · تغيير الخلفية · تحسين الإضاءة · مقاسات الكتالوج وFacebook وInstagram'
            : 'Preserves original product & labels · Background & Lighting · Catalog, Facebook & Instagram Presets'}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Editor Controls */}
        <div className="lg:col-span-5 rounded-xl border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] p-5 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-2 rounded-lg bg-[#0B4F9E] hover:bg-[#093E7D] text-white px-3.5 py-2 text-xs font-semibold cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>{isAr ? 'رفع صورة المنتج' : 'Upload Product'}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    if (typeof reader.result === 'string') setProductImgUrl(reader.result);
                  };
                  reader.readAsDataURL(file);
                }}
              />
            </label>
            <select
              defaultValue=""
              onChange={(e) => {
                const p = db.products.find((x) => x.id === e.target.value);
                if (p) {
                  setProductImgUrl(p.imageUrl);
                  setHeadline(p.nameAr);
                  setSubline(p.specsAr || db.settings.nameAr);
                  setPriceUsd(p.priceUsd);
                }
              }}
              className="flex-1 rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-2.5 py-2 text-xs"
            >
              <option value="">{isAr ? 'أو اختر من المخزون' : 'Or pick from inventory'}</option>
              {db.products.map((p) => <option key={p.id} value={p.id}>{p.nameAr}</option>)}
            </select>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {[
              { l: 'غاطس', u: BRAND_ASSETS.submersible },
              { l: 'مركزي', u: BRAND_ASSETS.centrifugal },
              { l: 'حريق', u: BRAND_ASSETS.fireSystem },
              { l: 'ماطور', u: BRAND_ASSETS.electricMotor },
            ].map((pr) => (
              <button
                key={pr.l}
                type="button"
                onClick={() => setProductImgUrl(pr.u)}
                className="px-2.5 py-1 rounded border border-[#DCE4EE] dark:border-[#23324D] text-xs cursor-pointer hover:bg-[#EDF2F8] dark:hover:bg-[#18253D]"
              >
                {pr.l}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            {PRESET_SIZES.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSizeId(s.id)}
                className={`py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                  sizeId === s.id
                    ? 'bg-[#0B4F9E] text-white border-[#0B4F9E]'
                    : 'border-[#DCE4EE] dark:border-[#23324D] text-slate-700 dark:text-slate-300'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            {BG_THEMES.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setBgId(b.id)}
                className={`py-2 px-3 rounded-lg text-xs font-semibold border cursor-pointer flex items-center gap-2 ${
                  bgId === b.id ? 'border-[#0B4F9E] ring-1 ring-[#0B4F9E]' : 'border-[#DCE4EE] dark:border-[#23324D]'
                }`}
              >
                <span className="w-4 h-4 rounded-sm border border-slate-300 shrink-0" style={{ background: b.c1 }} />
                <span className="truncate">{isAr ? b.labelAr : b.labelEn}</span>
              </button>
            ))}
          </div>

          <input value={headline} onChange={(e) => setHeadline(e.target.value)} placeholder={isAr ? 'العنوان الرئيسي' : 'Headline'} className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm" />
          <input value={subline} onChange={(e) => setSubline(e.target.value)} placeholder={isAr ? 'وصف مختصر' : 'Subtitle'} className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-xs" />
          <input type="number" step="0.01" value={priceUsd || ''} onChange={(e) => setPriceUsd(Number(e.target.value))} placeholder={isAr ? 'إظهار سعر على التصميم (USD اختياري)' : 'Optional price badge USD'} className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-xs font-num" />

          <div className="space-y-2 text-xs">
            <label className="flex items-center justify-between">
              <span>{isAr ? 'الإضاءة' : 'Brightness'} ({brightness}%)</span>
              <input type="range" min={75} max={135} value={brightness} onChange={(e) => setBrightness(Number(e.target.value))} className="w-40" />
            </label>
            <label className="flex items-center justify-between">
              <span>{isAr ? 'التباين' : 'Contrast'} ({contrast}%)</span>
              <input type="range" min={80} max={140} value={contrast} onChange={(e) => setContrast(Number(e.target.value))} className="w-40" />
            </label>
            <div className="flex flex-wrap gap-3 pt-1">
              <label className="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={showLogo} onChange={(e) => setShowLogo(e.target.checked)} /> {isAr ? 'الشعار' : 'Logo'}</label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={showFooter} onChange={(e) => setShowFooter(e.target.checked)} /> {isAr ? 'بيانات التواصل' : 'Contact Bar'}</label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={removeLightBg} onChange={(e) => setRemoveLightBg(e.target.checked)} /> {isAr ? 'إزالة الخلفية البيضاء' : 'Remove White BG'}</label>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2">
            <button type="button" onClick={() => exportImage('png')} className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0B4F9E] hover:bg-[#093E7D] py-2.5 text-xs font-semibold text-white cursor-pointer">
              <Download className="w-4 h-4" /> PNG
            </button>
            <button type="button" onClick={() => exportImage('jpeg')} className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0F8A5F] hover:bg-[#0C704D] py-2.5 text-xs font-semibold text-white cursor-pointer">
              <Download className="w-4 h-4" /> JPG
            </button>
          </div>
        </div>

        {/* Canvas Preview */}
        <div className="lg:col-span-7 rounded-xl border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-display font-bold">
            <ImageIcon className="w-4 h-4 text-[#0B4F9E]" />
            <span>{size.w} × {size.h} px</span>
          </div>
          <div className="rounded-lg bg-[#EDF2F8] dark:bg-[#0B1220] p-4 flex items-center justify-center">
            <canvas ref={canvasRef} width={size.w} height={size.h} className="max-h-[540px] w-auto h-auto rounded shadow-sm" />
          </div>
        </div>
      </div>
    </div>
  );
};
