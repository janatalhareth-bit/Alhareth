import { useEffect, useRef, useState } from 'react';
import { Box, Camera, Download, Loader2, Pause, Play, Upload } from 'lucide-react';
import { STUDIO_ASSETS } from '../../data/studioDefaults';
import type { StudioSettings } from '../../types/studio';

interface ProductVisualizerViewProps {
  settings: StudioSettings;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function ProductVisualizerView({ settings, onNotify }: ProductVisualizerViewProps) {
  const [imageUrl, setImageUrl] = useState<string>(STUDIO_ASSETS.centrifugal);
  const [productTitle, setProductTitle] = useState('مضخة طرد مركزي أصلية 100-315');
  const [specLabel, setSpecLabel] = useState('جسم معدني متين · مفحوصة بورشة جنة الحارث');
  const [backdrop, setBackdrop] = useState<'studio-dark' | 'royal-blue' | 'emerald-tech'>('studio-dark');
  const [angle, setAngle] = useState(0);
  const [autoSpin, setAutoSpin] = useState(true);
  const [lightIntensity, setLightIntensity] = useState(75);
  const [exporting, setExporting] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const logoRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = imageUrl;
    img.onload = () => {
      imgRef.current = img;
    };
  }, [imageUrl]);

  useEffect(() => {
    const logo = new Image();
    logo.crossOrigin = 'anonymous';
    logo.src = settings.logoUrl;
    logo.onload = () => {
      logoRef.current = logo;
    };
  }, [settings.logoUrl]);

  useEffect(() => {
    if (!autoSpin) return;
    let raf = 0;
    const step = () => {
      setAngle((a) => (a + 0.65) % 360);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [autoSpin]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = 960;
    const h = 720;
    canvas.width = w;
    canvas.height = h;

    // Backdrop gradient
    const bg = ctx.createRadialGradient(w / 2, h * 0.44, 60, w / 2, h / 2, 560);
    if (backdrop === 'royal-blue') {
      bg.addColorStop(0, '#1D4ED8');
      bg.addColorStop(1, '#061326');
    } else if (backdrop === 'emerald-tech') {
      bg.addColorStop(0, '#0F8A5F');
      bg.addColorStop(1, '#051412');
    } else {
      bg.addColorStop(0, '#1E2E4A');
      bg.addColorStop(1, '#050911');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // 360 Turntable platform rings
    const rad = (angle * Math.PI) / 180;
    ctx.save();
    ctx.translate(w / 2, h * 0.72);
    ctx.scale(1, 0.28);
    ctx.beginPath();
    ctx.arc(0, 0, 260, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(7, 12, 22, 0.8)';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(59, 130, 246, 0.65)';
    ctx.stroke();

    // Orbit ticks
    for (let i = 0; i < 24; i++) {
      const a = rad + (i * Math.PI) / 12;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 235, Math.sin(a) * 235);
      ctx.lineTo(Math.cos(a) * 255, Math.sin(a) * 255);
      ctx.strokeStyle = i % 6 === 0 ? '#10B981' : 'rgba(255,255,255,0.28)';
      ctx.lineWidth = i % 6 === 0 ? 5 : 2;
      ctx.stroke();
    }
    ctx.restore();

    // Sweeping rim light
    const lightX = w / 2 + Math.sin(rad) * 260;
    const rim = ctx.createRadialGradient(lightX, h * 0.25, 20, lightX, h * 0.35, 340);
    rim.addColorStop(0, `rgba(147, 197, 253, ${(lightIntensity / 100) * 0.35})`);
    rim.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rim;
    ctx.fillRect(0, 0, w, h);

    // Product image with simulated smooth 3D perspective turn (preserves original labels)
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      const scaleX = Math.max(0.28, Math.abs(Math.cos(rad * 0.5)) * 0.25 + 0.75);
      const bobY = Math.sin(rad * 2) * 8;
      const boxH = 390;
      const ratio = img.naturalWidth / img.naturalHeight;
      const boxW = Math.min(520, boxH * ratio);

      ctx.save();
      ctx.translate(w / 2, h * 0.44 + bobY);
      ctx.scale(scaleX, 1);
      ctx.shadowColor = 'rgba(0,0,0,0.55)';
      ctx.shadowBlur = 32;
      ctx.shadowOffsetY = 20;
      ctx.beginPath();
      ctx.roundRect(-boxW / 2, -boxH / 2, boxW, boxH, 24);
      ctx.clip();
      ctx.drawImage(img, -boxW / 2, -boxH / 2, boxW, boxH);
      ctx.restore();
    }

    // Callout Title & Specs
    ctx.textAlign = 'right';
    ctx.direction = 'rtl';
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '800 32px Cairo, sans-serif';
    ctx.fillText(productTitle, w - 42, 62);
    ctx.fillStyle = '#34D399';
    ctx.font = '600 18px Cairo, sans-serif';
    ctx.fillText(specLabel, w - 42, 96);

    // Degree indicator
    ctx.textAlign = 'left';
    ctx.direction = 'ltr';
    ctx.fillStyle = 'rgba(248,250,252,0.85)';
    ctx.font = '600 16px "IBM Plex Mono", monospace';
    ctx.fillText(`${Math.round(angle)}°`, 42, 56);

    // Logo
    if (logoRef.current && logoRef.current.complete) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(42, h - 102, 64, 64, 14);
      ctx.clip();
      ctx.drawImage(logoRef.current, 42, h - 102, 64, 64);
      ctx.restore();
    }

    // Brand footer
    ctx.textAlign = 'right';
    ctx.direction = 'rtl';
    ctx.fillStyle = 'rgba(248,250,252,0.9)';
    ctx.font = '700 20px Cairo, sans-serif';
    ctx.fillText(`${settings.companyNameAr}  ·  ${settings.phone}  ·  توصيل مجاني داخل بغداد`, w - 42, h - 54);
  }, [angle, backdrop, lightIntensity, productTitle, settings.companyNameAr, settings.phone, specLabel]);

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setImageUrl(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const downloadSnapshot = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `jannah_360_${Math.round(angle)}deg.png`;
    a.click();
    onNotify('تم حفظ لقطة PNG للمنتج.', 'success');
  };

  const exportSpinVideo = async () => {
    const canvas = canvasRef.current;
    if (!canvas || exporting || typeof MediaRecorder === 'undefined') return;
    setExporting(true);
    setAutoSpin(false);
    try {
      const stream = canvas.captureStream(30);
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';
      const rec = new MediaRecorder(stream, { mimeType });
      const chunks: Blob[] = [];
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      const done = new Promise<Blob>((resolve) => {
        rec.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
      });
      rec.start();
      for (let d = 0; d <= 360; d += 3) {
        setAngle(d);
        await new Promise((r) => setTimeout(r, 33));
      }
      rec.stop();
      const blob = await done;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `jannah_360_turntable.webm`;
      a.click();
      URL.revokeObjectURL(url);
      onNotify('تم تصدير فيديو العرض 360° بصيغة WebM!', 'success');
    } finally {
      setExporting(false);
      setAutoSpin(true);
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <div className="studio-panel space-y-4 rounded-2xl p-5 lg:col-span-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Box className="h-5 w-5 text-emerald-400" />
            <h2 className="text-base font-bold text-[var(--studio-text)]">مصور المنتجات 360° — AI Product Visualizer</h2>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={downloadSnapshot}
              className="flex items-center gap-1.5 rounded-lg border border-[var(--studio-border)] px-3 py-1.5 text-xs text-[var(--studio-text)] hover:border-blue-500/40"
            >
              <Camera className="h-3.5 w-3.5" />
              <span>لقطة PNG</span>
            </button>
            <button
              type="button"
              onClick={() => void exportSpinVideo()}
              disabled={exporting}
              className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
            >
              {exporting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
              <span>{exporting ? 'جارٍ التصدير...' : 'تصدير دوران WebM'}</span>
            </button>
          </div>
        </div>
        <div className="overflow-hidden rounded-xl border border-[var(--studio-border)] bg-black">
          <canvas ref={canvasRef} className="h-auto w-full" />
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setAutoSpin((s) => !s)}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-white"
          >
            {autoSpin ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </button>
          <input
            type="range"
            min={0}
            max={360}
            value={angle}
            onChange={(e) => {
              setAutoSpin(false);
              setAngle(Number(e.target.value));
            }}
            className="flex-1 accent-emerald-500"
          />
          <span className="font-mono-tech text-xs text-[var(--studio-text)]">{Math.round(angle)}°</span>
        </div>
      </div>

      <div className="studio-panel space-y-4 rounded-2xl p-5 lg:col-span-4">
        <h3 className="text-sm font-bold text-[var(--studio-text)]">إعدادات منصة العرض 360°</h3>
        <div className="space-y-2">
          <label className="text-xs text-[var(--studio-muted)]">اختر صورة منتج (أو ارفع صورتك الحقيقية)</label>
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: 'طرد مركزي', url: STUDIO_ASSETS.centrifugal },
              { label: 'غاطسة', url: STUDIO_ASSETS.submersible },
              { label: 'منظومة حريق', url: STUDIO_ASSETS.fireSystem },
              { label: 'ماطور كهرباء', url: STUDIO_ASSETS.electricMotor },
            ].map((p) => (
              <button
                key={p.url}
                type="button"
                onClick={() => setImageUrl(p.url)}
                className={`rounded-lg border px-2 py-2 text-xs ${
                  imageUrl === p.url ? 'border-emerald-500 bg-emerald-600/20 text-emerald-300' : 'border-[var(--studio-border)] text-[var(--studio-text)]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          <label className="mt-2 flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-[var(--studio-border)] py-2.5 text-xs text-blue-400 hover:border-blue-500">
            <Upload className="h-4 w-4" />
            <span>رفع صورة منتج حقيقية</span>
            <input type="file" accept="image/*" className="hidden" onChange={handleUpload} />
          </label>
        </div>

        <div className="space-y-1">
          <label className="text-xs text-[var(--studio-muted)]">اسم المنتج على المنصة</label>
          <input
            value={productTitle}
            onChange={(e) => setProductTitle(e.target.value)}
            className="w-full rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs text-[var(--studio-text)]"
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs text-[var(--studio-muted)]">المواصفة المختصرة</label>
          <input
            value={specLabel}
            onChange={(e) => setSpecLabel(e.target.value)}
            className="w-full rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs text-[var(--studio-text)]"
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs text-[var(--studio-muted)]">خلفية الاستوديو</label>
          <select
            value={backdrop}
            onChange={(e) => setBackdrop(e.target.value as typeof backdrop)}
            className="w-full rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs text-[var(--studio-text)]"
          >
            <option value="studio-dark">Dark Studio (فولاذي)</option>
            <option value="royal-blue">Royal Blue (أزرق جنة الحارث)</option>
            <option value="emerald-tech">Emerald Tech (أخضر صناعي)</option>
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-xs text-[var(--studio-muted)]">شدة الإضاءة المحيطية ({lightIntensity}%)</label>
          <input
            type="range"
            min={20}
            max={100}
            value={lightIntensity}
            onChange={(e) => setLightIntensity(Number(e.target.value))}
            className="w-full accent-blue-500"
          />
        </div>
        <p className="text-[11px] leading-relaxed text-[var(--studio-muted)]">
          يحافظ هذا المحرك على شكل المنتج وملصقه الأصلي تماماً دون أي تشويه بالذكاء الاصطناعي.
        </p>
      </div>
    </div>
  );
}
