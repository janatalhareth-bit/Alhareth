import React, { useMemo, useState } from 'react';
import {
  Download,
  ExternalLink,
  Globe,
  Loader2,
  MessageCircle,
  Phone,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { exportSuppliersToExcel, importSuppliersFromExcel } from '../../lib/excel';
import { buildWhatsAppUrl, formatMoney, uid } from '../../lib/format';
import type { BusinessDatabase, Currency, Language, Supplier } from '../../types/business';
import { Modal } from '../Modal';

interface SuppliersViewProps {
  db: BusinessDatabase;
  lang: Language;
  currency: Currency;
  onUpdateDb: (updater: (prev: BusinessDatabase) => BusinessDatabase, log?: { action: string; entityType: string; details: string }) => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

export const SuppliersView: React.FC<SuppliersViewProps> = ({
  db,
  lang,
  currency,
  onUpdateDb,
  onToast,
}) => {
  const isAr = lang === 'ar';
  const rate = db.settings.exchangeRate || 1500;
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [sForm, setSForm] = useState({
    name: '',
    country: '',
    city: '',
    phone: '',
    whatsapp: '',
    email: '',
    website: '',
    productTypes: '',
    priceListNotes: '',
    referencePriceUsd: 0,
    paymentTerms: 'تحويل بنكي / نقدي',
    leadTimeDays: 14,
    rating: 4,
    lastPurchaseDate: '',
  });

  // Live grounded public web search for suppliers
  const [webQuery, setWebQuery] = useState('');
  const [webCountry, setWebCountry] = useState('تركيا وإيران والصين');
  const [searchingWeb, setSearchingWeb] = useState(false);
  const [webResult, setWebResult] = useState<{ summary: string; sources: { url: string; title?: string }[] } | null>(null);
  const [webError, setWebError] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return db.suppliers;
    return db.suppliers.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.country.toLowerCase().includes(q) ||
        s.productTypes.toLowerCase().includes(q)
    );
  }, [db.suppliers, search]);

  const comparable = useMemo(
    () =>
      [...db.suppliers]
        .filter((s) => typeof s.referencePriceUsd === 'number' && s.referencePriceUsd > 0)
        .sort((a, b) => (a.referencePriceUsd ?? 0) - (b.referencePriceUsd ?? 0)),
    [db.suppliers]
  );

  const saveSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sForm.name.trim()) return;
    const sup: Supplier = {
      id: uid('sup'),
      ...sForm,
      referencePriceUsd: sForm.referencePriceUsd > 0 ? sForm.referencePriceUsd : undefined,
      createdAt: new Date().toISOString(),
    };
    onUpdateDb(
      (prev) => ({ ...prev, suppliers: [sup, ...prev.suppliers] }),
      { action: 'إضافة مجهز', entityType: 'supplier', details: `${sup.name} (${sup.country})` }
    );
    setModalOpen(false);
    setSForm({
      name: '', country: '', city: '', phone: '', whatsapp: '', email: '', website: '',
      productTypes: '', priceListNotes: '', referencePriceUsd: 0, paymentTerms: 'تحويل بنكي / نقدي',
      leadTimeDays: 14, rating: 4, lastPurchaseDate: '',
    });
    onToast('success', isAr ? 'تمت إضافة المجهز.' : 'Supplier added.');
  };

  const handleExcelImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const imported = await importSuppliersFromExcel(file);
      if (imported.length === 0) {
        onToast('error', isAr ? 'لم يتم العثور على صفوف مجهزين صالحة في الملف.' : 'No valid supplier rows found.');
        return;
      }
      onUpdateDb(
        (prev) => ({ ...prev, suppliers: [...imported, ...prev.suppliers] }),
        { action: 'استيراد مجهزين Excel', entityType: 'supplier', details: `${imported.length} مجهز` }
      );
      onToast('success', isAr ? `تم استيراد ${imported.length} مجهز من Excel.` : `Imported ${imported.length} suppliers.`);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Excel import failed.');
    }
    e.target.value = '';
  };

  const runWebSupplierSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!webQuery.trim()) return;
    setSearchingWeb(true);
    setWebError('');
    setWebResult(null);
    try {
      const resp = await fetch('/api/ai/supplier-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: webQuery.trim(), country: webCountry.trim() }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || `HTTP ${resp.status}`);
      setWebResult({ summary: data.summary || '', sources: data.sources || [] });
    } catch (err) {
      setWebError(err instanceof Error ? err.message : 'تعذر إجراء البحث.');
    } finally {
      setSearchingWeb(false);
    }
  };

  return (
    <div className="space-y-5 animate-view">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            {isAr ? 'إدارة الموردين والمجهزين' : 'Suppliers & Sourcing'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {isAr ? 'قاعدة بيانات محلية وخارجية · استيراد/تصدير Excel · مقارنة الأسعار · بحث عام موثق' : 'Local & Global Directory · Excel Import/Export · Price Comparison · Verified Web Search'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] px-3 py-2 text-xs font-semibold cursor-pointer hover:bg-[#EDF2F8] dark:hover:bg-[#18253D] whitespace-nowrap">
            <Upload className="w-4 h-4 text-[#0B4F9E]" />
            <span>{isAr ? 'استيراد Excel' : 'Import Excel'}</span>
            <input type="file" accept=".xlsx,.xls,.csv" onChange={handleExcelImport} className="hidden" />
          </label>
          <button
            type="button"
            onClick={() => exportSuppliersToExcel(db.suppliers)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] px-3 py-2 text-xs font-semibold cursor-pointer hover:bg-[#EDF2F8] dark:hover:bg-[#18253D] whitespace-nowrap"
          >
            <Download className="w-4 h-4 text-[#0F8A5F]" />
            <span>{isAr ? 'تصدير Excel' : 'Export Excel'}</span>
          </button>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B4F9E] hover:bg-[#093E7D] px-4 py-2 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>{isAr ? 'إضافة مجهز' : 'Add Supplier'}</span>
          </button>
        </div>
      </div>

      {/* Live grounded web search for public suppliers (zero fabrication) */}
      <div className="rounded-xl border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-display font-bold text-slate-900 dark:text-slate-100">
          <Globe className="w-4 h-4 text-[#0B4F9E]" />
          <span>{isAr ? 'محرك البحث عن مجهزين ومصانع (مصادر عامة موثقة)' : 'Public Web Supplier Discovery'}</span>
        </div>
        <form onSubmit={runWebSupplierSearch} className="grid grid-cols-1 md:grid-cols-12 gap-2">
          <input
            value={webQuery}
            onChange={(e) => setWebQuery(e.target.value)}
            placeholder={isAr ? 'مثال: مصانع مضخات غاطسة ستانلس ستيل أو مضخات حريق UL/FM' : 'e.g. submersible pump manufacturers or UL/FM fire pumps'}
            className="md:col-span-6 rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm"
          />
          <input
            value={webCountry}
            onChange={(e) => setWebCountry(e.target.value)}
            placeholder={isAr ? 'الدولة / المنطقة' : 'Country / Region'}
            className="md:col-span-3 rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={searchingWeb}
            className="md:col-span-3 inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F8A5F] hover:bg-[#0C704D] disabled:opacity-60 px-4 py-2 text-sm font-semibold text-white cursor-pointer"
          >
            {searchingWeb ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            <span>{isAr ? 'بحث في المصادر العامة' : 'Search Sources'}</span>
          </button>
        </form>
        {webError && <p className="text-xs text-red-600 dark:text-red-400">{webError}</p>}
        {webResult && (
          <div className="rounded-lg bg-[#F4F7FB] dark:bg-[#18253D] p-4 space-y-3 text-xs leading-relaxed">
            <p className="whitespace-pre-wrap text-slate-800 dark:text-slate-200">{webResult.summary}</p>
            {webResult.sources.length > 0 && (
              <div className="pt-2 border-t border-[#DCE4EE] dark:border-[#23324D]">
                <p className="font-semibold mb-1.5 text-slate-700 dark:text-slate-300">{isAr ? 'المصادر الموثقة:' : 'Verified Sources:'}</p>
                <div className="flex flex-wrap gap-2">
                  {webResult.sources.map((src) => (
                    <a
                      key={src.url}
                      href={src.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] px-2.5 py-1 text-[#0B4F9E] dark:text-[#60A5FA] hover:underline"
                    >
                      <span className="max-w-[200px] truncate">{src.title || src.url}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Local Suppliers Table */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={isAr ? 'بحث في المجهزين المحفوظين...' : 'Search saved suppliers...'}
          className="w-full rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] ps-9 pe-3 py-2 text-sm"
        />
      </div>

      <div className="rounded-xl border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            {isAr
              ? 'لا يوجد مجهزون محفوظون بعد. أضفهم يدوياً أو استورد ملف Excel (لا يضيف النظام مجهزين أو أسعاراً مختلقة).'
              : 'No saved suppliers yet. Add manually or import from Excel.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F4F7FB] dark:bg-[#18253D] text-xs text-slate-600 dark:text-slate-300 border-b border-[#DCE4EE] dark:border-[#23324D]">
                <tr>
                  <th className="py-3 px-4 text-start font-semibold">{isAr ? 'المجهز' : 'Supplier'}</th>
                  <th className="py-3 px-3 text-start font-semibold">{isAr ? 'الدولة / المدينة' : 'Location'}</th>
                  <th className="py-3 px-3 text-start font-semibold">{isAr ? 'نوع المنتجات' : 'Products'}</th>
                  <th className="py-3 px-3 text-end font-semibold">{isAr ? 'السعر المرجعي' : 'Ref. Price'}</th>
                  <th className="py-3 px-3 text-center font-semibold">{isAr ? 'التوصيل' : 'Lead'}</th>
                  <th className="py-3 px-3 text-center font-semibold">{isAr ? 'التقييم' : 'Rating'}</th>
                  <th className="py-3 px-4 text-end font-semibold">{isAr ? 'تواصل' : 'Contact'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE4EE] dark:divide-[#23324D]">
                {filtered.map((s) => (
                  <tr key={s.id}>
                    <td className="py-2.5 px-4">
                      <p className="font-semibold text-slate-900 dark:text-slate-100">{s.name}</p>
                      <p className="text-xs text-slate-500">{s.paymentTerms}</p>
                    </td>
                    <td className="py-2.5 px-3 text-xs">{s.country} · {s.city}</td>
                    <td className="py-2.5 px-3 text-xs max-w-[200px] truncate">{s.productTypes || '—'}</td>
                    <td className="py-2.5 px-3 text-end font-num text-xs font-semibold">
                      {s.referencePriceUsd ? formatMoney(s.referencePriceUsd, currency, rate) : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-center font-num text-xs">{s.leadTimeDays}d</td>
                    <td className="py-2.5 px-3 text-center">
                      <span className="inline-flex items-center gap-0.5 text-xs font-num text-amber-600">
                        <Star className="w-3.5 h-3.5 fill-amber-500" /> {s.rating}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-end whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        {s.phone && <a href={`tel:${s.phone}`} className="p-1.5 rounded-md hover:bg-[#EBF3FC] text-[#0B4F9E]"><Phone className="w-4 h-4" /></a>}
                        {(s.whatsapp || s.phone) && <a href={buildWhatsAppUrl(s.whatsapp || s.phone, `Hello ${s.name}`)} target="_blank" rel="noreferrer" className="p-1.5 rounded-md hover:bg-[#E8F6F0] text-[#0F8A5F]"><MessageCircle className="w-4 h-4" /></a>}
                        <button
                          type="button"
                          onClick={() => onUpdateDb((prev) => ({ ...prev, suppliers: prev.suppliers.filter((x) => x.id !== s.id) }), { action: 'حذف مجهز', entityType: 'supplier', details: s.name })}
                          className="p-1.5 rounded-md hover:bg-red-50 text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Price Comparison Matrix */}
      {comparable.length >= 2 && (
        <div className="rounded-xl border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] p-5">
          <h2 className="font-display text-base font-bold mb-3">
            {isAr ? 'مقارنة الأسعار بين المجهزين (الأقل أولاً)' : 'Supplier Price Comparison (Lowest First)'}
          </h2>
          <div className="space-y-2">
            {comparable.map((s, idx) => (
              <div key={s.id} className="flex items-center justify-between gap-4 border-b border-[#DCE4EE] dark:border-[#23324D] pb-2 text-xs">
                <div>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">{idx + 1}. {s.name}</span>
                  <span className="mx-2 text-slate-400">·</span>
                  <span className="text-slate-500">{s.country} · {s.leadTimeDays} {isAr ? 'يوم' : 'days'}</span>
                </div>
                <span className={`font-num font-bold ${idx === 0 ? 'text-[#0F8A5F]' : 'text-slate-700 dark:text-slate-300'}`}>
                  {formatMoney(s.referencePriceUsd ?? 0, currency, rate)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={isAr ? 'إضافة مجهز جديد' : 'Add Supplier'} size="lg">
        <form onSubmit={saveSupplier} className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <input required placeholder={isAr ? 'اسم المجهز *' : 'Supplier Name *'} value={sForm.name} onChange={(e) => setSForm({ ...sForm, name: e.target.value })} className="rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm" />
          <input required placeholder={isAr ? 'الدولة *' : 'Country *'} value={sForm.country} onChange={(e) => setSForm({ ...sForm, country: e.target.value })} className="rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm" />
          <input placeholder={isAr ? 'المدينة' : 'City'} value={sForm.city} onChange={(e) => setSForm({ ...sForm, city: e.target.value })} className="rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm" />
          <input placeholder={isAr ? 'رقم الهاتف' : 'Phone'} value={sForm.phone} onChange={(e) => setSForm({ ...sForm, phone: e.target.value })} className="rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm font-num" />
          <input placeholder="WhatsApp" value={sForm.whatsapp} onChange={(e) => setSForm({ ...sForm, whatsapp: e.target.value })} className="rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm font-num" />
          <input type="email" placeholder={isAr ? 'البريد الإلكتروني' : 'Email'} value={sForm.email} onChange={(e) => setSForm({ ...sForm, email: e.target.value })} className="rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm" />
          <input placeholder={isAr ? 'الموقع الإلكتروني' : 'Website'} value={sForm.website} onChange={(e) => setSForm({ ...sForm, website: e.target.value })} className="rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm" />
          <input placeholder={isAr ? 'نوع المنتجات' : 'Product Types'} value={sForm.productTypes} onChange={(e) => setSForm({ ...sForm, productTypes: e.target.value })} className="rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm" />
          <input type="number" step="0.01" placeholder={isAr ? 'سعر مرجعي للمقارنة (USD)' : 'Reference Price USD'} value={sForm.referencePriceUsd || ''} onChange={(e) => setSForm({ ...sForm, referencePriceUsd: Number(e.target.value) })} className="rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm font-num" />
          <input placeholder={isAr ? 'شروط الدفع' : 'Payment Terms'} value={sForm.paymentTerms} onChange={(e) => setSForm({ ...sForm, paymentTerms: e.target.value })} className="rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm" />
          <input type="number" placeholder={isAr ? 'مدة التوصيل (يوم)' : 'Lead Time (days)'} value={sForm.leadTimeDays} onChange={(e) => setSForm({ ...sForm, leadTimeDays: Number(e.target.value) })} className="rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm font-num" />
          <select value={sForm.rating} onChange={(e) => setSForm({ ...sForm, rating: Number(e.target.value) })} className="rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm">
            {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} / 5</option>)}
          </select>
          <input placeholder={isAr ? 'ملاحظات قائمة الأسعار' : 'Price List Notes'} value={sForm.priceListNotes} onChange={(e) => setSForm({ ...sForm, priceListNotes: e.target.value })} className="md:col-span-2 rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm" />
          <button type="submit" className="md:col-span-2 rounded-lg bg-[#0B4F9E] py-2 text-sm font-semibold text-white cursor-pointer">{isAr ? 'حفظ المجهز' : 'Save Supplier'}</button>
        </form>
      </Modal>
    </div>
  );
};
