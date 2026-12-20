import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  BookOpen,
  Building2,
  Check,
  Filter,
  Globe,
  MapPin,
  Phone,
  Printer,
  Truck,
} from 'lucide-react';
import { exportOfflineHtmlCatalog } from '../../lib/offlineCatalog';
import {
  DEVELOPER_CREDIT,
  findBrandLogoUrl,
  OFFICIAL_BRAND_LOGOS,
  STUDIO_ASSETS,
} from '../../data/studioDefaults';
import type { StudioDatabase } from '../../types/studio';

interface Props {
  db: StudioDatabase;
  onNotify: (text: string, type?: 'success' | 'error' | 'info') => void;
}

export function CatalogPdfView({ db, onNotify }: Props) {
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedBrand, setSelectedBrand] = useState<string>('ALL');
  const [showCover, setShowCover] = useState(true);
  const [showSpecs, setShowSpecs] = useState(true);
  const [showHooks, setShowHooks] = useState(false);
  const [showBrandLogos, setShowBrandLogos] = useState(true);
  const [catalogTitle, setCatalogTitle] = useState('كتالوج المنتجات والوكالات الرسمي');
  const [catalogSubtitle, setCatalogSubtitle] = useState(
    'مضخات الماء الإيرانية والتركية · الغاطسات · منظومات الحريق · ماطورات الكهرباء · مضخات الدهن والزفت',
  );
  const [editionLabel, setEditionLabel] = useState(`إصدار ${new Date().getFullYear()}`);
  const [qrUrl, setQrUrl] = useState('');

  useEffect(() => {
    const waText = encodeURIComponent(
      `السلام عليكم، أرغب بالاستفسار عن منتجات ${db.settings.companyNameAr} (من الكتالوج الرسمي).`,
    );
    void QRCode.toDataURL(`https://wa.me/${db.settings.whatsapp}?text=${waText}`, {
      width: 220,
      margin: 1,
      color: { dark: '#0f172a', light: '#ffffff' },
    }).then(setQrUrl);
  }, [db.settings.companyNameAr, db.settings.whatsapp]);

  const categories = useMemo(
    () => Array.from(new Set(db.productLibrary.map((p) => p.category).filter(Boolean))),
    [db.productLibrary],
  );
  const brands = useMemo(
    () => Array.from(new Set(db.productLibrary.map((p) => p.brand).filter(Boolean))),
    [db.productLibrary],
  );

  const filteredProducts = useMemo(
    () =>
      db.productLibrary.filter((p) => {
        if (selectedCategory !== 'ALL' && p.category !== selectedCategory) return false;
        if (selectedBrand !== 'ALL' && p.brand !== selectedBrand) return false;
        return true;
      }),
    [db.productLibrary, selectedCategory, selectedBrand],
  );

  const handlePrint = () => {
    onNotify('جاري فتح معاينة الطباعة — اختر Save as PDF لحفظ الكتالوج!', 'info');
    window.setTimeout(() => window.print(), 120);
  };

  return (
    <div className="space-y-6">
      {/* Control Panel (Hidden on Print) */}
      <div className="no-print studio-panel rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-emerald-600 text-white shadow-lg">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-[var(--studio-text)]">
                مولّد كتالوج الشركة والمنتجات (PDF)
              </h2>
              <p className="text-xs text-[var(--studio-muted)]">
                ببروفايل رسمي A4 مع كافة الشعارات الـ 6، الفروع الثلاثة، ورمز واتساب حقيقي جاهز للإرسال للزبائن.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                exportOfflineHtmlCatalog(db);
                onNotify('تم تنزيل كتالوج الواتساب HTML المستقل (يعمل على موبايل الزبون)!', 'success');
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-600/15 px-4 py-2.5 text-sm font-black text-emerald-300 hover:bg-emerald-600 hover:text-white transition"
            >
              <Globe className="h-4 w-4" />
              تصدير كتالوج HTML للواتساب
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="btn-laser inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-black"
            >
              <Printer className="h-4 w-4" />
              طباعة / حفظ كـ PDF
            </button>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-bold text-[var(--studio-muted)]">عنوان الغلاف</label>
            <input
              value={catalogTitle}
              onChange={(e) => setCatalogTitle(e.target.value)}
              className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs text-[var(--studio-text)]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[var(--studio-muted)]">النص الفرعي للغلاف</label>
            <input
              value={catalogSubtitle}
              onChange={(e) => setCatalogSubtitle(e.target.value)}
              className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs text-[var(--studio-text)]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[var(--studio-muted)]">رقم/اسم الإصدار</label>
            <input
              value={editionLabel}
              onChange={(e) => setEditionLabel(e.target.value)}
              className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs text-[var(--studio-text)]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-[var(--studio-border)] pt-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--studio-muted)]">
            <Filter className="h-3.5 w-3.5" /> تصفية:
          </span>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-1.5 text-xs text-[var(--studio-text)]"
          >
            <option value="ALL">كل الفئات ({db.productLibrary.length})</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
          <select
            value={selectedBrand}
            onChange={(e) => setSelectedBrand(e.target.value)}
            className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-1.5 text-xs text-[var(--studio-text)]"
          >
            <option value="ALL">كل الوكالات</option>
            {brands.map((br) => (
              <option key={br} value={br}>{br}</option>
            ))}
          </select>

          <div className="ms-auto flex flex-wrap gap-2">
            {[
              { label: 'صفحة الغلاف', val: showCover, set: setShowCover },
              { label: 'المواصفات الفنية', val: showSpecs, set: setShowSpecs },
              { label: 'جمل التسويق', val: showHooks, set: setShowHooks },
              { label: 'شعارات الوكالات', val: showBrandLogos, set: setShowBrandLogos },
            ].map((tog) => (
              <button
                key={tog.label}
                type="button"
                onClick={() => tog.set(!tog.val)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition ${
                  tog.val
                    ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-400'
                    : 'border-[var(--studio-border)] bg-[var(--studio-bg)] text-[var(--studio-muted)]'
                }`}
              >
                {tog.val && <Check className="h-3 w-3" />}
                {tog.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Printable A4 Catalog Preview */}
      <div className="mx-auto max-w-[210mm] space-y-6">
        {showCover && (
          <section className="print-sheet rounded-2xl bg-white text-slate-900 shadow-2xl overflow-hidden border border-slate-200 print:rounded-none print:shadow-none print:border-0">
            <div className="bg-gradient-to-l from-blue-900 via-blue-800 to-emerald-800 px-8 py-6 text-white">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="rounded-xl bg-white p-2 shadow-md">
                    <img
                      src={STUDIO_ASSETS.logoOfficial}
                      alt="شعار جنة الحارث"
                      className="h-16 w-16 object-contain"
                    />
                  </div>
                  <div>
                    <div className="text-xs font-bold tracking-wider text-emerald-300">{editionLabel}</div>
                    <h1 className="text-2xl font-black">{db.settings.companyNameAr}</h1>
                    <div className="font-mono-tech text-xs font-bold tracking-wide text-blue-100">
                      {db.settings.companyNameEn}
                    </div>
                  </div>
                </div>
                {qrUrl && (
                  <div className="rounded-xl bg-white p-1.5 text-center shadow-md">
                    <img src={qrUrl} alt="WhatsApp QR" className="h-16 w-16" />
                    <div className="mt-0.5 text-[9px] font-black text-slate-800">واتساب مباشر</div>
                  </div>
                )}
              </div>
            </div>

            <div className="p-8 space-y-6">
              <div className="overflow-hidden rounded-2xl border border-slate-200 shadow-sm">
                <img
                  src={STUDIO_ASSETS.banner}
                  alt="بنر شركة جنة الحارث"
                  className="w-full h-56 object-cover"
                />
              </div>

              <div className="text-center space-y-2 py-2">
                <h2 className="text-3xl font-black text-blue-900">{catalogTitle}</h2>
                <p className="mx-auto max-w-xl text-sm leading-relaxed text-slate-600">{catalogSubtitle}</p>
                <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 border border-emerald-200 px-4 py-1.5 text-xs font-black text-emerald-800">
                  <Truck className="h-3.5 w-3.5" />
                  توصيل مجاني داخل بغداد · فحص وتشغيل مضمون قبل التسليم
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-black text-slate-500">
                  <Building2 className="h-4 w-4 text-blue-700" />
                  الوكالات والعلامات التجارية المعتمدة
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                  {OFFICIAL_BRAND_LOGOS.map((brand) => (
                    <div
                      key={brand.id}
                      className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-2 shadow-xs"
                    >
                      <img src={brand.url} alt={brand.name} className="h-11 w-full object-contain" />
                      <span className="mt-1 truncate text-[9px] font-bold text-slate-700">{brand.name}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-black text-blue-900">
                    <MapPin className="h-4 w-4 text-emerald-600" /> فروعنا في بغداد
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono-tech text-xs font-black text-emerald-700" dir="ltr">
                    <Phone className="h-3.5 w-3.5" /> {db.settings.phone}
                  </span>
                </div>
                <div className="grid gap-2 sm:grid-cols-3">
                  {db.branches.map((br, idx) => (
                    <div key={br.id} className="rounded-lg border border-slate-200 bg-white p-2.5 text-[11px]">
                      <div className="font-black text-blue-800">الفرع {idx + 1}</div>
                      <div className="mt-0.5 leading-snug text-slate-700">{br.addressAr}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-200 pt-3 text-[10px] text-slate-500">
                <span>{db.settings.companyNameAr} — {editionLabel}</span>
                <span className="font-mono-tech font-bold text-slate-700" dir="ltr">
                  DEV: {DEVELOPER_CREDIT.name} {DEVELOPER_CREDIT.handle}
                </span>
              </div>
            </div>
          </section>
        )}

        {/* Products Grid Page */}
        <section className="print-sheet rounded-2xl bg-white text-slate-900 shadow-2xl p-8 border border-slate-200 print:rounded-none print:shadow-none print:border-0">
          <div className="flex items-center justify-between border-b-2 border-blue-900 pb-3 mb-5">
            <div className="flex items-center gap-3">
              <img src={STUDIO_ASSETS.logoOfficial} alt="JHC" className="h-10 w-10 object-contain" />
              <div>
                <h3 className="text-lg font-black text-blue-900">
                  {selectedCategory === 'ALL' ? 'جميع المنتجات المتوفرة' : selectedCategory}
                </h3>
                <p className="text-[11px] text-slate-500">
                  العدد المعروض: {filteredProducts.length} منتج · للاستفسار عن السعر والتوفر: {db.settings.phone}
                </p>
              </div>
            </div>
            <div className="text-left font-mono-tech text-[10px] font-bold text-emerald-700" dir="ltr">
              {db.settings.phone} · Free Baghdad Delivery
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              لا توجد منتجات مطابقة للتصفية الحالية. أضف منتجات من مكتبة المنتجات (AI) أو ألغِ الفلتر.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {filteredProducts.map((product) => {
                const logoUrl = product.brandLogoUrl || findBrandLogoUrl(product.brand);
                return (
                  <article
                    key={product.id}
                    className="print-break-inside-avoid rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs flex flex-col"
                  >
                    <div className="relative h-44 bg-slate-50 flex items-center justify-center p-2 border-b border-slate-100">
                      <img
                        src={product.imageUrl}
                        alt={product.nameAr}
                        className="h-full w-full object-contain"
                      />
                      {showBrandLogos && logoUrl && (
                        <div className="absolute top-2 start-2 rounded-lg border border-slate-200 bg-white px-1.5 py-1 shadow-xs">
                          <img src={logoUrl} alt={product.brand} className="h-6 w-12 object-contain" />
                        </div>
                      )}
                      <span className="absolute bottom-2 end-2 rounded-md bg-blue-900/90 px-2 py-0.5 text-[10px] font-bold text-white">
                        {product.category}
                      </span>
                    </div>
                    <div className="p-3.5 space-y-1.5 flex-1 flex flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="text-sm font-black text-slate-900">{product.nameAr}</h4>
                          <div className="font-mono-tech text-[10px] font-bold text-blue-700">{product.nameEn}</div>
                        </div>
                        <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-700">
                          {product.brand}
                        </span>
                      </div>
                      {showSpecs && product.specs && (
                        <p className="text-[11px] text-slate-600 leading-relaxed">{product.specs}</p>
                      )}
                      {showHooks && product.suggestedAdHook && (
                        <p className="rounded-lg bg-emerald-50 border border-emerald-100 p-2 text-[10.5px] font-semibold text-emerald-900">
                          {product.suggestedAdHook}
                        </p>
                      )}
                      <div className="mt-auto pt-2 flex items-center justify-between border-t border-slate-100 text-[10px] font-bold text-slate-500">
                        <span>للطلب والاستفسار</span>
                        <span className="font-mono-tech text-emerald-700" dir="ltr">WA: {db.settings.phone}</span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Footer */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 text-[10px] text-slate-500">
            <span>{db.settings.companyNameAr} · توصيل مجاني داخل بغداد · {db.settings.phone}</span>
            <span className="font-mono-tech font-bold text-slate-700" dir="ltr">
              {DEVELOPER_CREDIT.name} {DEVELOPER_CREDIT.handle}
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}
