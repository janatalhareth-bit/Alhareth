import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Sparkles,
  Download,
  Printer,
  Layers,
  LayoutGrid,
  QrCode,
  Wand2,
  SunMedium,
  Check,
  Image as ImageIcon,
  RotateCcw,
} from 'lucide-react';
import type { ProductMediaItem, StudioDatabase } from '../../types/studio';
import { STUDIO_ASSETS } from '../../data/studioDefaults';

interface Props {
  db: StudioDatabase;
  onNotify: (msg: string) => void;
}

type StudioTab = 'carousel' | 'collage' | 'stand' | 'enhance';

interface SlideData {
  tag: string;
  title: string;
  body: string;
  accent: string;
}

function loadImg(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image load failed'));
    img.src = src;
  });
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function downloadDataUrl(url: string, filename: string) {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
}

export const CarouselCollageView: React.FC<Props> = ({ db, onNotify }) => {
  const [tab, setTab] = useState<StudioTab>('carousel');
  const [selectedId, setSelectedId] = useState<string>(db.productLibrary[0]?.id ?? '');
  const selectedProduct: ProductMediaItem | undefined = useMemo(
    () => db.productLibrary.find((p) => p.id === selectedId) ?? db.productLibrary[0],
    [db.productLibrary, selectedId]
  );

  // Carousel state
  const [slides, setSlides] = useState<SlideData[]>(() => [
    {
      tag: 'شركة جنة الحارث',
      title: selectedProduct?.nameAr || 'مضخات صناعية أصلية 100%',
      body: 'أقوى العروض في بغداد • توصيل مجاني داخل بغداد • ضمان وفحص قبل التسليم',
      accent: '#2563eb',
    },
    {
      tag: 'المواصفات الفنية',
      title: 'أداء ثابت تحت ضغط العمل',
      body: selectedProduct?.specs || 'كفاءة تشغيل عالية، تحمل ممتاز، مناسبة للمشاريع والمصانع والمجمعات.',
      accent: '#10b981',
    },
    {
      tag: 'ليش تختارنا؟',
      title: 'وكالات أصلية + خبرة طويلة',
      body: 'HLEM • TURKSAN POMPA • IRANIAN PUMP • GENERAL TECH • D&FU ALHARETH',
      accent: '#f59e0b',
    },
    {
      tag: 'الخدمة والتوصيل',
      title: 'توصيل مجاني داخل بغداد',
      body: 'تجهيز سريع للطلبيات المفردة والمشاريع مع إمكانية إصدار عرض سعر رسمي PDF أو Excel.',
      accent: '#06b6d4',
    },
    {
      tag: 'اطلب الآن',
      title: db.settings.phone,
      body: 'بغداد - سيد سلطان علي (فرعين) • الكرغولية - السايد الواحد قرب محطة وقود الجادات',
      accent: '#10b981',
    },
  ]);
  const [carouselPreviews, setCarouselPreviews] = useState<string[]>([]);
  const [isRenderingCarousel, setIsRenderingCarousel] = useState(false);

  // Collage state
  const [collageLayout, setCollageLayout] = useState<2 | 4 | 6>(4);
  const [collageSelectedIds, setCollageSelectedIds] = useState<string[]>(() =>
    db.productLibrary.slice(0, 4).map((p) => p.id)
  );
  const [collageTitle, setCollageTitle] = useState('تشكيلة شركة جنة الحارث — الأصلية');
  const [collagePreview, setCollagePreview] = useState('');

  // Stand / QR label state
  const [standPrice, setStandPrice] = useState('اتصل للسعر');
  const [standWarranty, setStandWarranty] = useState('ضمان أصلي + فحص قبل التسليم');
  const [standSize, setStandSize] = useState<'A4' | 'A5'>('A4');
  const [qrDataUrl, setQrDataUrl] = useState('');

  // Mobile Photo Enhancer state
  const [enhanceSrc, setEnhanceSrc] = useState<string>(
    selectedProduct?.imageUrl || STUDIO_ASSETS.banner
  );
  const [brightness, setBrightness] = useState(112);
  const [contrast, setContrast] = useState(118);
  const [saturation, setSaturation] = useState(112);
  const [warmth, setWarmth] = useState(0);
  const [studioShadow, setStudioShadow] = useState(true);
  const [addCleanFrame, setAddCleanFrame] = useState(true);
  const [addLogoStamp, setAddLogoStamp] = useState(true);
  const enhanceCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!selectedProduct) return;
    setSlides((prev) => {
      const next = [...prev];
      if (next[0]) {
        next[0] = {
          ...next[0],
          title: selectedProduct.nameAr,
          body: selectedProduct.suggestedAdHook || next[0].body,
        };
      }
      if (next[1]) {
        next[1] = {
          ...next[1],
          body: selectedProduct.specs || next[1].body,
        };
      }
      return next;
    });
    if (selectedProduct.imageUrl) {
      setEnhanceSrc(selectedProduct.imageUrl);
    }
  }, [selectedProduct?.id]);

  useEffect(() => {
    const waUrl = `https://wa.me/${db.settings.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(
      `السلام عليكم، أستفسر عن ${selectedProduct?.nameAr || 'منتجات شركة جنة الحارث'}`
    )}`;
    QRCode.toDataURL(waUrl, { width: 220, margin: 1 })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [db.settings.whatsapp, selectedProduct?.nameAr]);

  const toggleCollageProduct = (id: string) => {
    setCollageSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= collageLayout) {
        return [...prev.slice(1), id];
      }
      return [...prev, id];
    });
  };

  const renderCarouselSlides = async () => {
    setIsRenderingCarousel(true);
    try {
      const urls: string[] = [];
      let logoImg: HTMLImageElement | null = null;
      let prodImg: HTMLImageElement | null = null;
      try {
        logoImg = await loadImg(db.settings.logoUrl || STUDIO_ASSETS.logoOfficial);
      } catch {
        logoImg = null;
      }
      if (selectedProduct?.imageUrl) {
        try {
          prodImg = await loadImg(selectedProduct.imageUrl);
        } catch {
          prodImg = null;
        }
      }

      for (let i = 0; i < slides.length; i++) {
        const s = slides[i];
        const canvas = document.createElement('canvas');
        canvas.width = 1080;
        canvas.height = 1080;
        const ctx = canvas.getContext('2d');
        if (!ctx) continue;

        // Dark luxury background gradient
        const grad = ctx.createLinearGradient(0, 0, 1080, 1080);
        grad.addColorStop(0, '#070b14');
        grad.addColorStop(0.55, '#0f172a');
        grad.addColorStop(1, '#050811');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 1080, 1080);

        // Accent radial glow
        const glow = ctx.createRadialGradient(850, 220, 40, 850, 220, 520);
        glow.addColorStop(0, `${s.accent}44`);
        glow.addColorStop(1, 'transparent');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, 1080, 1080);

        // Crisp border frame
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 3;
        ctx.strokeRect(36, 36, 1008, 1008);

        // Top bar: slide counter & logo
        if (logoImg) {
          ctx.save();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.roundRect(70, 68, 92, 92, 18);
          ctx.fill();
          ctx.clip();
          ctx.drawImage(logoImg, 74, 72, 84, 84);
          ctx.restore();
        }
        ctx.direction = 'rtl';
        ctx.textAlign = 'right';
        ctx.fillStyle = '#94a3b8';
        ctx.font = 'bold 28px Arial, sans-serif';
        ctx.fillText(`شريحة ${i + 1} من ${slides.length}`, 1010, 118);

        // Tag label
        ctx.fillStyle = s.accent;
        ctx.beginPath();
        ctx.roundRect(690, 195, 320, 54, 27);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.font = 'bold 26px Arial, sans-serif';
        ctx.fillText(s.tag, 850, 232);

        // Optional product photo card on slides 1 & 2
        if (prodImg && (i === 0 || i === 1)) {
          ctx.save();
          ctx.fillStyle = 'rgba(255,255,255,0.96)';
          ctx.beginPath();
          ctx.roundRect(70, 200, 420, 420, 28);
          ctx.fill();
          ctx.clip();
          const scale = Math.min(390 / prodImg.width, 390 / prodImg.height);
          const w = prodImg.width * scale;
          const h = prodImg.height * scale;
          ctx.drawImage(prodImg, 70 + (420 - w) / 2, 200 + (420 - h) / 2, w, h);
          ctx.restore();
        }

        // Main Title
        ctx.textAlign = 'right';
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 58px Arial, sans-serif';
        const titleMaxW = prodImg && (i === 0 || i === 1) ? 490 : 920;
        const titleLines = wrapText(ctx, s.title, titleMaxW);
        let y = prodImg && (i === 0 || i === 1) ? 335 : 370;
        for (const line of titleLines.slice(0, 3)) {
          ctx.fillText(line, 1010, y);
          y += 74;
        }

        // Body Copy
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '32px Arial, sans-serif';
        const bodyLines = wrapText(ctx, s.body, 920);
        let by = Math.max(y + 40, prodImg && (i === 0 || i === 1) ? 700 : 620);
        for (const line of bodyLines.slice(0, 4)) {
          ctx.fillText(line, 1010, by);
          by += 48;
        }

        // Footer bar
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fillRect(38, 925, 1004, 118);
        ctx.fillStyle = '#10b981';
        ctx.font = 'bold 30px Arial, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(`${db.settings.companyNameAr} • ${db.settings.phone}`, 1010, 978);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '22px Arial, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`DEV: ${db.settings.developerName} ${db.settings.developerHandle}`, 70, 1012);
        ctx.textAlign = 'right';
        ctx.fillText('توصيل مجاني داخل بغداد • ضمان وفحص قبل التسليم', 1010, 1015);

        urls.push(canvas.toDataURL('image/png'));
      }
      setCarouselPreviews(urls);
      onNotify(`تم توليد ${urls.length} شرائح كاروسيل بدقة 1080×1080!`);
    } finally {
      setIsRenderingCarousel(false);
    }
  };

  const downloadAllSlides = () => {
    carouselPreviews.forEach((url, idx) => {
      setTimeout(() => {
        downloadDataUrl(url, `jannah-carousel-slide-${idx + 1}.png`);
      }, idx * 250);
    });
    onNotify('جاري تنزيل جميع شرائح الكاروسيل PNG.');
  };

  const renderCollage = async () => {
    const items = collageSelectedIds
      .map((id) => db.productLibrary.find((p) => p.id === id))
      .filter(Boolean) as ProductMediaItem[];
    const list = (items.length > 0 ? items : db.productLibrary).slice(0, collageLayout);
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 1200;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#070b14';
    ctx.fillRect(0, 0, 1200, 1200);

    // Header
    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 46px Arial, sans-serif';
    ctx.fillText(collageTitle, 1140, 92);
    ctx.fillStyle = '#38bdf8';
    ctx.font = '24px Arial, sans-serif';
    ctx.fillText(`${db.settings.companyNameAr} • ${db.settings.phone} • توصيل مجاني داخل بغداد`, 1140, 134);

    try {
      const logo = await loadImg(db.settings.logoUrl || STUDIO_ASSETS.logoOfficial);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(56, 48, 92, 92, 16);
      ctx.fill();
      ctx.drawImage(logo, 60, 52, 84, 84);
    } catch {
      // ignore
    }

    const cols = collageLayout === 2 ? 2 : collageLayout === 4 ? 2 : 3;
    const rows = Math.ceil(collageLayout / cols);
    const padX = 52;
    const topY = 178;
    const gridW = 1200 - padX * 2;
    const gridH = 900;
    const gap = 22;
    const cellW = (gridW - gap * (cols - 1)) / cols;
    const cellH = (gridH - gap * (rows - 1)) / rows;

    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      const r = Math.floor(i / cols);
      const c = i % cols;
      const x = padX + c * (cellW + gap);
      const y = topY + r * (cellH + gap);

      ctx.fillStyle = '#111827';
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x, y, cellW, cellH, 20);
      ctx.fill();
      ctx.stroke();

      // White photo container
      const imgAreaH = cellH - 108;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(x + 14, y + 14, cellW - 28, imgAreaH, 14);
      ctx.fill();
      try {
        const img = await loadImg(p.imageUrl);
        const s = Math.min((cellW - 44) / img.width, (imgAreaH - 16) / img.height);
        const iw = img.width * s;
        const ih = img.height * s;
        ctx.drawImage(img, x + 14 + (cellW - 28 - iw) / 2, y + 14 + (imgAreaH - ih) / 2, iw, ih);
      } catch {
        // ignore missing image
      }

      ctx.textAlign = 'right';
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 23px Arial, sans-serif';
      ctx.fillText(p.nameAr.slice(0, 26), x + cellW - 18, y + cellH - 52);
      ctx.fillStyle = '#10b981';
      ctx.font = '18px Arial, sans-serif';
      ctx.fillText(p.brand || 'أصلي 100%', x + cellW - 18, y + cellH - 22);
    }

    // Footer
    ctx.textAlign = 'center';
    ctx.fillStyle = '#94a3b8';
    ctx.font = '21px Arial, sans-serif';
    ctx.fillText(
      `بغداد - سيد سلطان علي (فرعين) | الكرغولية - السايد الواحد • المطور: ${db.settings.developerName} ${db.settings.developerHandle}`,
      600,
      1148
    );

    const out = canvas.toDataURL('image/png');
    setCollagePreview(out);
    onNotify('تم إنشاء كولاج المنتجات بنجاح!');
  };

  // Render mobile photo enhancer preview
  useEffect(() => {
    if (tab !== 'enhance' || !enhanceCanvasRef.current || !enhanceSrc) return;
    const canvas = enhanceCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cancelled = false;
    (async () => {
      try {
        const img = await loadImg(enhanceSrc);
        if (cancelled) return;
        const size = 900;
        canvas.width = size;
        canvas.height = size;

        // Clean studio backdrop
        const bg = ctx.createRadialGradient(size / 2, size * 0.42, 80, size / 2, size / 2, size * 0.72);
        bg.addColorStop(0, '#ffffff');
        bg.addColorStop(0.7, '#eef2f7');
        bg.addColorStop(1, '#dce3ee');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, size, size);

        // Soft studio floor shadow
        if (studioShadow) {
          ctx.save();
          const sh = ctx.createRadialGradient(size / 2, size * 0.78, 10, size / 2, size * 0.78, 280);
          sh.addColorStop(0, 'rgba(15, 23, 42, 0.28)');
          sh.addColorStop(1, 'rgba(15, 23, 42, 0)');
          ctx.fillStyle = sh;
          ctx.beginPath();
          ctx.ellipse(size / 2, size * 0.78, 290, 48, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        const scale = Math.min((size - 160) / img.width, (size - 210) / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        const dx = (size - w) / 2;
        const dy = (size - h) / 2 - 20;

        ctx.save();
        ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%) sepia(${Math.max(
          0,
          warmth
        )}%)`;
        ctx.drawImage(img, dx, dy, w, h);
        ctx.restore();

        if (addCleanFrame) {
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.14)';
          ctx.lineWidth = 4;
          ctx.strokeRect(20, 20, size - 40, size - 40);
        }

        if (addLogoStamp) {
          try {
            const logo = await loadImg(db.settings.logoUrl || STUDIO_ASSETS.logoOfficial);
            ctx.drawImage(logo, 36, 36, 78, 78);
          } catch {
            // ignore
          }
          ctx.direction = 'rtl';
          ctx.textAlign = 'right';
          ctx.fillStyle = '#0f172a';
          ctx.font = 'bold 26px Arial, sans-serif';
          ctx.fillText(db.settings.companyNameAr, size - 40, size - 62);
          ctx.fillStyle = '#059669';
          ctx.font = 'bold 22px Arial, sans-serif';
          ctx.fillText(db.settings.phone, size - 40, size - 32);
        }
      } catch {
        // ignore load failure
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [tab, enhanceSrc, brightness, contrast, saturation, warmth, studioShadow, addCleanFrame, addLogoStamp, db.settings]);

  const handleUploadPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setEnhanceSrc(reader.result);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="studio-panel p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
        <div>
          <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold mb-1">
            <Layers className="w-4 h-4" />
            <span>استوديو التصميم المتقدم — بدون مفتاح • يعمل 100% محلياً</span>
          </div>
          <h2 className="text-xl font-black text-white">
            كاروسيل 5 شرائح • كولاج منتجات • لوحة عرض + QR • مُحسّن صور الموبايل
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'carousel', label: 'كاروسيل 5 شرائح', icon: Layers },
              { id: 'collage', label: 'كولاج 2/4/6 منتجات', icon: LayoutGrid },
              { id: 'stand', label: 'لوحة المحل وملصق QR', icon: QrCode },
              { id: 'enhance', label: 'مُحسّن صور الموبايل', icon: SunMedium },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition border ${
                  tab === t.id
                    ? 'bg-blue-600 border-blue-500 text-white'
                    : 'bg-slate-900/70 border-slate-700/70 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Product Selector Bar */}
      {(tab === 'carousel' || tab === 'stand' || tab === 'enhance') && (
        <div className="studio-panel p-4 flex flex-wrap items-center gap-3 no-print">
          <span className="text-xs font-bold text-slate-400">اختر منتجاً من المكتبة:</span>
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white min-w-[260px]"
          >
            {db.productLibrary.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nameAr} — {p.brand}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* TAB 1: CAROUSEL */}
      {tab === 'carousel' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <div className="xl:col-span-5 studio-panel p-5 space-y-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-400" />
              نصوص الشرائح الخمس (1080×1080 انستا وفيسبوك)
            </h3>
            {slides.map((s, idx) => (
              <div key={idx} className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-400">
                  <span>شريحة {idx + 1}</span>
                  <input
                    type="color"
                    value={s.accent}
                    onChange={(e) => {
                      const next = [...slides];
                      next[idx] = { ...s, accent: e.target.value };
                      setSlides(next);
                    }}
                    className="w-6 h-5 bg-transparent border-0 cursor-pointer"
                  />
                </div>
                <input
                  value={s.tag}
                  onChange={(e) => {
                    const next = [...slides];
                    next[idx] = { ...s, tag: e.target.value };
                    setSlides(next);
                  }}
                  placeholder="وسم الشريحة"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                />
                <input
                  value={s.title}
                  onChange={(e) => {
                    const next = [...slides];
                    next[idx] = { ...s, title: e.target.value };
                    setSlides(next);
                  }}
                  placeholder="العنوان الرئيسي"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white font-bold"
                />
                <textarea
                  rows={2}
                  value={s.body}
                  onChange={(e) => {
                    const next = [...slides];
                    next[idx] = { ...s, body: e.target.value };
                    setSlides(next);
                  }}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
                />
              </div>
            ))}
            <button
              onClick={renderCarouselSlides}
              disabled={isRenderingCarousel}
              className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold flex items-center justify-center gap-2 transition"
            >
              <Wand2 className="w-4 h-4" />
              {isRenderingCarousel ? 'جاري توليد الشرائح...' : 'توليد شرائح الكاروسيل الـ 5 (PNG)'}
            </button>
          </div>

          <div className="xl:col-span-7 studio-panel p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">معاينة الشرائح المولّدة</h3>
              {carouselPreviews.length > 0 && (
                <button
                  onClick={downloadAllSlides}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  تنزيل الـ 5 شرائح PNG
                </button>
              )}
            </div>
            {carouselPreviews.length === 0 ? (
              <div className="h-[420px] rounded-2xl border border-dashed border-slate-700 flex flex-col items-center justify-center text-slate-400 text-sm gap-2">
                <Layers className="w-10 h-10 opacity-40" />
                <span>اضغط «توليد شرائح الكاروسيل» لصنع 5 صور احترافية جاهزة للنشر</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {carouselPreviews.map((url, idx) => (
                  <div key={idx} className="rounded-xl overflow-hidden border border-slate-700 bg-slate-950">
                    <img src={url} alt={`Slide ${idx + 1}`} className="w-full aspect-square object-cover" />
                    <button
                      onClick={() => downloadDataUrl(url, `jannah-slide-${idx + 1}.png`)}
                      className="w-full py-2 text-[11px] font-bold text-emerald-400 hover:bg-slate-900 flex items-center justify-center gap-1"
                    >
                      <Download className="w-3 h-3" />
                      تنزيل شريحة {idx + 1}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: COLLAGE */}
      {tab === 'collage' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <div className="xl:col-span-5 studio-panel p-5 space-y-4">
            <h3 className="text-sm font-bold text-white">إعدادات كولاج المنتجات</h3>
            <input
              value={collageTitle}
              onChange={(e) => setCollageTitle(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
            />
            <div className="flex gap-2">
              {([2, 4, 6] as const).map((n) => (
                <button
                  key={n}
                  onClick={() => {
                    setCollageLayout(n);
                    setCollageSelectedIds((prev) => prev.slice(0, n));
                  }}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold border ${
                    collageLayout === n
                      ? 'bg-blue-600 border-blue-500 text-white'
                      : 'bg-slate-900 border-slate-700 text-slate-300'
                  }`}
                >
                  {n} منتجات
                </button>
              ))}
            </div>
            <div className="max-h-[340px] overflow-y-auto space-y-2 pr-1">
              {db.productLibrary.map((p) => {
                const active = collageSelectedIds.includes(p.id);
                return (
                  <button
                    key={p.id}
                    onClick={() => toggleCollageProduct(p.id)}
                    className={`w-full p-2.5 rounded-xl border text-right flex items-center gap-3 transition ${
                      active
                        ? 'bg-blue-600/20 border-blue-500 text-white'
                        : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <img src={p.imageUrl} alt={p.nameAr} className="w-11 h-11 rounded-lg bg-white object-contain p-0.5" />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold truncate">{p.nameAr}</div>
                      <div className="text-[11px] text-slate-400">{p.brand}</div>
                    </div>
                    {active && <Check className="w-4 h-4 text-emerald-400 shrink-0" />}
                  </button>
                );
              })}
            </div>
            <button
              onClick={renderCollage}
              className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold flex items-center justify-center gap-2"
            >
              <LayoutGrid className="w-4 h-4" />
              توليد الكولاج الآن (1200×1200)
            </button>
          </div>
          <div className="xl:col-span-7 studio-panel p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">معاينة الكولاج</h3>
              {collagePreview && (
                <button
                  onClick={() => downloadDataUrl(collagePreview, 'jannah-product-collage.png')}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  تنزيل PNG
                </button>
              )}
            </div>
            {collagePreview ? (
              <img src={collagePreview} alt="Collage" className="w-full max-w-[540px] mx-auto rounded-2xl border border-slate-700" />
            ) : (
              <div className="h-[420px] rounded-2xl border border-dashed border-slate-700 flex items-center justify-center text-slate-400 text-sm">
                اختر {collageLayout} منتجات واضغط «توليد الكولاج الآن»
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: STAND CARD & QR STICKER */}
      {tab === 'stand' && selectedProduct && (
        <div className="space-y-4">
          <div className="studio-panel p-4 flex flex-wrap items-end gap-3 no-print">
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">السعر / العبارة</label>
              <input
                value={standPrice}
                onChange={(e) => setStandPrice(e.target.value)}
                className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">سطر الضمان</label>
              <input
                value={standWarranty}
                onChange={(e) => setStandWarranty(e.target.value)}
                className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white min-w-[240px]"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">المقاس</label>
              <div className="flex gap-2">
                {(['A4', 'A5'] as const).map((sz) => (
                  <button
                    key={sz}
                    onClick={() => setStandSize(sz)}
                    className={`px-3 py-2 rounded-xl text-xs font-bold border ${
                      standSize === sz
                        ? 'bg-blue-600 border-blue-500 text-white'
                        : 'bg-slate-900 border-slate-700 text-slate-300'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
            <button
              onClick={() => window.print()}
              className="mr-auto px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <Printer className="w-4 h-4" />
              طباعة لوحة العرض + ملصق QR
            </button>
          </div>

          <div
            className={`print-sheet bg-white text-slate-900 rounded-2xl shadow-xl mx-auto p-8 border border-slate-200 ${
              standSize === 'A5' ? 'max-w-[560px]' : 'max-w-[780px]'
            }`}
          >
            <div className="flex items-center justify-between border-b-2 border-blue-900 pb-4">
              <div className="flex items-center gap-3">
                <img
                  src={db.settings.logoUrl || STUDIO_ASSETS.logoOfficial}
                  alt="Logo"
                  className="w-16 h-16 object-contain"
                />
                <div>
                  <h3 className="text-xl font-black text-blue-950">{db.settings.companyNameAr}</h3>
                  <p className="text-xs text-slate-600 font-semibold">{db.settings.companyNameEn}</p>
                </div>
              </div>
              <div className="text-left">
                <div className="text-xs text-slate-500">للطلب والاستفسار</div>
                <div className="text-lg font-black text-emerald-700 font-mono-tech">{db.settings.phone}</div>
              </div>
            </div>

            <div className="my-6 text-center space-y-3">
              <div className="inline-block px-4 py-1 rounded-full bg-blue-950 text-white text-xs font-bold">
                {selectedProduct.brand || 'وكالة أصلية'}
              </div>
              <h2 className="text-2xl font-black text-slate-900">{selectedProduct.nameAr}</h2>
              <p className="text-sm text-slate-500 font-semibold">{selectedProduct.nameEn}</p>
              <div className="mx-auto max-w-[420px] h-[240px] flex items-center justify-center rounded-2xl border border-slate-200 p-4 bg-slate-50">
                <img
                  src={selectedProduct.imageUrl}
                  alt={selectedProduct.nameAr}
                  className="max-h-full max-w-full object-contain"
                />
              </div>
              <div className="p-3 rounded-xl bg-slate-100 text-xs text-slate-700 leading-relaxed">
                {selectedProduct.specs}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 items-center border-t-2 border-slate-200 pt-4">
              <div className="col-span-2 space-y-1.5">
                <div className="text-2xl font-black text-blue-900">{standPrice}</div>
                <div className="text-xs font-bold text-emerald-700">{standWarranty}</div>
                <div className="text-[11px] text-slate-600">توصيل مجاني داخل بغداد • الفروع: سيد سلطان علي (فرعين) والكرغولية</div>
                <div className="text-[10px] text-slate-400">
                  تطوير: {db.settings.developerName} {db.settings.developerHandle}
                </div>
              </div>
              <div className="text-center">
                {qrDataUrl && (
                  <img src={qrDataUrl} alt="WhatsApp QR" className="w-24 h-24 mx-auto border border-slate-300 rounded-lg p-1" />
                )}
                <div className="text-[10px] font-bold text-slate-600 mt-1">امسح للواتساب</div>
              </div>
            </div>
          </div>

          {/* Carton QR + Barcode Sticker Preview */}
          <div className="print-sheet max-w-[420px] mx-auto bg-white text-slate-900 rounded-xl p-4 border-2 border-dashed border-slate-400 flex items-center gap-3 print-break-inside-avoid">
            {qrDataUrl && <img src={qrDataUrl} alt="QR" className="w-20 h-20 shrink-0" />}
            <div className="flex-1 min-w-0 space-y-1">
              <div className="text-[10px] font-bold text-blue-900">ملصق كارتون • {db.settings.companyNameAr}</div>
              <div className="text-xs font-black truncate">{selectedProduct.nameAr}</div>
              <div className="text-[10px] text-slate-600">{selectedProduct.brand}</div>
              <svg viewBox="0 0 180 28" className="w-full h-7 bg-white" aria-label="Barcode">
                {Array.from({ length: 36 }).map((_, i) => {
                  const code = (selectedProduct.id.charCodeAt(i % selectedProduct.id.length) + i * 7) % 10;
                  const w = code > 6 ? 3.4 : code > 3 ? 2 : 1.1;
                  return <rect key={i} x={i * 5} y={1} width={w} height={22} fill="#0f172a" />;
                })}
              </svg>
              <div className="flex items-center justify-between text-[10px] font-bold">
                <span className="font-mono-tech text-slate-500">JHC-{selectedProduct.id.slice(-6).toUpperCase()}</span>
                <span className="font-mono-tech text-emerald-700">{db.settings.phone}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: MOBILE PHOTO ENHANCER */}
      {tab === 'enhance' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <div className="xl:col-span-5 studio-panel p-5 space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <SunMedium className="w-4 h-4 text-amber-400" />
              مُحسّن إضاءة وظل صور الموبايل
            </h3>
            <label className="block w-full py-3 rounded-xl bg-slate-900 border border-dashed border-slate-600 text-center text-xs text-slate-300 cursor-pointer hover:border-blue-500">
              <ImageIcon className="w-4 h-4 inline ml-1.5" />
              ارفع صورة من الموبايل أو الكاميرا
              <input type="file" accept="image/*" onChange={handleUploadPhoto} className="hidden" />
            </label>
            {[
              { label: 'السطوع', val: brightness, set: setBrightness, min: 70, max: 160 },
              { label: 'التباين', val: contrast, set: setContrast, min: 70, max: 160 },
              { label: 'تشبّع الألوان', val: saturation, set: setSaturation, min: 50, max: 170 },
              { label: 'دفء الصورة', val: warmth, set: setWarmth, min: 0, max: 40 },
            ].map((sl) => (
              <div key={sl.label}>
                <div className="flex justify-between text-xs text-slate-300 mb-1">
                  <span>{sl.label}</span>
                  <span className="font-mono-tech text-blue-400">{sl.val}%</span>
                </div>
                <input
                  type="range"
                  min={sl.min}
                  max={sl.max}
                  value={sl.val}
                  onChange={(e) => sl.set(Number(e.target.value))}
                  className="w-full accent-blue-500"
                />
              </div>
            ))}
            <div className="space-y-2 text-xs text-slate-300">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={studioShadow} onChange={(e) => setStudioShadow(e.target.checked)} />
                إضافة ظل أرضي استوديو ناعم
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={addCleanFrame} onChange={(e) => setAddCleanFrame(e.target.checked)} />
                إطار أبيض/رمادي أنيق
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={addLogoStamp} onChange={(e) => setAddLogoStamp(e.target.checked)} />
                ختم شعار ورقم شركة جنة الحارث
              </label>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setBrightness(112);
                  setContrast(118);
                  setSaturation(112);
                  setWarmth(0);
                  setStudioShadow(true);
                  setAddCleanFrame(true);
                  setAddLogoStamp(true);
                }}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center justify-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                ضبط تلقائي
              </button>
              <button
                onClick={() => {
                  if (!enhanceCanvasRef.current) return;
                  downloadDataUrl(enhanceCanvasRef.current.toDataURL('image/png'), 'jannah-enhanced-product.png');
                  onNotify('تم تنزيل الصورة المُحسّنة بدقة 900×900 PNG!');
                }}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white flex items-center justify-center gap-1"
              >
                <Download className="w-3.5 h-3.5" />
                تنزيل PNG
              </button>
            </div>
          </div>
          <div className="xl:col-span-7 studio-panel p-5 flex items-center justify-center">
            <canvas
              ref={enhanceCanvasRef}
              className="w-full max-w-[480px] aspect-square rounded-2xl border border-slate-700 bg-white"
            />
          </div>
        </div>
      )}
    </div>
  );
};
