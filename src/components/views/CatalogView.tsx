import React, { useMemo, useState } from 'react';
import { Check, MessageCircle, Printer, Scale, Search } from 'lucide-react';
import { PRODUCT_CATEGORIES } from '../../data/defaults';
import { buildWhatsAppUrl, formatDualMoney } from '../../lib/format';
import type { BusinessDatabase, Currency, Language, Product } from '../../types/business';
import { ImageWithFallback } from '../ImageWithFallback';
import { Modal } from '../Modal';

interface CatalogViewProps {
  db: BusinessDatabase;
  lang: Language;
  currency: Currency;
}

export const CatalogView: React.FC<CatalogViewProps> = ({ db, lang, currency }) => {
  const isAr = lang === 'ar';
  const rate = db.settings.exchangeRate || 1500;
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.products.filter((p) => {
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        p.nameAr.toLowerCase().includes(q) ||
        p.nameEn.toLowerCase().includes(q) ||
        p.specsAr.toLowerCase().includes(q) ||
        p.manufacturer.toLowerCase().includes(q) ||
        p.originCountry.toLowerCase().includes(q)
      );
    });
  }, [db.products, selectedCategory, search]);

  const compareProducts: Product[] = db.products.filter((p) => compareIds.includes(p.id));

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 4) return prev;
      return [...prev, id];
    });
  };

  return (
    <div className="space-y-5 animate-view">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 no-print">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            {isAr ? 'كتالوج منتجات شركة جنة الحارث' : 'Jannah Al-Harith Product Catalog'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {isAr ? '11 قسماً متخصصاً · بحث ومقارنة · طباعة كتالوج PDF عربي وإنجليزي' : '11 Specialized Sections · Compare · Bilingual PDF Catalog'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {compareIds.length >= 2 && (
            <button
              type="button"
              onClick={() => setCompareOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F8A5F] hover:bg-[#0C704D] px-3.5 py-2 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
            >
              <Scale className="w-4 h-4" />
              <span>{isAr ? `مقارنة (${compareIds.length})` : `Compare (${compareIds.length})`}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B4F9E] hover:bg-[#093E7D] px-4 py-2 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            <span>{isAr ? 'إنشاء كتالوج PDF' : 'Export Catalog PDF'}</span>
          </button>
        </div>
      </div>

      {/* Category tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-print">
        <button
          type="button"
          onClick={() => setSelectedCategory('all')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
            selectedCategory === 'all'
              ? 'bg-[#0B4F9E] text-white border-[#0B4F9E]'
              : 'bg-white dark:bg-[#111B2E] border-[#DCE4EE] dark:border-[#23324D] text-slate-700 dark:text-slate-300'
          }`}
        >
          {isAr ? `الكل (${db.products.length})` : `All (${db.products.length})`}
        </button>
        {PRODUCT_CATEGORIES.map((c) => {
          const count = db.products.filter((p) => p.category === c.id).length;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelectedCategory(c.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                selectedCategory === c.id
                  ? 'bg-[#0B4F9E] text-white border-[#0B4F9E]'
                  : 'bg-white dark:bg-[#111B2E] border-[#DCE4EE] dark:border-[#23324D] text-slate-700 dark:text-slate-300 hover:bg-[#EDF2F8] dark:hover:bg-[#18253D]'
              }`}
            >
              {isAr ? c.nameAr : c.nameEn} {count > 0 ? `(${count})` : ''}
            </button>
          );
        })}
      </div>

      <div className="relative max-w-md no-print">
        <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={isAr ? 'ابحث في الكتالوج والمواصفات...' : 'Search catalog & specs...'}
          className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] ps-9 pe-3 py-2 text-sm"
        />
      </div>

      {/* Print-only catalog cover header */}
      <div className="hidden print:flex items-center justify-between border-b-2 border-[#0B4F9E] pb-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-[#0B4F9E]">{db.settings.nameAr} — {db.settings.nameEn}</h2>
          <p className="text-xs text-slate-600">{db.settings.activityAr}</p>
          <p className="text-xs font-num mt-1">Tel / WhatsApp: {db.settings.phone}</p>
        </div>
        <img src={db.settings.logoUrl} alt="Logo" className="w-16 h-16 object-contain" />
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] p-10 text-center space-y-2">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            {isAr ? 'لا توجد منتجات مضافة في هذا القسم بعد.' : 'No products in this section yet.'}
          </p>
          <p className="text-xs text-slate-500">
            {isAr ? 'أضف منتجات من قسم "إدارة الشركة والمبيعات" ليظهر كل منتج تلقائياً هنا وفي عروض الأسعار.' : 'Add products from ERP to automatically populate this catalog.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 print-container">
          {filtered.map((p) => {
            const cat = PRODUCT_CATEGORIES.find((c) => c.id === p.category);
            const dual = formatDualMoney(p.priceUsd, currency, rate);
            const inCompare = compareIds.includes(p.id);
            return (
              <div
                key={p.id}
                className="rounded-xl border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] overflow-hidden flex flex-col print-break-inside-avoid"
              >
                <div className="aspect-[4/3] bg-[#EDF2F8] dark:bg-[#18253D] overflow-hidden">
                  <ImageWithFallback src={p.imageUrl} alt={p.nameAr} fallbackText={p.nameAr} />
                </div>
                <div className="p-4 flex-1 flex flex-col">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {isAr ? cat?.nameAr : cat?.nameEn} · {p.originCountry || '—'} · <span className="font-num">{p.sku}</span>
                  </p>
                  <h3 className="mt-1 font-display text-base font-bold text-slate-900 dark:text-slate-100 leading-snug">
                    {isAr ? p.nameAr : p.nameEn || p.nameAr}
                  </h3>
                  {p.nameEn && isAr && <p className="text-xs text-slate-500">{p.nameEn}</p>}
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed flex-1">
                    {isAr ? p.specsAr || '—' : p.specsEn || p.specsAr || '—'}
                  </p>
                  <div className="mt-3 pt-3 border-t border-[#DCE4EE] dark:border-[#23324D] flex items-end justify-between gap-2">
                    <div>
                      <p className="font-num text-base font-bold text-[#0B4F9E] dark:text-[#60A5FA]">{dual.main}</p>
                      <p className="font-num text-[11px] text-slate-500">{dual.secondary}</p>
                    </div>
                    <div className="flex items-center gap-1.5 no-print">
                      <button
                        type="button"
                        onClick={() => toggleCompare(p.id)}
                        className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                          inCompare
                            ? 'border-[#0F8A5F] bg-[#E8F6F0] text-[#0F8A5F]'
                            : 'border-[#DCE4EE] dark:border-[#23324D] text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {inCompare && <Check className="w-3 h-3" />}
                        {isAr ? 'مقارنة' : 'Compare'}
                      </button>
                      <a
                        href={buildWhatsAppUrl(db.settings.whatsapp, isAr ? `مرحباً، أستفسر عن: ${p.nameAr} (${p.sku})` : `Inquiry: ${p.nameEn || p.nameAr}`)}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 rounded-md bg-[#0F8A5F] text-white"
                        aria-label="WhatsApp inquiry"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={compareOpen} onClose={() => setCompareOpen(false)} title={isAr ? 'مقارنة المنتجات الفنية' : 'Product Spec Comparison'} size="xl">
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse border border-[#DCE4EE] dark:border-[#23324D]">
            <thead className="bg-[#F4F7FB] dark:bg-[#18253D]">
              <tr>
                <th className="p-3 text-start border border-[#DCE4EE] dark:border-[#23324D]">{isAr ? 'البند' : 'Spec'}</th>
                {compareProducts.map((p) => (
                  <th key={p.id} className="p-3 text-start border border-[#DCE4EE] dark:border-[#23324D] min-w-[160px]">{isAr ? p.nameAr : p.nameEn}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="p-2.5 font-semibold border border-[#DCE4EE] dark:border-[#23324D]">{isAr ? 'السعر' : 'Price'}</td>
                {compareProducts.map((p) => {
                  const d = formatDualMoney(p.priceUsd, currency, rate);
                  return <td key={p.id} className="p-2.5 font-num border border-[#DCE4EE] dark:border-[#23324D]">{d.main} ({d.secondary})</td>;
                })}
              </tr>
              <tr>
                <td className="p-2.5 font-semibold border border-[#DCE4EE] dark:border-[#23324D]">{isAr ? 'الشركة المصنعة' : 'Manufacturer'}</td>
                {compareProducts.map((p) => <td key={p.id} className="p-2.5 border border-[#DCE4EE] dark:border-[#23324D]">{p.manufacturer || '—'}</td>)}
              </tr>
              <tr>
                <td className="p-2.5 font-semibold border border-[#DCE4EE] dark:border-[#23324D]">{isAr ? 'بلد المنشأ' : 'Origin'}</td>
                {compareProducts.map((p) => <td key={p.id} className="p-2.5 border border-[#DCE4EE] dark:border-[#23324D]">{p.originCountry || '—'}</td>)}
              </tr>
              <tr>
                <td className="p-2.5 font-semibold border border-[#DCE4EE] dark:border-[#23324D]">{isAr ? 'المواصفات' : 'Specs'}</td>
                {compareProducts.map((p) => <td key={p.id} className="p-2.5 border border-[#DCE4EE] dark:border-[#23324D]">{p.specsAr || '—'}</td>)}
              </tr>
              <tr>
                <td className="p-2.5 font-semibold border border-[#DCE4EE] dark:border-[#23324D]">{isAr ? 'المتوفر' : 'In Stock'}</td>
                {compareProducts.map((p) => <td key={p.id} className="p-2.5 font-num border border-[#DCE4EE] dark:border-[#23324D]">{p.quantity} {p.unit}</td>)}
              </tr>
            </tbody>
          </table>
        </div>
      </Modal>
    </div>
  );
};
