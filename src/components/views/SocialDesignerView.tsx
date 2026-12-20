import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CalendarPlus,
  Download,
  Film,
  Palette,
  Upload,
} from 'lucide-react';
import {
  DEVELOPER_CREDIT,
  findBrandLogoUrl,
  OFFICIAL_BRAND_LOGOS,
  STUDIO_ASSETS,
} from '../../data/studioDefaults';
import type { SocialScheduledPost, StudioDatabase } from '../../types/studio';

interface Props {
  db: StudioDatabase;
  onUpdateDb: (updater: (prev: StudioDatabase) => StudioDatabase) => void;
  onSendImageToEditor: (dataUrl: string, title: string, subtitle?: string) => void;
  onNotify: (text: string, type?: 'success' | 'error' | 'info') => void;
}

type FormatId = 'post' | 'story' | 'cover' | 'whatsapp';
type ThemeId = 'royal-blue' | 'emerald-dark' | 'clean-white' | 'fire-red';

const FORMATS: { id: FormatId; label: string; w: number; h: number }[] = [
  { id: 'post', label: 'بوست 1:1 (1080×1080)', w: 1080, h: 1080 },
  { id: 'story', label: 'ستوري/ريلز 9:16 (1080×1920)', w: 1080, h: 1920 },
  { id: 'cover', label: 'غلاف فيسبوك (1640×624)', w: 1640, h: 624 },
  { id: 'whatsapp', label: 'حالة واتساب (1080×1920)', w: 1080, h: 1920 },
];

const THEMES: { id: ThemeId; label: string; bg1: string; bg2: string; text: string; accent: string; subText: string }[] = [
  { id: 'royal-blue', label: 'أزرق ملكي', bg1: '#071636', bg2: '#0c4a6e', text: '#ffffff', accent: '#10b981', subText: '#cbd5e1' },
  { id: 'emerald-dark', label: 'زمردي داكن', bg1: '#022c22', bg2: '#0f172a', text: '#ffffff', accent: '#38bdf8', subText: '#d1fae5' },
  { id: 'clean-white', label: 'أبيض نظيف', bg1: '#f8fafc', bg2: '#e2e8f0', text: '#0f172a', accent: '#1d4ed8', subText: '#334155' },
  { id: 'fire-red', label: 'أحمر الحريق', bg1: '#450a0a', bg2: '#0f172a', text: '#ffffff', accent: '#f59e0b', subText: '#fecaca' },
];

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

function drawRoundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function SocialDesignerView({ db, onUpdateDb, onSendImageToEditor, onNotify }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [formatId, setFormatId] = useState<FormatId>('post');
  const [themeId, setThemeId] = useState<ThemeId>('royal-blue');
  const [selectedProductId, setSelectedProductId] = useState<string>(db.productLibrary[0]?.id || '');
  const [customImage, setCustomImage] = useState<string>('');
  const [brandLogoUrl, setBrandLogoUrl] = useState<string>(
    db.productLibrary[0]?.brandLogoUrl || STUDIO_ASSETS.logoOfficial,
  );
  const [headline, setHeadline] = useState(db.productLibrary[0]?.nameAr || 'مضخات صناعية أصلية');
  const [subline, setSubline] = useState(
    db.productLibrary[0]?.specs || 'فحص وتشغيل مضمون قبل التسليم · وكالات معتمدة',
  );
  const [badgeText, setBadgeText] = useState('توصيل مجاني داخل بغداد');
  const [showAllBrands, setShowAllBrands] = useState(true);
  const [showDevTag, setShowDevTag] = useState(false);

  const activeFormat = FORMATS.find((f) => f.id === formatId) || FORMATS[0];
  const activeTheme = THEMES.find((t) => t.id === themeId) || THEMES[0];
  const activeProduct = db.productLibrary.find((p) => p.id === selectedProductId);
  const productImageSrc = customImage || activeProduct?.imageUrl || STUDIO_ASSETS.banner;

  const handleSelectProduct = (id: string) => {
    setSelectedProductId(id);
    setCustomImage('');
    const found = db.productLibrary.find((p) => p.id === id);
    if (found) {
      setHeadline(found.nameAr);
      setSubline(found.specs || found.suggestedSubtitle || found.brand);
      setBrandLogoUrl(found.brandLogoUrl || findBrandLogoUrl(found.brand) || STUDIO_ASSETS.logoOfficial);
    }
  };

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setCustomImage(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const renderDesign = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { w, h } = activeFormat;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background Gradient
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, activeTheme.bg1);
    grad.addColorStop(1, activeTheme.bg2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle Geometric Studio Glow
    ctx.save();
    ctx.globalAlpha = themeId === 'clean-white' ? 0.08 : 0.22;
    const glow = ctx.createRadialGradient(w * 0.2, h * 0.15, 20, w * 0.2, h * 0.15, Math.max(w, h) * 0.65);
    glow.addColorStop(0, activeTheme.accent);
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    const [prodImg, mainLogo, selBrandImg, ...allBrandImgs] = await Promise.all([
      loadImg(productImageSrc),
      loadImg(STUDIO_ASSETS.logoOfficial),
      loadImg(brandLogoUrl),
      ...(showAllBrands ? OFFICIAL_BRAND_LOGOS.map((b) => loadImg(b.url)) : []),
    ]);

    const isWide = w > h * 1.4;
    ctx.direction = 'rtl';

    if (isWide) {
      // Facebook Cover layout
      if (prodImg) {
        ctx.save();
        drawRoundedRect(ctx, 56, 62, 560, h - 124, 30);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.clip();
        const scale = Math.min(520 / prodImg.width, (h - 164) / prodImg.height);
        const dw = prodImg.width * scale;
        const dh = prodImg.height * scale;
        ctx.drawImage(prodImg, 56 + (560 - dw) / 2, 62 + (h - 124 - dh) / 2, dw, dh);
        ctx.restore();
      }
      if (mainLogo) {
        ctx.save();
        drawRoundedRect(ctx, w - 166, 56, 110, 110, 20);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.drawImage(mainLogo, w - 156, 66, 90, 90);
        ctx.restore();
      }
      ctx.fillStyle = activeTheme.text;
      ctx.textAlign = 'right';
      ctx.font = '900 58px Cairo, sans-serif';
      ctx.fillText(db.settings.companyNameAr, w - 190, 112, 740);
      ctx.fillStyle = activeTheme.accent;
      ctx.font = '700 24px Cairo, sans-serif';
      ctx.fillText(db.settings.companyNameEn, w - 190, 150, 740);

      ctx.fillStyle = activeTheme.text;
      ctx.font = '900 46px Cairo, sans-serif';
      ctx.fillText(headline, w - 58, 280, 900);
      ctx.fillStyle = activeTheme.subText;
      ctx.font = '600 26px Cairo, sans-serif';
      ctx.fillText(subline, w - 58, 336, 900);

      if (badgeText) {
        ctx.save();
        drawRoundedRect(ctx, w - 470, 386, 412, 58, 29);
        ctx.fillStyle = activeTheme.accent;
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.font = '800 24px Cairo, sans-serif';
        ctx.fillText(badgeText, w - 264, 424, 380);
        ctx.restore();
      }

      if (showAllBrands) {
        const startX = 656;
        const gap = 14;
        const boxW = 92;
        const boxH = 52;
        allBrandImgs.forEach((bImg, i) => {
          if (!bImg) return;
          const bx = startX + i * (boxW + gap);
          ctx.save();
          drawRoundedRect(ctx, bx, h - 114, boxW, boxH, 10);
          ctx.fillStyle = '#ffffff';
          ctx.fill();
          ctx.drawImage(bImg, bx + 6, h - 108, boxW - 12, boxH - 12);
          ctx.restore();
        });
      }

      ctx.fillStyle = activeTheme.text;
      ctx.textAlign = 'right';
      ctx.font = '900 32px Cairo, sans-serif';
      ctx.fillText(`📞 ${db.settings.phone}`, w - 58, h - 76, 360);
    } else {
      // Square (1:1) or Vertical (9:16) layout
      const pad = 64;
      const isTall = h > w * 1.2;

      // Top Brand Header
      if (mainLogo) {
        ctx.save();
        drawRoundedRect(ctx, w - pad - 112, pad, 112, 112, 22);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.drawImage(mainLogo, w - pad - 102, pad + 10, 92, 92);
        ctx.restore();
      }
      if (selBrandImg && brandLogoUrl !== STUDIO_ASSETS.logoOfficial) {
        ctx.save();
        drawRoundedRect(ctx, pad, pad + 14, 150, 84, 16);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.drawImage(selBrandImg, pad + 10, pad + 22, 130, 68);
        ctx.restore();
      }

      ctx.textAlign = 'right';
      ctx.fillStyle = activeTheme.text;
      ctx.font = '900 44px Cairo, sans-serif';
      ctx.fillText(db.settings.companyNameAr, w - pad - 134, pad + 54, w - 360);
      ctx.fillStyle = activeTheme.accent;
      ctx.font = '800 22px Cairo, sans-serif';
      ctx.fillText(db.settings.companyNameEn, w - pad - 134, pad + 92, w - 360);

      // Center Product Frame
      const imgBoxY = pad + 152;
      const imgBoxH = isTall ? 920 : 470;
      ctx.save();
      drawRoundedRect(ctx, pad, imgBoxY, w - pad * 2, imgBoxH, 36);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.shadowColor = 'rgba(0,0,0,0.28)';
      ctx.shadowBlur = 32;
      ctx.clip();
      if (prodImg) {
        const s = Math.min((w - pad * 2 - 48) / prodImg.width, (imgBoxH - 48) / prodImg.height);
        const dw = prodImg.width * s;
        const dh = prodImg.height * s;
        ctx.drawImage(prodImg, pad + (w - pad * 2 - dw) / 2, imgBoxY + (imgBoxH - dh) / 2, dw, dh);
      }
      ctx.restore();

      // Promo Badge floating on image
      if (badgeText) {
        ctx.save();
        const bw = 430;
        drawRoundedRect(ctx, w - pad - bw - 24, imgBoxY + 24, bw, 62, 31);
        ctx.fillStyle = activeTheme.accent;
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.font = '800 26px Cairo, sans-serif';
        ctx.fillText(badgeText, w - pad - bw / 2 - 24, imgBoxY + 64, bw - 32);
        ctx.restore();
      }

      // Headline & Subline
      let textY = imgBoxY + imgBoxH + (isTall ? 98 : 76);
      ctx.textAlign = 'center';
      ctx.fillStyle = activeTheme.text;
      ctx.font = isTall ? '900 62px Cairo, sans-serif' : '900 50px Cairo, sans-serif';
      ctx.fillText(headline, w / 2, textY, w - pad * 2);

      textY += isTall ? 68 : 54;
      ctx.fillStyle = activeTheme.subText;
      ctx.font = isTall ? '600 32px Cairo, sans-serif' : '600 26px Cairo, sans-serif';
      ctx.fillText(subline, w / 2, textY, w - pad * 2);

      // Branches pill strip for tall story
      if (isTall) {
        textY += 68;
        ctx.fillStyle = activeTheme.accent;
        ctx.font = '800 24px Cairo, sans-serif';
        ctx.fillText('سيد سلطان علي (فرعين) · الكرغولية السايد الواحد', w / 2, textY, w - pad * 2);
      }

      // Official Brands Strip
      const stripY = isTall ? h - 290 : h - 184;
      if (showAllBrands) {
        const count = allBrandImgs.length;
        const gap = 14;
        const bw = (w - pad * 2 - gap * (count - 1)) / count;
        const bh = isTall ? 84 : 62;
        allBrandImgs.forEach((bImg, i) => {
          if (!bImg) return;
          const bx = pad + i * (bw + gap);
          ctx.save();
          drawRoundedRect(ctx, bx, stripY, bw, bh, 14);
          ctx.fillStyle = '#ffffff';
          ctx.fill();
          ctx.drawImage(bImg, bx + 8, stripY + 8, bw - 16, bh - 16);
          ctx.restore();
        });
      }

      // Bottom Contact Bar
      const barY = h - (isTall ? 156 : 102);
      ctx.save();
      drawRoundedRect(ctx, pad, barY, w - pad * 2, isTall ? 92 : 68, 22);
      ctx.fillStyle = themeId === 'clean-white' ? '#0f172a' : 'rgba(255,255,255,0.12)';
      ctx.fill();
      ctx.restore();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.font = isTall ? '900 36px Cairo, sans-serif' : '900 28px Cairo, sans-serif';
      ctx.fillText(`للطلب والاستفسار: ${db.settings.phone}  |  توصيل مجاني داخل بغداد`, w / 2, barY + (isTall ? 58 : 44), w - pad * 2 - 24);
    }

    if (showDevTag) {
      ctx.save();
      ctx.direction = 'ltr';
      ctx.textAlign = 'left';
      ctx.globalAlpha = 0.7;
      ctx.fillStyle = activeTheme.subText;
      ctx.font = '700 18px monospace';
      ctx.fillText(`DEV: ${DEVELOPER_CREDIT.name} ${DEVELOPER_CREDIT.handle}`, 28, h - 20);
      ctx.restore();
    }
  }, [activeFormat, activeTheme, badgeText, brandLogoUrl, db.settings.companyNameAr, db.settings.companyNameEn, db.settings.phone, headline, productImageSrc, showAllBrands, showDevTag, subline, themeId]);

  useEffect(() => {
    void renderDesign();
  }, [renderDesign]);

  const handleExportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `jannah-${formatId}-${Date.now()}.png`;
    a.click();
    onNotify('تم تنزيل التصميم بدقة عالية PNG!', 'success');
  };

  const handleSaveToSocial = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    const platform = formatId === 'cover' ? 'facebook' : formatId === 'story' ? 'instagram' : 'facebook';
    const post: SocialScheduledPost = {
      id: `soc-${Date.now()}`,
      platform,
      title: headline,
      caption: `${headline}\n${subline}\n${badgeText}\n📞 ${db.settings.phone}`,
      hashtags: '#جنة_الحارث #مضخات #بغداد #منظومات_حريق #توصيل_مجاني',
      scheduledAt: new Date(Date.now() + 3600 * 1000).toISOString().slice(0, 16),
      bestTimeReason: 'مصمم جاهز من Social Designer',
      mediaDataUrl: dataUrl,
      mediaType: 'image',
      status: 'scheduled',
      createdAt: new Date().toISOString(),
    };
    onUpdateDb((prev) => ({ ...prev, socialPosts: [post, ...prev.socialPosts] }));
    onNotify('تم حفظ التصميم داخل تقويم السوشيال ميديا!', 'success');
  };

  const handleSendToEditor = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    onSendImageToEditor(canvas.toDataURL('image/png'), headline, badgeText || subline);
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[400px_1fr]">
      {/* Designer Controls */}
      <div className="studio-panel rounded-2xl p-5 space-y-4 h-fit">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-emerald-600 text-white shadow-lg">
            <Palette className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-black text-[var(--studio-text)]">مصمم البوستات والستوري والغلاف</h2>
            <p className="text-[11px] text-[var(--studio-muted)]">تصدير فوري بهوية جنة الحارث وكل الوكالات الـ 6.</p>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-bold text-[var(--studio-muted)]">المقاس</label>
          <div className="grid grid-cols-2 gap-2">
            {FORMATS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFormatId(f.id)}
                className={`rounded-xl border px-2.5 py-2 text-[11px] font-bold transition ${
                  formatId === f.id
                    ? 'border-blue-500 bg-blue-600/20 text-blue-400'
                    : 'border-[var(--studio-border)] bg-[var(--studio-bg)] text-[var(--studio-text)]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-bold text-[var(--studio-muted)]">اختر منتجاً من المكتبة أو ارفع صورة</label>
          <div className="flex gap-2">
            <select
              value={selectedProductId}
              onChange={(e) => handleSelectProduct(e.target.value)}
              className="flex-1 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs text-[var(--studio-text)]"
            >
              {db.productLibrary.map((p) => (
                <option key={p.id} value={p.id}>{p.nameAr} — {p.brand}</option>
              ))}
            </select>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleUpload} />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-elevated)] px-3 py-2 text-xs font-bold text-[var(--studio-text)]"
              title="رفع صورة منتج"
            >
              <Upload className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-bold text-[var(--studio-muted)]">شعار الوكالة في التصميم</label>
          <div className="grid grid-cols-3 gap-2">
            {OFFICIAL_BRAND_LOGOS.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setBrandLogoUrl(b.url)}
                className={`rounded-lg bg-white p-1.5 border-2 transition ${
                  brandLogoUrl === b.url ? 'border-emerald-500 scale-[1.03]' : 'border-transparent opacity-80 hover:opacity-100'
                }`}
                title={b.labelAr}
              >
                <img src={b.url} alt={b.name} className="h-7 w-full object-contain" />
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-bold text-[var(--studio-muted)]">ثيم الألوان</label>
          <div className="grid grid-cols-2 gap-2">
            {THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setThemeId(t.id)}
                className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-[11px] font-bold transition ${
                  themeId === t.id
                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-400'
                    : 'border-[var(--studio-border)] bg-[var(--studio-bg)] text-[var(--studio-text)]'
                }`}
              >
                <span className="h-3.5 w-3.5 rounded-full border border-white/30" style={{ background: t.bg1 }} />
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2.5">
          <div>
            <label className="mb-1 block text-xs font-bold text-[var(--studio-muted)]">العنوان الرئيسي</label>
            <input
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs text-[var(--studio-text)]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[var(--studio-muted)]">الوصف المختصر</label>
            <input
              value={subline}
              onChange={(e) => setSubline(e.target.value)}
              className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs text-[var(--studio-text)]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[var(--studio-muted)]">شارة العرض (Badge)</label>
            <input
              value={badgeText}
              onChange={(e) => setBadgeText(e.target.value)}
              className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs text-[var(--studio-text)]"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-3 text-xs">
          <label className="inline-flex items-center gap-1.5 text-[var(--studio-text)]">
            <input type="checkbox" checked={showAllBrands} onChange={(e) => setShowAllBrands(e.target.checked)} />
            شريط الشعارات الـ 6
          </label>
          <label className="inline-flex items-center gap-1.5 text-[var(--studio-text)]">
            <input type="checkbox" checked={showDevTag} onChange={(e) => setShowDevTag(e.target.checked)} />
            توقيع المطور
          </label>
        </div>

        <div className="grid gap-2 pt-2">
          <button
            type="button"
            onClick={handleExportPng}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-blue-600 to-emerald-600 px-4 py-2.5 text-sm font-black text-white shadow-lg"
          >
            <Download className="h-4 w-4" />
            تصدير التصميم PNG عالي الدقة
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleSaveToSocial}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-blue-500/40 bg-blue-500/15 px-3 py-2 text-xs font-bold text-blue-400"
            >
              <CalendarPlus className="h-3.5 w-3.5" />
              حفظ بالتقويم
            </button>
            <button
              type="button"
              onClick={handleSendToEditor}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs font-bold text-emerald-400"
            >
              <Film className="h-3.5 w-3.5" />
              للمحرر كمشهد
            </button>
          </div>
        </div>
      </div>

      {/* Live Canvas Stage */}
      <div className="studio-panel rounded-2xl p-6 flex flex-col items-center justify-center gap-4 min-h-[540px]">
        <div className="text-xs font-bold text-[var(--studio-muted)]">
          معاينة مباشرة — {activeFormat.w} × {activeFormat.h} px
        </div>
        <canvas
          ref={canvasRef}
          className="max-h-[70vh] w-auto max-w-full rounded-xl border border-[var(--studio-border-strong)] shadow-2xl"
        />
      </div>
    </div>
  );
}
