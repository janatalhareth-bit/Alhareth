import React, { useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  Edit3,
  MessageCircle,
  Plus,
  Printer,
  Trash2,
} from 'lucide-react';
import { buildWhatsAppUrl, computeQuoteTotals, formatMoney, uid } from '../../lib/format';
import type { BusinessDatabase, Currency, Invoice, Language, LineItem, Quote } from '../../types/business';

interface QuotesViewProps {
  db: BusinessDatabase;
  lang: Language;
  currency: Currency;
  onUpdateDb: (updater: (prev: BusinessDatabase) => BusinessDatabase, log?: { action: string; entityType: string; details: string }) => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

export const QuotesView: React.FC<QuotesViewProps> = ({
  db,
  lang,
  currency,
  onUpdateDb,
  onToast,
}) => {
  const isAr = lang === 'ar';
  const rate = db.settings.exchangeRate || 1500;
  const [selectedId, setSelectedId] = useState<string | null>(db.quotes[0]?.id ?? null);
  const [editing, setEditing] = useState(false);

  const [draft, setDraft] = useState<Quote>(() => createEmptyQuote(db, currency));

  function createEmptyQuote(store: BusinessDatabase, cur: Currency): Quote {
    const today = new Date();
    const expiry = new Date(today);
    expiry.setDate(expiry.getDate() + 14);
    return {
      id: uid('qt'),
      quoteNumber: `QT-${today.getFullYear()}-${String(store.quotes.length + 1).padStart(4, '0')}`,
      issueDate: today.toISOString().slice(0, 10),
      expiryDate: expiry.toISOString().slice(0, 10),
      customerName: '',
      customerPhone: '',
      customerCompany: '',
      customerAddress: '',
      currency: cur,
      exchangeRate: store.settings.exchangeRate || 1500,
      items: [],
      discountUsd: 0,
      transportFeeUsd: 0,
      notesAr: 'التوصيل مجاني داخل بغداد. عرض السعر ساري لمدة 14 يوماً من تاريخ الإصدار.',
      notesEn: 'Free delivery inside Baghdad. Quotation valid for 14 days from issue date.',
      template: store.settings.defaultQuoteTemplate || 'bilingual',
      languageMode: 'both',
      status: 'draft',
      createdAt: today.toISOString(),
    };
  }

  const activeQuote = useMemo(() => {
    if (editing) return draft;
    return db.quotes.find((q) => q.id === selectedId) ?? db.quotes[0] ?? null;
  }, [editing, draft, db.quotes, selectedId]);

  const startNew = () => {
    setDraft(createEmptyQuote(db, currency));
    setEditing(true);
  };

  const startEdit = (q: Quote) => {
    setDraft(JSON.parse(JSON.stringify(q)) as Quote);
    setEditing(true);
  };

  const saveDraft = () => {
    if (!draft.customerName.trim()) {
      onToast('error', isAr ? 'يرجى إدخال اسم الزبون.' : 'Please enter customer name.');
      return;
    }
    if (draft.items.length === 0) {
      onToast('error', isAr ? 'أضف منتجاً واحداً على الأقل لعرض السعر.' : 'Add at least one item.');
      return;
    }
    const exists = db.quotes.some((q) => q.id === draft.id);
    onUpdateDb(
      (prev) => ({
        ...prev,
        quotes: exists
          ? prev.quotes.map((q) => (q.id === draft.id ? draft : q))
          : [draft, ...prev.quotes],
      }),
      {
        action: exists ? 'تعديل عرض سعر' : 'إنشاء عرض سعر',
        entityType: 'quote',
        details: `${draft.quoteNumber} — ${draft.customerName}`,
      }
    );
    setSelectedId(draft.id);
    setEditing(false);
    onToast('success', isAr ? `تم حفظ عرض السعر ${draft.quoteNumber}.` : `Quote ${draft.quoteNumber} saved.`);
  };

  const convertToInvoice = (q: Quote) => {
    if (q.status === 'converted') {
      onToast('info', isAr ? 'تم تحويل هذا العرض مسبقاً إلى فاتورة.' : 'Already converted to an invoice.');
      return;
    }
    const { totalUsd } = computeQuoteTotals(q.items, q.discountUsd, q.transportFeeUsd);
    const invNum = `INV-${new Date().getFullYear()}-${String(db.invoices.length + 1).padStart(4, '0')}`;
    const invoice: Invoice = {
      id: uid('inv'),
      invoiceNumber: invNum,
      type: 'sale',
      date: new Date().toISOString().slice(0, 10),
      partyId: q.customerId,
      partyName: q.customerName,
      partyPhone: q.customerPhone,
      branchId: db.branches[0]?.id ?? '',
      currency: q.currency,
      exchangeRate: q.exchangeRate,
      items: q.items,
      discountUsd: q.discountUsd,
      transportFeeUsd: q.transportFeeUsd,
      totalUsd,
      paidUsd: 0,
      paymentStatus: 'unpaid',
      sourceQuoteId: q.id,
      notes: q.notesAr,
      createdAt: new Date().toISOString(),
    };

    onUpdateDb(
      (prev) => ({
        ...prev,
        invoices: [invoice, ...prev.invoices],
        quotes: prev.quotes.map((x) => (x.id === q.id ? { ...x, status: 'converted', convertedInvoiceId: invoice.id } : x)),
        products: prev.products.map((p) => {
          const hit = q.items.find((i) => i.productId === p.id);
          if (!hit) return p;
          return { ...p, quantity: Math.max(0, p.quantity - hit.quantity), updatedAt: new Date().toISOString() };
        }),
        debts: [
          {
            id: uid('debt'),
            direction: 'receivable',
            partyName: q.customerName,
            partyPhone: q.customerPhone,
            totalUsd,
            paidUsd: 0,
            dueDate: q.expiryDate,
            referenceNumber: invNum,
            notes: `تحويل من عرض السعر ${q.quoteNumber}`,
            status: 'open',
            createdAt: new Date().toISOString(),
          },
          ...prev.debts,
        ],
      }),
      {
        action: 'تحويل عرض سعر إلى فاتورة',
        entityType: 'quote',
        details: `${q.quoteNumber} → ${invNum}`,
      }
    );
    onToast('success', isAr ? `تم تحويل العرض إلى فاتورة ${invNum} وخصم المخزون.` : `Converted to invoice ${invNum}.`);
  };

  const buildQuoteWhatsAppText = (q: Quote) => {
    const { totalUsd } = computeQuoteTotals(q.items, q.discountUsd, q.transportFeeUsd);
    const lines = q.items.map(
      (i, idx) => `${idx + 1}. ${i.nameAr} × ${i.quantity} = ${formatMoney(i.quantity * i.unitPriceUsd, q.currency, q.exchangeRate)}`
    );
    return `${db.settings.nameAr}\nعرض سعر رقم: ${q.quoteNumber}\nالزبون: ${q.customerName}\n\n${lines.join('\n')}\n\nالإجمالي: ${formatMoney(totalUsd, q.currency, q.exchangeRate)}\nللتواصل: ${db.settings.phone}\nالتوصيل مجاني داخل بغداد.`;
  };

  const totals = activeQuote
    ? computeQuoteTotals(activeQuote.items, activeQuote.discountUsd, activeQuote.transportFeeUsd)
    : { subtotalUsd: 0, totalUsd: 0 };

  return (
    <div className="space-y-5 animate-view">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 no-print">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            {isAr ? 'نظام عروض الأسعار الاحترافي' : 'Professional Quotations'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {isAr ? 'عربي / إنجليزي · 3 قوالب · تصدير PDF · تحويل مباشر لفاتورة · WhatsApp' : 'Arabic / English · 3 Templates · PDF Export · Convert to Invoice · WhatsApp'}
          </p>
        </div>
        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0B4F9E] hover:bg-[#093E7D] px-4 py-2 text-sm font-semibold text-white cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>{isAr ? 'عرض سعر جديد' : 'New Quotation'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Saved quotes sidebar */}
        <div className="lg:col-span-4 rounded-xl border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] overflow-hidden no-print">
          <div className="px-4 py-3 border-b border-[#DCE4EE] dark:border-[#23324D] text-xs font-semibold text-slate-600 dark:text-slate-300 flex justify-between">
            <span>{isAr ? 'العروض المحفوظة' : 'Saved Quotes'}</span>
            <span className="font-num">{db.quotes.length}</span>
          </div>
          {db.quotes.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-500">
              {isAr ? 'لا توجد عروض أسعار محفوظة بعد.' : 'No saved quotes yet.'}
            </div>
          ) : (
            <div className="divide-y divide-[#DCE4EE] dark:divide-[#23324D] max-h-[560px] overflow-y-auto">
              {db.quotes.map((q) => {
                const t = computeQuoteTotals(q.items, q.discountUsd, q.transportFeeUsd);
                const isSelected = !editing && activeQuote?.id === q.id;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      setEditing(false);
                      setSelectedId(q.id);
                    }}
                    className={`w-full text-start px-4 py-3 transition-colors cursor-pointer ${
                      isSelected ? 'bg-[#EBF3FC] dark:bg-[#132A4A]' : 'hover:bg-[#F8FAFC] dark:hover:bg-[#18253D]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-num text-xs font-bold text-[#0B4F9E] dark:text-[#60A5FA]">{q.quoteNumber}</span>
                      <span className="text-[11px] text-slate-500">
                        {q.status === 'converted' ? (isAr ? 'محوّل لفاتورة' : 'Converted') : q.issueDate}
                      </span>
                    </div>
                    <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">{q.customerName}</p>
                    <p className="mt-0.5 font-num text-xs text-[#0F8A5F] dark:text-emerald-400">
                      {formatMoney(t.totalUsd, q.currency, q.exchangeRate)}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Builder or Preview */}
        <div className="lg:col-span-8">
          {editing ? (
            <div className="rounded-xl border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-[#DCE4EE] dark:border-[#23324D] pb-3">
                <h2 className="font-display text-lg font-bold">{draft.quoteNumber}</h2>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => setEditing(false)} className="px-3 py-1.5 text-xs rounded-lg border border-[#DCE4EE] dark:border-[#23324D] cursor-pointer">{isAr ? 'إلغاء' : 'Cancel'}</button>
                  <button type="button" onClick={saveDraft} className="px-4 py-1.5 text-xs rounded-lg bg-[#0B4F9E] text-white font-semibold cursor-pointer">{isAr ? 'حفظ العرض' : 'Save Quote'}</button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input placeholder={isAr ? 'اسم الزبون *' : 'Customer Name *'} value={draft.customerName} onChange={(e) => setDraft({ ...draft, customerName: e.target.value })} className="rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm" />
                <input placeholder={isAr ? 'الشركة / الجهة' : 'Company'} value={draft.customerCompany} onChange={(e) => setDraft({ ...draft, customerCompany: e.target.value })} className="rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm" />
                <input placeholder={isAr ? 'رقم الهاتف / WhatsApp' : 'Phone / WhatsApp'} value={draft.customerPhone} onChange={(e) => setDraft({ ...draft, customerPhone: e.target.value })} className="rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm font-num" />
                <input type="date" value={draft.issueDate} onChange={(e) => setDraft({ ...draft, issueDate: e.target.value })} className="rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm font-num" />
                <input type="date" value={draft.expiryDate} onChange={(e) => setDraft({ ...draft, expiryDate: e.target.value })} className="rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm font-num" />
                <select value={draft.template} onChange={(e) => setDraft({ ...draft, template: e.target.value as Quote['template'] })} className="rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm">
                  <option value="bilingual">{isAr ? 'قالب ثنائي اللغة (عربي/EN)' : 'Bilingual Template'}</option>
                  <option value="modern">{isAr ? 'قالب عصري (Modern)' : 'Modern Template'}</option>
                  <option value="classic">{isAr ? 'قالب رسمي (Classic)' : 'Classic Template'}</option>
                </select>
                <select value={draft.currency} onChange={(e) => setDraft({ ...draft, currency: e.target.value as Currency })} className="rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm">
                  <option value="USD">USD ($)</option>
                  <option value="IQD">IQD (د.ع)</option>
                </select>
                <input type="number" value={draft.exchangeRate} onChange={(e) => setDraft({ ...draft, exchangeRate: Number(e.target.value) || rate })} className="rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm font-num" placeholder="1500" />
                <input placeholder={isAr ? 'عنوان الزبون' : 'Address'} value={draft.customerAddress} onChange={(e) => setDraft({ ...draft, customerAddress: e.target.value })} className="rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm" />
              </div>

              <div className="space-y-2 border-t border-[#DCE4EE] dark:border-[#23324D] pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold">{isAr ? 'بنود عرض السعر' : 'Quotation Items'}</span>
                  <div className="flex items-center gap-2">
                    <select
                      defaultValue=""
                      onChange={(e) => {
                        const p = db.products.find((x) => x.id === e.target.value);
                        if (p) {
                          const li: LineItem = {
                            id: uid('qi'),
                            productId: p.id,
                            nameAr: p.nameAr,
                            nameEn: p.nameEn,
                            specs: p.specsAr,
                            quantity: 1,
                            unitPriceUsd: p.priceUsd,
                          };
                          setDraft((d) => ({ ...d, items: [...d.items, li] }));
                        }
                        e.target.value = '';
                      }}
                      className="rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-2.5 py-1.5 text-xs"
                    >
                      <option value="">{isAr ? '+ إضافة من المخزون' : '+ Pick from Inventory'}</option>
                      {db.products.map((p) => (
                        <option key={p.id} value={p.id}>{p.nameAr} — ${p.priceUsd}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((d) => ({
                          ...d,
                          items: [...d.items, { id: uid('qi'), nameAr: '', nameEn: '', quantity: 1, unitPriceUsd: 0 }],
                        }))
                      }
                      className="text-xs font-semibold text-[#0B4F9E] cursor-pointer"
                    >
                      {isAr ? '+ بند يدوي' : '+ Custom'}
                    </button>
                  </div>
                </div>

                {draft.items.map((item, idx) => (
                  <div key={item.id} className="grid grid-cols-12 gap-2 items-center">
                    <input placeholder={isAr ? 'الوصف عربي' : 'AR Name'} value={item.nameAr} onChange={(e) => setDraft((d) => ({ ...d, items: d.items.map((x, i) => (i === idx ? { ...x, nameAr: e.target.value } : x)) }))} className="col-span-4 rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-2 py-1.5 text-xs" />
                    <input placeholder="EN Name" value={item.nameEn} onChange={(e) => setDraft((d) => ({ ...d, items: d.items.map((x, i) => (i === idx ? { ...x, nameEn: e.target.value } : x)) }))} className="col-span-3 rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-2 py-1.5 text-xs" />
                    <input type="number" min={1} value={item.quantity} onChange={(e) => setDraft((d) => ({ ...d, items: d.items.map((x, i) => (i === idx ? { ...x, quantity: Number(e.target.value) } : x)) }))} className="col-span-1 rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-1.5 py-1.5 text-xs font-num" />
                    <input type="number" step="0.01" value={item.unitPriceUsd} onChange={(e) => setDraft((d) => ({ ...d, items: d.items.map((x, i) => (i === idx ? { ...x, unitPriceUsd: Number(e.target.value) } : x)) }))} className="col-span-3 rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-2 py-1.5 text-xs font-num" />
                    <button type="button" onClick={() => setDraft((d) => ({ ...d, items: d.items.filter((_, i) => i !== idx) }))} className="col-span-1 text-red-600 flex justify-center cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-3 border-t border-[#DCE4EE] dark:border-[#23324D]">
                <input type="number" placeholder={isAr ? 'الخصم (USD)' : 'Discount USD'} value={draft.discountUsd} onChange={(e) => setDraft({ ...draft, discountUsd: Number(e.target.value) })} className="rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm font-num" />
                <input type="number" placeholder={isAr ? 'أجور النقل (USD)' : 'Transport USD'} value={draft.transportFeeUsd} onChange={(e) => setDraft({ ...draft, transportFeeUsd: Number(e.target.value) })} className="rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-sm font-num" />
                <textarea rows={2} placeholder={isAr ? 'ملاحظات عربية' : 'Arabic notes'} value={draft.notesAr} onChange={(e) => setDraft({ ...draft, notesAr: e.target.value })} className="rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-xs" />
                <textarea rows={2} placeholder="English notes" value={draft.notesEn} onChange={(e) => setDraft({ ...draft, notesEn: e.target.value })} className="rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#0B1220] px-3 py-2 text-xs" />
              </div>
            </div>
          ) : activeQuote ? (
            <div className="space-y-3">
              {/* Action bar */}
              <div className="flex flex-wrap items-center gap-2 no-print">
                <button type="button" onClick={() => startEdit(activeQuote)} className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] px-3 py-1.5 text-xs font-semibold cursor-pointer">
                  <Edit3 className="w-3.5 h-3.5" /> {isAr ? 'تعديل' : 'Edit'}
                </button>
                <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B4F9E] text-white px-3 py-1.5 text-xs font-semibold cursor-pointer">
                  <Printer className="w-3.5 h-3.5" /> {isAr ? 'طباعة / PDF' : 'Print / PDF'}
                </button>
                <button type="button" onClick={() => convertToInvoice(activeQuote)} className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F8A5F] text-white px-3 py-1.5 text-xs font-semibold cursor-pointer">
                  <ArrowRightLeft className="w-3.5 h-3.5" /> {activeQuote.status === 'converted' ? (isAr ? 'محوّل لفاتورة' : 'Converted') : (isAr ? 'تحويل إلى فاتورة' : 'Convert to Invoice')}
                </button>
                <a
                  href={buildWhatsAppUrl(activeQuote.customerPhone || db.settings.whatsapp, buildQuoteWhatsAppText(activeQuote))}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-[#E8F6F0] text-[#0F8A5F] px-3 py-1.5 text-xs font-semibold"
                >
                  <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                </a>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateDb((prev) => ({ ...prev, quotes: prev.quotes.filter((x) => x.id !== activeQuote.id) }), { action: 'حذف عرض سعر', entityType: 'quote', details: activeQuote.quoteNumber });
                    setSelectedId(null);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 text-red-600 px-3 py-1.5 text-xs font-semibold ms-auto cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> {isAr ? 'حذف' : 'Delete'}
                </button>
              </div>

              {/* Printable A4 Quote Sheet */}
              <div className={`print-container rounded-xl border border-[#DCE4EE] bg-white text-slate-900 p-8 shadow-sm ${activeQuote.template === 'modern' ? 'border-t-4 border-t-[#0B4F9E]' : ''}`}>
                <div className={`flex items-start justify-between gap-6 pb-5 mb-6 ${activeQuote.template === 'classic' ? 'border-b-2 border-slate-900' : 'border-b-2 border-[#0B4F9E]'}`}>
                  <div className="space-y-1">
                    <h2 className="font-display text-2xl font-extrabold text-[#0B4F9E]">{db.settings.nameAr}</h2>
                    <p className="text-sm font-semibold text-slate-700">{db.settings.nameEn}</p>
                    <p className="text-xs text-slate-600 max-w-md leading-relaxed">{db.settings.activityAr}</p>
                    <p className="text-xs font-num text-slate-700 pt-1">Tel / WhatsApp: {db.settings.phone}</p>
                  </div>
                  <img src={db.settings.logoUrl} alt={db.settings.nameAr} className="w-20 h-20 object-contain shrink-0" />
                </div>

                <div className="grid grid-cols-2 gap-6 text-xs mb-6">
                  <div className="space-y-1">
                    <p className="font-bold text-[#0B4F9E] text-sm">عرض سعر إلى / Quotation To</p>
                    <p className="text-sm font-bold">{activeQuote.customerName}</p>
                    {activeQuote.customerCompany && <p>{activeQuote.customerCompany}</p>}
                    {activeQuote.customerAddress && <p className="text-slate-600">{activeQuote.customerAddress}</p>}
                    {activeQuote.customerPhone && <p className="font-num">{activeQuote.customerPhone}</p>}
                  </div>
                  <div className="text-end space-y-1 font-num">
                    <p className="font-sans font-bold text-[#0F8A5F] text-sm">QUOTATION / عرض سعر</p>
                    <p><strong>#{activeQuote.quoteNumber}</strong></p>
                    <p>Issue: {activeQuote.issueDate}</p>
                    <p>Valid Until: {activeQuote.expiryDate}</p>
                    <p>Rate: 1 USD = {activeQuote.exchangeRate.toLocaleString('en-US')} IQD</p>
                  </div>
                </div>

                <table className="w-full text-xs border-collapse border border-slate-300 mb-6">
                  <thead>
                    <tr className="bg-[#0B4F9E] text-white">
                      <th className="p-2.5 text-center w-10">#</th>
                      <th className="p-2.5 text-start">البيان والمواصفات / Description</th>
                      <th className="p-2.5 text-center w-16">الكمية / Qty</th>
                      <th className="p-2.5 text-end w-28">السعر / Unit Price</th>
                      <th className="p-2.5 text-end w-32">الإجمالي / Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeQuote.items.map((item, idx) => (
                      <tr key={item.id} className="border-b border-slate-200">
                        <td className="p-2.5 text-center font-num">{idx + 1}</td>
                        <td className="p-2.5">
                          <div className="font-semibold">{item.nameAr}</div>
                          {item.nameEn && <div className="text-slate-500">{item.nameEn}</div>}
                          {item.specs && <div className="text-[11px] text-slate-500 mt-0.5">{item.specs}</div>}
                        </td>
                        <td className="p-2.5 text-center font-num">{item.quantity}</td>
                        <td className="p-2.5 text-end font-num">{formatMoney(item.unitPriceUsd, activeQuote.currency, activeQuote.exchangeRate)}</td>
                        <td className="p-2.5 text-end font-num font-semibold">{formatMoney(item.quantity * item.unitPriceUsd, activeQuote.currency, activeQuote.exchangeRate)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="flex flex-col sm:flex-row justify-between gap-6 items-start">
                  <div className="text-xs text-slate-600 space-y-2 max-w-sm">
                    <p>{activeQuote.notesAr}</p>
                    <p dir="ltr" className="text-left text-slate-500">{activeQuote.notesEn}</p>
                  </div>
                  <div className="w-full sm:w-72 space-y-1.5 text-xs font-num">
                    <div className="flex justify-between"><span>Subtotal / المجموع</span><span>{formatMoney(totals.subtotalUsd, activeQuote.currency, activeQuote.exchangeRate)}</span></div>
                    {activeQuote.discountUsd > 0 && (
                      <div className="flex justify-between text-red-600"><span>Discount / الخصم</span><span>-{formatMoney(activeQuote.discountUsd, activeQuote.currency, activeQuote.exchangeRate)}</span></div>
                    )}
                    {activeQuote.transportFeeUsd > 0 && (
                      <div className="flex justify-between"><span>Transport / النقل</span><span>{formatMoney(activeQuote.transportFeeUsd, activeQuote.currency, activeQuote.exchangeRate)}</span></div>
                    )}
                    <div className="flex justify-between border-t-2 border-[#0B4F9E] pt-2 text-sm font-bold text-[#0B4F9E]">
                      <span>Total / الإجمالي</span>
                      <span>{formatMoney(totals.totalUsd, activeQuote.currency, activeQuote.exchangeRate)}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-8 pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-2 text-[10px] text-slate-500">
                  {db.branches.map((b) => (
                    <div key={b.id}>
                      <strong className="text-slate-700">{b.addressAr}</strong>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-[#DCE4EE] dark:border-[#23324D] bg-white dark:bg-[#111B2E] p-12 text-center space-y-3">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {isAr ? 'أنشئ أول عرض سعر احترافي لشركة جنة الحارث خلال ثوانٍ.' : 'Create your first professional bilingual quotation.'}
              </p>
              <button type="button" onClick={startNew} className="inline-flex items-center gap-2 rounded-lg bg-[#0B4F9E] px-5 py-2 text-sm font-semibold text-white cursor-pointer">
                <Plus className="w-4 h-4" />
                {isAr ? 'إنشاء عرض سعر' : 'Create Quotation'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
