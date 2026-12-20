import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  MapPin,
  Maximize2,
  Minimize2,
  Pause,
  Phone,
  Play,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { DEVELOPER_CREDIT, findBrandLogoUrl, OFFICIAL_BRAND_LOGOS, STUDIO_ASSETS } from '../../data/studioDefaults';
import type { StudioDatabase } from '../../types/studio';

interface Props {
  db: StudioDatabase;
}

export function PresentationModeView({ db }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [slideIdx, setSlideIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const slides = useMemo(() => {
    const productSlides = db.productLibrary.slice(0, 6).map((p) => ({
      type: 'product' as const,
      id: p.id,
      product: p,
    }));
    return [
      { type: 'hero' as const, id: 'hero' },
      { type: 'brands' as const, id: 'brands' },
      ...productSlides,
      { type: 'branches' as const, id: 'branches' },
    ];
  }, [db.productLibrary]);

  useEffect(() => {
    if (!playing) return;
    const t = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % slides.length);
    }, 5500);
    return () => window.clearInterval(t);
  }, [playing, slides.length]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') setSlideIdx((p) => (p + 1) % slides.length);
      if (e.key === 'ArrowRight') setSlideIdx((p) => (p - 1 + slides.length) % slides.length);
      if (e.key === ' ') {
        e.preventDefault();
        setPlaying((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [slides.length]);

  const toggleFullscreen = async () => {
    if (!document.fullscreenElement) {
      await containerRef.current?.requestFullscreen?.();
    } else {
      await document.exitFullscreen?.();
    }
  };

  const current = slides[slideIdx] || slides[0];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black text-[var(--studio-text)]">
            وضع العرض السينمائي لشاشة المحل (Presentation Mode)
          </h2>
          <p className="text-xs text-[var(--studio-muted)]">
            اعرض الهوية الرسمية، كافة الوكالات الأصلية، المنتجات، والفروع الثلاثة أمام الزبائن بشاشة كاملة.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="flex items-center gap-1.5 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-elevated)] px-3.5 py-2 text-xs font-bold text-[var(--studio-text)] hover:border-blue-500/50"
          >
            {playing ? <Pause className="h-4 w-4 text-amber-400" /> : <Play className="h-4 w-4 text-emerald-400" />}
            {playing ? 'إيقاف التبديل' : 'تشغيل تلقائي'}
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            className="flex items-center gap-1.5 rounded-xl bg-gradient-to-l from-blue-600 to-emerald-600 px-4 py-2 text-xs font-black text-white shadow-md hover:brightness-110"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            {isFullscreen ? 'خروج من ملء الشاشة' : 'تشغيل بملء الشاشة'}
          </button>
        </div>
      </div>

      {/* Main Broadcast Stage */}
      <div
        ref={containerRef}
        className="relative flex min-h-[540px] flex-col justify-between overflow-hidden rounded-3xl border border-blue-500/30 bg-[#050912] text-white shadow-2xl"
        style={{
          backgroundImage:
            'radial-gradient(circle at 18% 22%, rgba(37,99,235,0.28), transparent 46%), radial-gradient(circle at 82% 78%, rgba(16,185,129,0.22), transparent 45%)',
        }}
      >
        {/* Top Persistent Broadcast Header */}
        <div className="relative z-10 flex items-center justify-between border-b border-white/10 bg-black/30 px-6 py-3 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <img
              src={STUDIO_ASSETS.logoOfficial}
              alt="JHC"
              className="h-10 w-10 rounded-xl bg-white p-1 object-contain shadow"
            />
            <div>
              <div className="text-sm font-black tracking-tight">{db.settings.companyNameAr}</div>
              <div className="font-mono-tech text-[10px] font-bold text-emerald-400">
                {db.settings.companyNameEn}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300 border border-emerald-400/30 sm:flex">
              <Truck className="h-3.5 w-3.5" />
              توصيل مجاني داخل بغداد
            </span>
            <span className="flex items-center gap-1.5 rounded-full bg-blue-600/30 px-3 py-1 font-mono-tech text-xs font-black text-white border border-blue-400/40" dir="ltr">
              <Phone className="h-3.5 w-3.5 text-emerald-400" />
              {db.settings.phone}
            </span>
          </div>
        </div>

        {/* Slide Stage */}
        <div className="relative z-10 flex flex-1 items-center justify-center p-6 md:p-10">
          {current.type === 'hero' && (
            <div className="w-full max-w-5xl space-y-6 text-center">
              <img
                src={STUDIO_ASSETS.banner}
                alt="بانر شركة جنة الحارث"
                className="mx-auto max-h-[340px] w-full rounded-2xl border border-white/15 bg-white object-contain p-2 shadow-2xl"
              />
              <div className="space-y-2">
                <h3 className="text-2xl font-black md:text-4xl bg-gradient-to-l from-white via-blue-200 to-emerald-300 bg-clip-text text-transparent">
                  عنوان الثقة للمضخات والماطورات ومنظومات الحريق
                </h3>
                <p className="text-sm text-slate-300 md:text-base">
                  مضخات إيرانية وتركية أصلية · غاطسات · مضخات دهن وزفت · ورشة ربط وفحص قبل التسليم
                </p>
              </div>
            </div>
          )}

          {current.type === 'brands' && (
            <div className="w-full max-w-5xl space-y-8 text-center">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-4 py-1 text-xs font-bold text-emerald-300">
                  <ShieldCheck className="h-4 w-4" />
                  وكالاتنا وعلاماتنا التجارية المعتمدة
                </div>
                <h3 className="mt-3 text-2xl font-black md:text-4xl">نخبة الشركات العالمية بين يديك</h3>
              </div>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:gap-6">
                {OFFICIAL_BRAND_LOGOS.map((brand) => (
                  <div
                    key={brand.id}
                    className="flex flex-col items-center justify-center rounded-2xl border border-white/15 bg-white p-5 shadow-xl transition hover:scale-105"
                  >
                    <img src={brand.url} alt={brand.name} className="h-24 w-full object-contain" />
                    <span className="mt-2 font-mono-tech text-xs font-extrabold text-slate-800">
                      {brand.name}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {current.type === 'product' && (
            <div className="grid w-full max-w-5xl items-center gap-8 md:grid-cols-2">
              <div className="relative flex h-[320px] items-center justify-center rounded-3xl border border-white/15 bg-gradient-to-br from-slate-900 to-slate-800 p-6 shadow-2xl">
                <img
                  src={current.product.imageUrl}
                  alt={current.product.nameAr}
                  className="max-h-full max-w-full rounded-xl object-contain drop-shadow-2xl"
                />
                {(current.product.brandLogoUrl || findBrandLogoUrl(current.product.brand)) && (
                  <div className="absolute end-4 top-4 rounded-xl bg-white px-3 py-1.5 shadow-lg">
                    <img
                      src={current.product.brandLogoUrl || findBrandLogoUrl(current.product.brand)}
                      alt={current.product.brand}
                      className="h-9 max-w-[95px] object-contain"
                    />
                  </div>
                )}
              </div>
              <div className="space-y-4 text-start">
                <span className="inline-block rounded-lg bg-blue-600/30 px-3 py-1 text-xs font-bold text-blue-300 border border-blue-400/30">
                  {current.product.category} · {current.product.brand}
                </span>
                <h3 className="text-3xl font-black leading-tight md:text-4xl">
                  {current.product.nameAr}
                </h3>
                <div className="font-mono-tech text-sm text-slate-400" dir="ltr">
                  {current.product.nameEn}
                </div>
                {current.product.specs && (
                  <p className="text-sm text-slate-200 md:text-base">{current.product.specs}</p>
                )}
                {current.product.suggestedAdHook && (
                  <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/15 px-4 py-3 text-base font-bold text-emerald-200">
                    "{current.product.suggestedAdHook}"
                  </div>
                )}
              </div>
            </div>
          )}

          {current.type === 'branches' && (
            <div className="w-full max-w-5xl space-y-8 text-center">
              <div className="flex flex-col items-center gap-3">
                <img
                  src={STUDIO_ASSETS.logoOfficial}
                  alt="JHC"
                  className="h-24 w-24 rounded-2xl bg-white p-2 object-contain shadow-xl"
                />
                <h3 className="text-2xl font-black md:text-4xl">تفضلوا بزيارة فروعنا في بغداد</h3>
              </div>
              <div className="grid gap-4 md:grid-cols-3">
                {db.branches.map((br, i) => (
                  <div
                    key={br.id}
                    className="rounded-2xl border border-white/15 bg-white/5 p-5 text-start backdrop-blur-md space-y-2"
                  >
                    <div className="flex items-center gap-2 text-emerald-400 font-black text-sm">
                      <MapPin className="h-4 w-4 shrink-0" />
                      فرع {i + 1}
                    </div>
                    <div className="text-sm font-bold text-white leading-relaxed">{br.addressAr}</div>
                    <div className="pt-2 font-mono-tech text-xs text-blue-300" dir="ltr">
                      {br.phone}
                    </div>
                  </div>
                ))}
              </div>
              <div className="inline-flex items-center gap-3 rounded-2xl bg-gradient-to-l from-blue-600 to-emerald-600 px-8 py-4 text-xl font-black shadow-2xl" dir="ltr">
                <Phone className="h-6 w-6" />
                {db.settings.phone}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Persistent Controls Bar */}
        <div className="relative z-10 flex items-center justify-between border-t border-white/10 bg-black/35 px-6 py-3 backdrop-blur-md">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSlideIdx((p) => (p - 1 + slides.length) % slides.length)}
              className="rounded-lg border border-white/15 bg-white/10 p-1.5 hover:bg-white/20"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-1.5 px-2">
              {slides.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSlideIdx(idx)}
                  className={`h-2 rounded-full transition-all ${
                    idx === slideIdx ? 'w-7 bg-emerald-400' : 'w-2 bg-white/30 hover:bg-white/50'
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => setSlideIdx((p) => (p + 1) % slides.length)}
              className="rounded-lg border border-white/15 bg-white/10 p-1.5 hover:bg-white/20"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          </div>

          <div className="font-mono-tech text-[10px] text-slate-400" dir="ltr">
            JANNAH AI CREATIVE STUDIO — DEV: <span className="text-blue-400 font-bold">{DEVELOPER_CREDIT.name}</span>{' '}
            <span className="text-emerald-400 font-bold">{DEVELOPER_CREDIT.handle}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
