import { useEffect, useRef, useState } from 'react';
import { Download, Image as ImageIcon, Loader2, Sparkles, Upload } from 'lucide-react';
import { POLLINATIONS_IMAGE_MODELS, STUDIO_ASSETS } from '../../data/studioDefaults';
import type { StudioSettings } from '../../types/studio';

interface ImageStudioUltraViewProps {
  settings: StudioSettings;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const PRESETS = [
  { id: 'catalog', label: 'Catalog 1:1', w: 1080, h: 1080 },
  { id: 'fb', label: 'Facebook / IG 4:5', w: 1080, h: 1350 },
  { id: 'story', label: 'Story / Reels 9:16', w: 1080, h: 1920 },
  { id: 'cover', label: 'Cover 16:9', w: 1920, h: 1080 },
];

export function ImageStudioUltraView({ settings, onNotify }: ImageStudioUltraViewProps) {
  const [imageUrl, setImageUrl] = useState<string>(STUDIO_ASSETS.banner);
  const [preset, setPreset] = useState(PRESETS[3]);
  const [headline, setHeadline] = useState('شركة جنة الحارث — وكالات عالمية أصلية');
  const [subline, setSubline] = useState('مضخات غاطسة · منظومات حريق · ماطورات · توصيل مجاني ببغداد');
  const [bgTheme, setBgTheme] = useState<'studio-dark' | 'clean-white' | 'royal-blue'>('studio-dark');
  const [brightness, setBrightness] = useState(104);
  const [contrast, setContrast] = useState(106);
  const [removeWhiteBg, setRemoveWhiteBg] = useState(false);
  const [showLogo, setShowLogo] = useState(true);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiImgModel, setAiImgModel] = useState<string>('flux');
  const [genLoading, setGenLoading] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = preset.w;
    const h = preset.h;
    canvas.width = w;
    canvas.height = h;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = imageUrl;

    const logo = new Image();
    logo.crossOrigin = 'anonymous';
    logo.src = settings.logoUrl;

    const draw = () => {
      if (bgTheme === 'clean-white') {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
      } else if (bgTheme === 'royal-blue') {
        const g = ctx.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, '#0B4F9E');
        g.addColorStop(1, '#071224');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      } else {
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, '#0F1B33');
        g.addColorStop(1, '#050911');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }

      ctx.fillStyle = '#10B981';
      ctx.fillRect(0, 0, w, 12);

      if (img.complete && img.naturalWidth > 0) {
        const pad = Math.min(w, h) * 0.05;
        const maxW = w - pad * 2;
        const maxH = h * 0.62;
        const ratio = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight);
        const dw = img.naturalWidth * ratio;
        const dh = img.naturalHeight * ratio;
        const dx = (w - dw) / 2;
        const dy = h * 0.1;

        ctx.save();
        ctx.filter = `brightness(${brightness}%) contrast(${contrast}%)`;
        if (removeWhiteBg) {
          const off = document.createElement('canvas');
          off.width = Math.min(900, img.naturalWidth);
          off.height = Math.round((off.width * img.naturalHeight) / img.naturalWidth);
          const octx = off.getContext('2d');
          if (octx) {
            octx.drawImage(img, 0, 0, off.width, off.height);
            const data = octx.getImageData(0, 0, off.width, off.height);
            const d = data.data;
            for (let i = 0; i < d.length; i += 4) {
              if (d[i] > 232 && d[i + 1] > 232 && d[i + 2] > 232) d[i + 3] = 0;
            }
            octx.putImageData(data, 0, 0);
            ctx.drawImage(off, dx, dy, dw, dh);
          }
        } else {
          ctx.beginPath();
          ctx.roundRect(dx, dy, dw, dh, 24);
          ctx.clip();
          ctx.drawImage(img, dx, dy, dw, dh);
        }
        ctx.restore();
      }

      ctx.textAlign = 'center';
      ctx.direction = 'rtl';
      ctx.fillStyle = bgTheme === 'clean-white' ? '#0B1B34' : '#F8FAFC';
      ctx.font = `800 ${Math.round(Math.min(w, h) * 0.05)}px Cairo, sans-serif`;
      ctx.fillText(headline, w / 2, h * 0.8);

      ctx.fillStyle = bgTheme === 'clean-white' ? '#0F8A5F' : '#34D399';
      ctx.font = `600 ${Math.round(Math.min(w, h) * 0.028)}px Cairo, sans-serif`;
      ctx.fillText(subline, w / 2, h * 0.86);

      ctx.fillStyle = '#0B4F9E';
      ctx.fillRect(0, h - Math.round(h * 0.08), w, Math.round(h * 0.08));
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 ${Math.round(Math.min(w, h) * 0.03)}px Cairo, sans-serif`;
      ctx.fillText(`${settings.companyNameAr}  ·  ${settings.phone}`, w / 2, h - Math.round(h * 0.03));

      if (showLogo && logo.complete && logo.naturalWidth > 0 && imageUrl !== STUDIO_ASSETS.banner) {
        const s = Math.round(Math.min(w, h) * 0.11);
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(w - s - 42, 42, s, s, 18);
        ctx.clip();
        ctx.drawImage(logo, w - s - 42, 42, s, s);
        ctx.restore();
      }
    };

    img.onload = draw;
    logo.onload = draw;
    draw();
  }, [bgTheme, brightness, contrast, headline, imageUrl, preset, removeWhiteBg, settings.companyNameAr, settings.logoUrl, settings.phone, showLogo, subline]);

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const r = new FileReader();
    r.onload = () => setImageUrl(String(r.result || ''));
    r.readAsDataURL(file);
  };

  const generateAiImage = async () => {
    if (!aiPrompt.trim() || genLoading) return;
    setGenLoading(true);
    try {
      const res = await fetch('/api/ai/keyless-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: aiPrompt, width: 800, height: 600, model: aiImgModel }),
      });
      const data = (await res.json()) as { imageDataUrl?: string; error?: string };
      if (!res.ok || !data.imageDataUrl) throw new Error(data.error || 'تعذر توليد الصورة.');
      setImageUrl(data.imageDataUrl);
      onNotify('تم توليد صورة بالذكاء الاصطناعي (بدون مفتاح API)!', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'فشل التوليد المجاني.', 'error');
    } finally {
      setGenLoading(false);
    }
  };

  const download = (format: 'png' | 'jpeg') => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const a = document.createElement('a');
    a.href = canvas.toDataURL(`image/${format}`, 0.94);
    a.download = `jannah_design_${preset.id}.${format === 'jpeg' ? 'jpg' : 'png'}`;
    a.click();
    onNotify(`تم تصدير التصميم بصيغة ${format.toUpperCase()}.`, 'success');
  };

  return (
    <div className="grid gap-5 lg:grid-cols-12 animate-view">
      <div className="studio-panel flex flex-col items-center gap-4 rounded-2xl p-5 lg:col-span-7">
        <div className="flex w-full items-center justify-between">
          <div className="flex items-center gap-2">
            <ImageIcon className="h-5 w-5 text-blue-400" />
            <h2 className="text-base font-bold text-[var(--studio-text)]">استوديو الصور الإعلانية — ULTRA</h2>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => download('png')} className="flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500">
              <Download className="h-3.5 w-3.5" />
              <span>PNG</span>
            </button>
            <button type="button" onClick={() => download('jpeg')} className="flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500">
              <Download className="h-3.5 w-3.5" />
              <span>JPG</span>
            </button>
          </div>
        </div>
        <div className="flex w-full items-center justify-center rounded-xl bg-[#03060C] p-3 border border-[var(--studio-border)]">
          <canvas ref={canvasRef} className="max-h-[480px] w-auto max-w-full rounded-lg shadow-2xl" />
        </div>
      </div>

      <div className="studio-panel space-y-4 rounded-2xl p-5 lg:col-span-5">
        <h3 className="text-sm font-bold text-[var(--studio-text)]">القوالب والأصول الرسمية</h3>
        <div className="grid grid-cols-3 gap-2">
          {[
            { label: 'البانر الرسمي', url: STUDIO_ASSETS.banner },
            { label: 'طرد مركزي', url: STUDIO_ASSETS.centrifugal },
            { label: 'غاطسة', url: STUDIO_ASSETS.submersible },
            { label: 'حريق', url: STUDIO_ASSETS.fireSystem },
            { label: 'ماطور', url: STUDIO_ASSETS.electricMotor },
            { label: 'الوكالات', url: STUDIO_ASSETS.brandsSheet },
          ].map((a) => (
            <button
              key={a.url}
              type="button"
              onClick={() => setImageUrl(a.url)}
              className={`rounded-lg border px-2 py-2 text-[11px] font-semibold ${
                imageUrl === a.url ? 'border-emerald-500 bg-emerald-600/20 text-emerald-300' : 'border-[var(--studio-border)] bg-[var(--studio-elevated)] text-[var(--studio-text)]'
              }`}
            >
              {a.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPreset(p)}
              className={`rounded-lg border px-2 py-2 text-xs font-medium ${
                preset.id === p.id ? 'border-blue-500 bg-blue-600/20 text-blue-300' : 'border-[var(--studio-border)] text-[var(--studio-text)]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Keyless AI Generator */}
        <div className="space-y-2 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-elevated)]/70 p-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-400">
            <Sparkles className="h-3.5 w-3.5" />
            <span>توليد صورة AI مجانية (بدون مفتاح API)</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder="مثال: industrial blue pump cinematic dark studio"
              className="flex-1 min-w-[160px] rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-2.5 py-1.5 text-xs text-[var(--studio-text)]"
              dir="ltr"
            />
            <select
              value={aiImgModel}
              onChange={(e) => setAiImgModel(e.target.value)}
              className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-2 py-1.5 text-[11px] font-bold text-[var(--studio-text)]"
            >
              {POLLINATIONS_IMAGE_MODELS.map((m) => (
                <option key={m.id} value={m.id}>{m.label}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => void generateAiImage()}
              disabled={genLoading || !aiPrompt.trim()}
              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-45"
            >
              {genLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'توليد'}
            </button>
          </div>
        </div>

        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-[var(--studio-border)] py-2.5 text-xs text-blue-400 hover:border-blue-500">
          <Upload className="h-4 w-4" />
          <span>رفع صورة منتج أصلية</span>
          <input type="file" accept="image/*" className="hidden" onChange={handleUpload} />
        </label>

        <input value={headline} onChange={(e) => setHeadline(e.target.value)} placeholder="العنوان الرئيسي" className="w-full rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs text-[var(--studio-text)]" />
        <input value={subline} onChange={(e) => setSubline(e.target.value)} placeholder="العنوان الفرعي" className="w-full rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs text-[var(--studio-text)]" />
        <select value={bgTheme} onChange={(e) => setBgTheme(e.target.value as typeof bgTheme)} className="w-full rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs text-[var(--studio-text)]">
          <option value="studio-dark">خلفية Dark Studio</option>
          <option value="royal-blue">خلفية Royal Blue</option>
          <option value="clean-white">خلفية بيضاء نظيفة</option>
        </select>

        <div className="grid grid-cols-2 gap-3 text-xs text-[var(--studio-muted)]">
          <label className="space-y-1">
            <span>السطوع {brightness}%</span>
            <input type="range" min={70} max={140} value={brightness} onChange={(e) => setBrightness(Number(e.target.value))} className="w-full accent-blue-500" />
          </label>
          <label className="space-y-1">
            <span>التباين {contrast}%</span>
            <input type="range" min={70} max={150} value={contrast} onChange={(e) => setContrast(Number(e.target.value))} className="w-full accent-emerald-500" />
          </label>
        </div>

        <label className="flex items-center justify-between text-xs text-[var(--studio-text)]">
          <span>تفريغ الخلفية البيضاء تلقائياً</span>
          <input type="checkbox" checked={removeWhiteBg} onChange={(e) => setRemoveWhiteBg(e.target.checked)} className="accent-emerald-500" />
        </label>
        <label className="flex items-center justify-between text-xs text-[var(--studio-text)]">
          <span>إظهار شعار شركة جنة الحارث</span>
          <input type="checkbox" checked={showLogo} onChange={(e) => setShowLogo(e.target.checked)} className="accent-blue-500" />
        </label>
      </div>
    </div>
  );
}
