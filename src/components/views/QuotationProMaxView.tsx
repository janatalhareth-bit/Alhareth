import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import * as XLSX from 'xlsx';
import {
  CopyPlus,
  FileCheck2,
  FileSpreadsheet,
  ImageDown,
  Loader2,
  MessageCircle,
  Plus,
  Printer,
  Save,
  Search,
  Send,
  Trash2,
} from 'lucide-react';
import {
  DEVELOPER_CREDIT,
  OFFICIAL_BRAND_LOGOS,
  PARTNER_BRANDS,
  STUDIO_ASSETS,
} from '../../data/studioDefaults';
import type { ProductMediaItem, QuotationProDoc, QuotationProItem, StudioDatabase } from '../../types/studio';

interface QuotationProMaxViewProps {
  db: StudioDatabase;
  onUpdateDb: (updater: (prev: StudioDatabase) => StudioDatabase) => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const DOC_TYPE_LABELS: Record<QuotationProDoc['docType'], { ar: string; en: string }> = {
  quotation: { ar: 'عرض سعر رسمي', en: 'QUOTATION' },
  invoice: { ar: 'فاتورة مبيعات', en: 'SALES INVOICE' },
  proforma: { ar: 'فاتورة أولية', en: 'PROFORMA INVOICE' },
};

const STATUS_LABELS: Record<QuotationProDoc['status'], string> = {
  draft: 'مسودة',
  sent: 'مُرسل',
  approved: 'مؤكد',
  paid: 'مدفوع',
};

function createDraftDoc(exchangeRate: number, docType: QuotationProDoc['docType'] = 'quotation'): QuotationProDoc {
  const today = new Date();
  const exp = new Date(Date.now() + 7 * 86400000);
  const prefix = docType === 'invoice' ? 'INV' : docType === 'proforma' ? 'PRF' : 'JH';
  return {
    id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    docType,
    status: 'draft',
    quoteNumber: `${prefix}-${today.getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`,
    issueDate: today.toISOString().slice(0, 10),
    expiryDate: exp.toISOString().slice(0, 10),
    customerName: 'السيد العميل المحترم',
    customerCompany: '',
    customerPhone: '07700000000',
    customerAddress: 'بغداد، العراق',
    paymentMethod: 'نقداً عند التسليم',
    currency: 'USD',
    exchangeRate,
    template: 'corporate-blue',
    items: [
      {
        id: `qi-${Date.now()}`,
        nameAr: 'مضخة طرد مركزي 100-315',
        nameEn: 'Centrifugal Pump 100-315',
        brand: 'JANATI PUMP',
        specs: 'أصلية مع فحص التشغيل بورشة جنة الحارث',
        unit: 'قطعة',
        imageUrl: STUDIO_ASSETS.centrifugal,
        quantity: 1,
        unitPriceUsd: 0,
      },
    ],
    discountUsd: 0,
    transportUsd: 0,
    taxPercent: 0,
    notesAr: '',
    termsAr: 'الأسعار قابلة للتحديث بعد انتهاء مدة العرض. الفحص والتشغيل مضمونان في ورشة شركة جنة الحارث. التوصيل مجاني داخل بغداد.',
    termsEn: 'Prices valid until expiry date. Testing guaranteed at Jannah Al-Harith workshop. Free delivery inside Baghdad.',
    signatoryName: 'إدارة المبيعات الفنية — شركة جنة الحارث',
    showStamp: true,
    showQr: true,
    showBannerHeader: true,
    createdAt: today.toISOString(),
  };
}

function hydrateDoc(d: Partial<QuotationProDoc>, exchangeRate: number): QuotationProDoc {
  const base = createDraftDoc(exchangeRate, d.docType || 'quotation');
  return {
    ...base,
    ...d,
    docType: d.docType || 'quotation',
    status: d.status || 'draft',
    taxPercent: typeof d.taxPercent === 'number' ? d.taxPercent : 0,
    showBannerHeader: d.showBannerHeader ?? true,
    items: Array.isArray(d.items) && d.items.length > 0 ? d.items : base.items,
  };
}

export function QuotationProMaxView({ db, onUpdateDb, onNotify }: QuotationProMaxViewProps) {
  const [doc, setDoc] = useState<QuotationProDoc>(() =>
    db.quotations[0] ? hydrateDoc(db.quotations[0], db.settings.exchangeRate) : createDraftDoc(db.settings.exchangeRate)
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [sendingTg, setSendingTg] = useState(false);

  const subtotalUsd = doc.items.reduce((acc, it) => acc + it.quantity * it.unitPriceUsd, 0);
  const afterDiscount = Math.max(0, subtotalUsd - doc.discountUsd);
  const taxUsd = (afterDiscount * (doc.taxPercent || 0)) / 100;
  const totalUsd = Math.max(0, afterDiscount + taxUsd + doc.transportUsd);

  const fmtMoney = (usd: number) =>
    doc.currency === 'USD'
      ? `$${usd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      : `${Math.round(usd * doc.exchangeRate).toLocaleString('en-US')} د.ع`;

  useEffect(() => {
    let active = true;
    const payload = `JANAT AL-HARITH CO | ${DOC_TYPE_LABELS[doc.docType].en}: ${doc.quoteNumber} | Customer: ${doc.customerName} | Total: ${fmtMoney(totalUsd)} | Tel: ${db.settings.phone}`;
    QRCode.toDataURL(payload, { width: 180, margin: 1, color: { dark: '#0B1B34', light: '#FFFFFF' } })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [doc.quoteNumber, doc.docType, doc.customerName, doc.currency, doc.exchangeRate, totalUsd, db.settings.phone]);

  const addItem = () => {
    const it: QuotationProItem = {
      id: `qi-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      nameAr: 'مضخة / ماطور صناعي',
      nameEn: 'Industrial Pump / Motor',
      brand: 'TURKSAN POMPA',
      specs: 'أصلي مع ضمان الفحص والتشغيل',
      unit: 'قطعة',
      imageUrl: STUDIO_ASSETS.submersible,
      quantity: 1,
      unitPriceUsd: 0,
    };
    setDoc((d) => ({ ...d, items: [...d.items, it] }));
  };

  const updateItem = (id: string, patch: Partial<QuotationProItem>) => {
    setDoc((d) => ({ ...d, items: d.items.map((it) => (it.id === id ? { ...it, ...patch } : it)) }));
  };

  const saveDocument = () => {
    const stamped = { ...doc, updatedAt: new Date().toISOString() };
    setDoc(stamped);
    onUpdateDb((prev) => ({
      ...prev,
      quotations: [stamped, ...prev.quotations.filter((q) => q.id !== stamped.id)].slice(0, 60),
    }));
    onNotify(`تم حفظ ${DOC_TYPE_LABELS[doc.docType].ar} رقم ${doc.quoteNumber} (يمكنك تعديله بأي وقت).`, 'success');
  };

  const createNewDoc = (type: QuotationProDoc['docType']) => {
    setDoc(createDraftDoc(db.settings.exchangeRate, type));
    onNotify(`تم إنشاء ${DOC_TYPE_LABELS[type].ar} جديد.`, 'info');
  };

  const duplicateCurrent = () => {
    const dup = {
      ...doc,
      id: `doc-${Date.now()}`,
      quoteNumber: `${doc.docType === 'invoice' ? 'INV' : 'JH'}-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`,
      status: 'draft' as const,
      createdAt: new Date().toISOString(),
    };
    setDoc(dup);
    onNotify('تم نسخ المستند برقم جديد جاهز للتعديل.', 'success');
  };

  const [calcCostUsd, setCalcCostUsd] = useState<number>(100);
  const [calcMarginPct, setCalcMarginPct] = useState<number>(20);
  const [showCalc, setShowCalc] = useState(false);

  const overdueQuotes = db.quotations.filter((q) => {
    if (q.status === 'approved' || q.status === 'paid') return false;
    const ageDays = (Date.now() - Date.parse(q.createdAt || q.issueDate)) / 86400000;
    return ageDays >= 3;
  });

  const deleteSavedDoc = (id: string) => {
    onUpdateDb((prev) => {
      const target = prev.quotations.find((q) => q.id === id);
      return {
        ...prev,
        quotations: prev.quotations.filter((q) => q.id !== id),
        trash: target
          ? [
              {
                id: `tr-q-${Date.now()}`,
                kind: 'quotation' as const,
                label: `${target.quoteNumber} — ${target.customerName}`,
                deletedAt: new Date().toISOString(),
                payload: target,
              },
              ...prev.trash,
            ].slice(0, 60)
          : prev.trash,
      };
    });
    onNotify('تم نقل المستند إلى سلة المحذوفات (قابل للاسترجاع).', 'info');
  };

  const exportExcel = () => {
    const rows: (string | number)[][] = [
      [db.settings.companyNameAr, '', '', '', '', '', db.settings.companyNameEn],
      [`${DOC_TYPE_LABELS[doc.docType].ar} — ${DOC_TYPE_LABELS[doc.docType].en}`],
      ['رقم المستند:', doc.quoteNumber, 'تاريخ الإصدار:', doc.issueDate, 'صالح لغاية:', doc.expiryDate],
      ['العميل:', doc.customerName, 'الشركة:', doc.customerCompany || '-', 'الهاتف:', doc.customerPhone],
      ['العنوان:', doc.customerAddress, 'طريقة الدفع:', doc.paymentMethod || '-', 'العملة:', doc.currency],
      [],
      ['#', 'اسم المنتج (عربي)', 'البراند / الوكالة', 'المواصفات', 'الوحدة', 'الكمية', 'سعر الوحدة ($)', 'الإجمالي ($)'],
      ...doc.items.map((it, idx) => [
        idx + 1,
        it.nameAr,
        it.brand || '-',
        it.specs,
        it.unit || 'قطعة',
        it.quantity,
        it.unitPriceUsd,
        it.quantity * it.unitPriceUsd,
      ]),
      [],
      ['', '', '', '', '', '', 'المجموع الفرعي ($):', subtotalUsd],
      ['', '', '', '', '', '', 'الخصم ($):', doc.discountUsd],
      ['', '', '', '', '', '', `الضريبة (${doc.taxPercent}%):`, taxUsd],
      ['', '', '', '', '', '', 'أجور النقل ($):', doc.transportUsd],
      ['', '', '', '', '', '', 'الإجمالي النهائي ($):', totalUsd],
      ['', '', '', '', '', '', 'الإجمالي بالدينار (IQD):', Math.round(totalUsd * doc.exchangeRate)],
      [],
      ['الشروط:', doc.termsAr],
      ['الهاتف والواتساب:', db.settings.phone, 'الفروع:', db.branches.map((b) => b.addressAr).join(' | ')],
      [`Developed by ${DEVELOPER_CREDIT.name} ${DEVELOPER_CREDIT.handle}`],
    ];

    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!cols'] = [
      { wch: 6 },
      { wch: 30 },
      { wch: 18 },
      { wch: 34 },
      { wch: 10 },
      { wch: 10 },
      { wch: 16 },
      { wch: 16 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, doc.docType === 'invoice' ? 'Invoice' : 'Quotation');
    XLSX.writeFile(wb, `${doc.quoteNumber}_${doc.customerName.replace(/\s+/g, '_')}.xlsx`);
    onNotify('تم تصدير ملف Excel (.xlsx) حقيقي وجاهز للتعديل!', 'success');
  };

  const shareWhatsApp = () => {
    const lines = doc.items.map((it, i) => `${i + 1}) ${it.nameAr}${it.brand ? ` (${it.brand})` : ''} × ${it.quantity} = ${fmtMoney(it.quantity * it.unitPriceUsd)}`);
    const txt = `${DOC_TYPE_LABELS[doc.docType].ar} — ${db.settings.companyNameAr}\nالرقم: ${doc.quoteNumber}\nالعميل: ${doc.customerName}\n\n${lines.join('\n')}\n\nالإجمالي النهائي: ${fmtMoney(totalUsd)}\nصالح لغاية: ${doc.expiryDate}\n📞 ${db.settings.phone} | توصيل مجاني داخل بغداد`;
    const url = `https://wa.me/${db.settings.whatsapp}?text=${encodeURIComponent(txt)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const sendQuoteTelegram = async () => {
    if (sendingTg) return;
    setSendingTg(true);
    try {
      const lines = doc.items.map(
        (it, i) => `${i + 1}) ${it.nameAr}${it.brand ? ` (${it.brand})` : ''} × ${it.quantity} = ${fmtMoney(it.quantity * it.unitPriceUsd)}`
      );
      const text = `📄 ${DOC_TYPE_LABELS[doc.docType].ar} — ${db.settings.companyNameAr}\n🔢 الرقم: ${doc.quoteNumber}\n👤 العميل: ${doc.customerName}${doc.customerCompany ? ` (${doc.customerCompany})` : ''}\n📱 الهاتف: ${doc.customerPhone}\n\n${lines.join('\n')}\n\n💰 الإجمالي النهائي: ${fmtMoney(totalUsd)}\n📅 صالح لغاية: ${doc.expiryDate}\n🚚 توصيل مجاني داخل بغداد | 📞 ${db.settings.phone}`;
      const res = await fetch('/api/publish/telegram-text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        onNotify(data.error || 'تعذر الإرسال — تأكد من إعداد TELEGRAM_BOT_TOKEN وTELEGRAM_CHAT_ID في ملف .env.', 'error');
      } else {
        onNotify(`تم إرسال ملخص ${DOC_TYPE_LABELS[doc.docType].ar} (${doc.quoteNumber}) إلى تليجرام بنجاح!`, 'success');
      }
    } catch {
      onNotify('فشل الاتصال بخدمة إرسال تليجرام.', 'error');
    } finally {
      setSendingTg(false);
    }
  };

  const addFromLibrary = (product: ProductMediaItem) => {
    const it: QuotationProItem = {
      id: `qi-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      nameAr: product.nameAr,
      nameEn: product.nameEn,
      brand: product.brand,
      specs: product.specs || 'أصلي مع ضمان الفحص والتشغيل',
      unit: 'قطعة',
      imageUrl: product.imageUrl,
      quantity: 1,
      unitPriceUsd: 0,
    };
    setDoc((d) => ({ ...d, items: [...d.items, it] }));
    onNotify(`تم سحب "${product.nameAr}" من المكتبة إلى المستند!`, 'success');
  };

  const exportWhatsappPng = async () => {
    try {
      const loadImg = (src: string) =>
        new Promise<HTMLImageElement | null>((resolve) => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => resolve(img);
          img.onerror = () => resolve(null);
          img.src = src;
        });

      const canvas = document.createElement('canvas');
      const W = 1080;
      const rowH = 68;
      const H = Math.max(1080, 620 + doc.items.length * rowH + 220);
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Clean corporate background
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, W, H);

      // Top Royal Blue + Emerald header band
      const grad = ctx.createLinearGradient(0, 0, W, 0);
      grad.addColorStop(0, '#0B3B8C');
      grad.addColorStop(1, '#059669');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, 16);

      // Official logo + company info
      const logoImg = await loadImg(STUDIO_ASSETS.logoOfficial);
      if (logoImg) {
        const ar = Math.min(120 / logoImg.naturalWidth, 120 / logoImg.naturalHeight);
        const lw = logoImg.naturalWidth * ar;
        const lh = logoImg.naturalHeight * ar;
        ctx.drawImage(logoImg, W - 56 - lw, 42 + (120 - lh) / 2, lw, lh);
      }

      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#0B1B34';
      ctx.font = '800 38px Cairo, sans-serif';
      ctx.fillText(db.settings.companyNameAr, W - 196, 88);
      ctx.fillStyle = '#475569';
      ctx.font = '600 19px "IBM Plex Mono", monospace';
      ctx.fillText(db.settings.companyNameEn, W - 196, 120);
      ctx.fillStyle = '#059669';
      ctx.font = '800 22px "IBM Plex Mono", monospace';
      ctx.fillText(`Tel / WhatsApp: ${db.settings.phone}`, W - 196, 152);

      // Doc Badge (left side)
      ctx.direction = 'ltr';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#2563EB';
      ctx.font = '800 30px Cairo, sans-serif';
      ctx.fillText(DOC_TYPE_LABELS[doc.docType].en, 56, 84);
      ctx.fillStyle = '#0F172A';
      ctx.font = '700 22px "IBM Plex Mono", monospace';
      ctx.fillText(`#${doc.quoteNumber}`, 56, 118);
      ctx.fillStyle = '#64748B';
      ctx.font = '600 17px "IBM Plex Mono", monospace';
      ctx.fillText(`${doc.issueDate}  →  ${doc.expiryDate}`, 56, 148);

      // Crisp 6-Logo Official Partner Bar
      let y = 192;
      ctx.fillStyle = '#F8FAFC';
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(56, y, W - 112, 82, 16);
      ctx.fill();
      ctx.stroke();

      const partnerLogos = OFFICIAL_BRAND_LOGOS.slice(1);
      const cellW = (W - 140) / partnerLogos.length;
      for (let i = 0; i < partnerLogos.length; i++) {
        const pImg = await loadImg(partnerLogos[i].url);
        if (pImg) {
          const ar = Math.min((cellW - 24) / pImg.naturalWidth, 56 / pImg.naturalHeight);
          const pw = pImg.naturalWidth * ar;
          const ph = pImg.naturalHeight * ar;
          ctx.drawImage(pImg, 70 + i * cellW + (cellW - pw) / 2, y + (82 - ph) / 2, pw, ph);
        }
      }

      // Customer box
      y += 106;
      ctx.fillStyle = '#EFF6FF';
      ctx.beginPath();
      ctx.roundRect(56, y, W - 112, 92, 16);
      ctx.fill();
      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#0F172A';
      ctx.font = '700 24px Cairo, sans-serif';
      ctx.fillText(`العميل: ${doc.customerName}${doc.customerCompany ? ` (${doc.customerCompany})` : ''}`, W - 82, y + 38);
      ctx.fillStyle = '#334155';
      ctx.font = '600 20px Cairo, sans-serif';
      ctx.fillText(`الهاتف: ${doc.customerPhone}   |   العنوان: ${doc.customerAddress}`, W - 82, y + 72);

      // Table Header
      y += 116;
      ctx.fillStyle = '#0B3B8C';
      ctx.beginPath();
      ctx.roundRect(56, y, W - 112, 54, 10);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 20px Cairo, sans-serif';
      ctx.fillText('المنتج', W - 82, y + 34);
      ctx.fillText('الوكالة', W - 470, y + 34);
      ctx.fillText('الكمية', 300, y + 34);
      ctx.textAlign = 'left';
      ctx.fillText('الإجمالي', 82, y + 34);

      y += 58;
      doc.items.forEach((it, idx) => {
        ctx.fillStyle = idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC';
        ctx.fillRect(56, y, W - 112, rowH);
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(56, y + rowH);
        ctx.lineTo(W - 56, y + rowH);
        ctx.stroke();

        ctx.direction = 'rtl';
        ctx.textAlign = 'right';
        ctx.fillStyle = '#0F172A';
        ctx.font = '700 21px Cairo, sans-serif';
        ctx.fillText(it.nameAr.slice(0, 28), W - 82, y + 32);
        ctx.fillStyle = '#64748B';
        ctx.font = '500 15px Cairo, sans-serif';
        ctx.fillText((it.specs || '').slice(0, 38), W - 82, y + 56);
        ctx.fillStyle = '#2563EB';
        ctx.font = '700 17px "IBM Plex Mono", monospace';
        ctx.fillText(it.brand || '-', W - 470, y + 40);
        ctx.fillStyle = '#0F172A';
        ctx.fillText(String(it.quantity), 300, y + 40);
        ctx.textAlign = 'left';
        ctx.font = '800 20px "IBM Plex Mono", monospace';
        ctx.fillText(fmtMoney(it.quantity * it.unitPriceUsd), 82, y + 40);
        y += rowH;
      });

      // Total + QR section
      y += 30;
      if (doc.showQr && qrDataUrl) {
        const qrImg = await loadImg(qrDataUrl);
        if (qrImg) {
          ctx.drawImage(qrImg, W - 216, y, 160, 160);
        }
      }

      ctx.fillStyle = '#064E3B';
      ctx.beginPath();
      ctx.roundRect(56, y, 480, 148, 20);
      ctx.fill();
      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#A7F3D0';
      ctx.font = '700 22px Cairo, sans-serif';
      ctx.fillText('الإجمالي النهائي:', 508, y + 46);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 44px "IBM Plex Mono", monospace';
      ctx.fillText(fmtMoney(totalUsd), 508, y + 98);
      ctx.fillStyle = '#D1FAE5';
      ctx.font = '600 17px Cairo, sans-serif';
      ctx.fillText('توصيل مجاني داخل بغداد · فحص وتشغيل مضمون', 508, y + 130);

      // Footer
      ctx.fillStyle = '#475569';
      ctx.textAlign = 'center';
      ctx.font = '600 15px "IBM Plex Mono", monospace';
      ctx.direction = 'ltr';
      ctx.fillText(
        `JANAT AL-HARITH CO · ${db.settings.phone} · Developed by ${DEVELOPER_CREDIT.name} ${DEVELOPER_CREDIT.handle}`,
        W / 2,
        H - 32
      );

      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `${doc.quoteNumber}_WhatsApp.png`;
      a.click();
      onNotify('تم تصدير صورة عرض السعر عالية الدقة جاهزة للإرسال على واتساب!', 'success');
    } catch {
      onNotify('تعذر إنشاء صورة PNG.', 'error');
    }
  };

  const filteredSaved = db.quotations.filter(
    (q) =>
      q.quoteNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      q.customerName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const isDarkTemplate = doc.template === 'ultra-dark';

  return (
    <div className="space-y-5 animate-view">
      {/* Top Action Toolbar */}
      <div className="no-print studio-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600/20 text-emerald-400">
            <FileCheck2 className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[var(--studio-text)]">عروض الأسعار والفواتير — Pro Max</h2>
            <p className="text-[11px] text-[var(--studio-muted)]">إنشاء، تعديل كامل، أرشيف بحث، تصدير PDF A4 وExcel (.xlsx) حقيقي + QR Code</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => createNewDoc('quotation')} className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-elevated)] px-3 py-2 text-xs font-semibold text-[var(--studio-text)] hover:border-blue-500/40">
            + عرض سعر جديد
          </button>
          <button type="button" onClick={() => createNewDoc('invoice')} className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-elevated)] px-3 py-2 text-xs font-semibold text-emerald-400 hover:border-emerald-500/40">
            + فاتورة جديدة
          </button>
          <button type="button" onClick={duplicateCurrent} className="flex items-center gap-1 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-elevated)] px-2.5 py-2 text-xs text-[var(--studio-text)]" title="نسخ المستند">
            <CopyPlus className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={saveDocument} className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-500">
            <Save className="h-3.5 w-3.5" />
            <span>حفظ التعديلات</span>
          </button>
          <button type="button" onClick={exportExcel} className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-500">
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>تصدير Excel</span>
          </button>
          <button type="button" onClick={() => window.print()} className="flex items-center gap-1.5 rounded-lg bg-gradient-to-l from-blue-600 to-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:opacity-95">
            <Printer className="h-3.5 w-3.5" />
            <span>طباعة / PDF</span>
          </button>
          <button type="button" onClick={exportWhatsappPng} className="flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-teal-500">
            <ImageDown className="h-3.5 w-3.5" />
            <span>صورة WhatsApp PNG</span>
          </button>
          <button type="button" onClick={shareWhatsApp} className="flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-950/30 px-3 py-2 text-xs font-semibold text-emerald-300">
            <MessageCircle className="h-3.5 w-3.5" />
            <span>واتساب</span>
          </button>
          <button
            type="button"
            onClick={() => void sendQuoteTelegram()}
            disabled={sendingTg}
            className="flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-950/30 px-3 py-2 text-xs font-semibold text-sky-300 hover:bg-sky-600/30 disabled:opacity-50"
            title="إرسال ملخص عرض السعر إلى قناة/بوت تليجرام"
          >
            {sendingTg ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
            <span>ملخص تليجرام</span>
          </button>
        </div>
      </div>

      {/* Layout: Saved Archive Rail + Full Editable Sheet */}
      <div className="grid gap-5 xl:grid-cols-12">
        {/* Saved Documents Archive (hidden in print) */}
        <div className="no-print studio-panel flex flex-col gap-3 rounded-2xl p-4 xl:col-span-3 max-h-[820px]">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-[var(--studio-text)]">الأرشيف القابل للتعديل ({db.quotations.length})</h3>
          </div>
          <div className="relative">
            <Search className="absolute right-2.5 top-2.5 h-3.5 w-3.5 text-[var(--studio-muted)]" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث بالاسم أو الرقم..."
              className="w-full rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] py-2 pr-8 pl-3 text-xs text-[var(--studio-text)]"
            />
          </div>
          <div className="flex-1 space-y-2 overflow-y-auto">
            {filteredSaved.length === 0 ? (
              <p className="py-6 text-center text-[11px] text-[var(--studio-muted)]">
                احفظ عرض السعر أو الفاتورة ليظهر هنا وتتمكن من تعديلها بأي وقت.
              </p>
            ) : (
              filteredSaved.map((q) => {
                const qTotal = Math.max(
                  0,
                  q.items.reduce((a, i) => a + i.quantity * i.unitPriceUsd, 0) - q.discountUsd + q.transportUsd
                );
                const active = q.id === doc.id;
                return (
                  <div
                    key={q.id}
                    onClick={() => setDoc(hydrateDoc(q, db.settings.exchangeRate))}
                    className={`cursor-pointer rounded-xl border p-3 text-xs transition ${
                      active
                        ? 'border-blue-500 bg-blue-600/15'
                        : 'border-[var(--studio-border)] bg-[var(--studio-elevated)]/60 hover:border-blue-500/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-tech font-bold text-blue-400">{q.quoteNumber}</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteSavedDoc(q.id);
                        }}
                        className="text-[var(--studio-muted)] hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="mt-1 truncate font-semibold text-[var(--studio-text)]">{q.customerName}</div>
                    <div className="mt-1 flex items-center justify-between text-[10px] text-[var(--studio-muted)]">
                      <span>{DOC_TYPE_LABELS[q.docType || 'quotation'].ar} · {STATUS_LABELS[q.status || 'draft']}</span>
                      <span className="font-mono-tech text-emerald-400">${qTotal.toFixed(0)}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Main Editor & Printable A4 Preview */}
        <div className="space-y-4 xl:col-span-9">
          {/* Smart Follow-up Reminder Banner (Quotes older than 3 days) */}
          {overdueQuotes.length > 0 && (
            <div className="no-print studio-panel rounded-2xl border border-amber-500/40 bg-amber-950/20 p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="text-amber-200 font-bold">
                تنبيه متابعة ذكي: يوجد <span className="font-mono-tech text-amber-400">{overdueQuotes.length}</span> عرض سعر مرّ عليه 3 أيام أو أكثر بدون اعتماد!
              </div>
              <div className="flex flex-wrap gap-2">
                {overdueQuotes.slice(0, 2).map((oq) => {
                  const waPhone = (oq.customerPhone || db.settings.whatsapp).replace(/\D/g, '');
                  const msg = encodeURIComponent(
                    `السلام عليكم أستاذ ${oq.customerName}، نتواصل وياك بخصوص عرض السعر رقم ${oq.quoteNumber} من ${db.settings.companyNameAr}. إذا عندك أي استفسار أو تحتاج تعديل بالكميات حاضرين لخدمتك.`
                  );
                  return (
                    <a
                      key={oq.id}
                      href={`https://wa.me/${waPhone}?text=${msg}`}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 text-[11px] font-bold text-white"
                    >
                      متابعة {oq.customerName.slice(0, 14)} واتساب
                    </a>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quick Profit Margin & USD/IQD Pricing Calculator */}
          <div className="no-print studio-panel rounded-2xl p-3 text-xs">
            <button
              type="button"
              onClick={() => setShowCalc((s) => !s)}
              className="w-full flex items-center justify-between font-bold text-cyan-300"
            >
              <span>حاسبة التسعير السريع وهامش الربح (USD ↔ IQD)</span>
              <span>{showCalc ? 'إخفاء ▲' : 'فتح الحاسبة ▼'}</span>
            </button>
            {showCalc && (
              <div className="mt-3 grid gap-2.5 sm:grid-cols-4 items-end">
                <label className="space-y-1 text-[11px] text-[var(--studio-muted)]">
                  <span>التكلفة ($)</span>
                  <input
                    type="number"
                    min={0}
                    value={calcCostUsd}
                    onChange={(e) => setCalcCostUsd(Number(e.target.value) || 0)}
                    className="w-full rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-2.5 py-1.5 text-[var(--studio-text)] font-mono-tech"
                  />
                </label>
                <label className="space-y-1 text-[11px] text-[var(--studio-muted)]">
                  <span>هامش الربح (%)</span>
                  <input
                    type="number"
                    min={0}
                    max={200}
                    value={calcMarginPct}
                    onChange={(e) => setCalcMarginPct(Number(e.target.value) || 0)}
                    className="w-full rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-2.5 py-1.5 text-[var(--studio-text)] font-mono-tech"
                  />
                </label>
                <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2 text-[11px]">
                  <div className="text-emerald-300 font-black font-mono-tech">
                    ${(calcCostUsd * (1 + calcMarginPct / 100)).toFixed(2)}
                  </div>
                  <div className="text-[10px] text-[var(--studio-muted)] font-mono-tech">
                    {Math.round(calcCostUsd * (1 + calcMarginPct / 100) * doc.exchangeRate).toLocaleString('en-US')} IQD
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const price = Number((calcCostUsd * (1 + calcMarginPct / 100)).toFixed(2));
                    setDoc((d) => ({
                      ...d,
                      items: [
                        ...d.items,
                        {
                          id: `qi-calc-${Date.now()}`,
                          nameAr: 'منتج مسعّر جديد',
                          nameEn: 'Priced Item',
                          specs: `تكلفة $${calcCostUsd} + هامش ${calcMarginPct}%`,
                          unit: 'قطعة',
                          quantity: 1,
                          unitPriceUsd: price,
                        },
                      ],
                    }));
                    onNotify(`تمت إضافة بند جديد بسعر $${price} لعرض السعر!`, 'success');
                  }}
                  className="btn-laser rounded-lg py-2 px-3 text-[11px] font-bold"
                >
                  أضف للعرض +
                </button>
              </div>
            )}
          </div>

          {/* Edit Form Controls (hidden in print) */}
          <div className="no-print studio-panel grid gap-3 rounded-2xl p-4 sm:grid-cols-2 lg:grid-cols-4 text-xs">
            <select
              value={doc.docType}
              onChange={(e) => setDoc((d) => ({ ...d, docType: e.target.value as QuotationProDoc['docType'] }))}
              className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 font-semibold text-[var(--studio-text)]"
            >
              <option value="quotation">عرض سعر (Quotation)</option>
              <option value="invoice">فاتورة مبيعات (Invoice)</option>
              <option value="proforma">فاتورة أولية (Proforma)</option>
            </select>
            <select
              value={doc.status}
              onChange={(e) => setDoc((d) => ({ ...d, status: e.target.value as QuotationProDoc['status'] }))}
              className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-[var(--studio-text)]"
            >
              <option value="draft">الحالة: مسودة</option>
              <option value="sent">الحالة: مُرسل</option>
              <option value="approved">الحالة: مؤكد</option>
              <option value="paid">الحالة: مدفوع</option>
            </select>
            <select
              value={doc.template}
              onChange={(e) => setDoc((d) => ({ ...d, template: e.target.value as QuotationProDoc['template'] }))}
              className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-[var(--studio-text)]"
            >
              <option value="corporate-blue">قالب رسمي أزرق (A4 Print)</option>
              <option value="classic-print">قالب كلاسيك أبيض</option>
              <option value="ultra-dark">قالب عرض داكن (Ultra Dark)</option>
            </select>
            <select
              value={doc.currency}
              onChange={(e) => setDoc((d) => ({ ...d, currency: e.target.value as 'USD' | 'IQD' }))}
              className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-[var(--studio-text)]"
            >
              <option value="USD">دولار USD</option>
              <option value="IQD">دينار عراقي IQD</option>
            </select>

            <input value={doc.quoteNumber} onChange={(e) => setDoc((d) => ({ ...d, quoteNumber: e.target.value }))} placeholder="رقم المستند" className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 font-mono-tech text-[var(--studio-text)]" />
            <input value={doc.customerName} onChange={(e) => setDoc((d) => ({ ...d, customerName: e.target.value }))} placeholder="اسم الزبون" className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-[var(--studio-text)]" />
            <input value={doc.customerPhone} onChange={(e) => setDoc((d) => ({ ...d, customerPhone: e.target.value }))} placeholder="هاتف الزبون" className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 font-mono-tech text-[var(--studio-text)]" />
            <input value={doc.customerAddress} onChange={(e) => setDoc((d) => ({ ...d, customerAddress: e.target.value }))} placeholder="عنوان الزبون" className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-[var(--studio-text)]" />

            <input value={doc.discountUsd} type="number" min={0} onChange={(e) => setDoc((d) => ({ ...d, discountUsd: Number(e.target.value) || 0 }))} placeholder="الخصم ($)" className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-[var(--studio-text)]" />
            <input value={doc.transportUsd} type="number" min={0} onChange={(e) => setDoc((d) => ({ ...d, transportUsd: Number(e.target.value) || 0 }))} placeholder="أجور النقل ($)" className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-[var(--studio-text)]" />
            <input value={doc.taxPercent} type="number" min={0} max={50} onChange={(e) => setDoc((d) => ({ ...d, taxPercent: Number(e.target.value) || 0 }))} placeholder="الضريبة %" className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-[var(--studio-text)]" />
            <button type="button" onClick={addItem} className="flex items-center justify-center gap-1.5 rounded-lg bg-blue-600/20 border border-blue-500/40 font-bold text-blue-300 hover:bg-blue-600/30">
              <Plus className="h-4 w-4" />
              <span>إضافة بند جديد</span>
            </button>

            <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2 lg:col-span-4 pt-1 text-[11px]">
              <div className="flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={doc.showBannerHeader} onChange={(e) => setDoc((d) => ({ ...d, showBannerHeader: e.target.checked }))} className="accent-blue-500" />
                  <span>إظهار بانر جنة الحارث والوكالات أعلى PDF</span>
                </label>
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={doc.showStamp} onChange={(e) => setDoc((d) => ({ ...d, showStamp: e.target.checked }))} className="accent-blue-500" />
                  <span>الختم الرسمي</span>
                </label>
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={doc.showQr} onChange={(e) => setDoc((d) => ({ ...d, showQr: e.target.checked }))} className="accent-emerald-500" />
                  <span>QR Code حقيقي</span>
                </label>
              </div>
              {db.productLibrary.length > 0 && (
                <select
                  defaultValue=""
                  onChange={(e) => {
                    const p = db.productLibrary.find((item) => item.id === e.target.value);
                    if (p) addFromLibrary(p);
                    e.target.value = '';
                  }}
                  className="rounded-lg border border-emerald-500/40 bg-emerald-600/10 px-3 py-1.5 text-[11px] font-bold text-emerald-400"
                >
                  <option value="">+ سحب منتج من المكتبة الذكية...</option>
                  {db.productLibrary.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nameAr} — {p.brand}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* Printable A4 Sheet */}
          <div
            className={`print-sheet rounded-2xl border p-6 sm:p-8 shadow-2xl ${
              isDarkTemplate
                ? 'border-blue-500/30 bg-[#0B1222] text-slate-100'
                : 'border-slate-200 bg-white text-slate-900'
            }`}
          >
            {doc.showBannerHeader && (
              <div className="mb-5 overflow-hidden rounded-xl border border-slate-200/60 bg-white">
                <img src={db.settings.bannerUrl} alt="بانر شركة جنة الحارث" className="w-full h-auto max-h-48 object-contain" />
              </div>
            )}

            <div
              className={`flex flex-wrap items-start justify-between gap-4 border-b-2 pb-4 ${
                doc.template === 'classic-print' ? 'border-slate-800' : 'border-blue-600'
              }`}
            >
              <div className="flex items-center gap-3">
                <img src={db.settings.logoUrl} alt="شعار جنة الحارث" className="h-14 w-14 rounded-xl object-cover border border-slate-300/40" />
                <div>
                  <h1 className="text-xl font-extrabold">{db.settings.companyNameAr}</h1>
                  <div className="text-xs opacity-75">{db.settings.companyNameEn}</div>
                  <div className="mt-0.5 text-xs font-mono-tech font-bold text-emerald-600">
                    Tel / WhatsApp: {db.settings.phone}
                  </div>
                </div>
              </div>
              <div className="text-left" dir="ltr">
                <div className="text-lg font-extrabold text-blue-600">{DOC_TYPE_LABELS[doc.docType].en}</div>
                <div className="text-xs font-semibold opacity-80">{DOC_TYPE_LABELS[doc.docType].ar}</div>
                <div className="font-mono-tech text-xs mt-1">No: <strong>{doc.quoteNumber}</strong></div>
                <div className="font-mono-tech text-xs opacity-75">Date: {doc.issueDate} | Valid: {doc.expiryDate}</div>
              </div>
            </div>

            {/* Crisp 6-Logo Official Partner Strip */}
            <div className="my-3 flex flex-wrap items-center justify-around gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
              {OFFICIAL_BRAND_LOGOS.slice(1).map((logo) => (
                <img
                  key={logo.id}
                  src={logo.url}
                  alt={logo.name}
                  className="h-8 max-w-[92px] object-contain"
                />
              ))}
            </div>

            {/* Customer Box */}
            <div className={`my-4 grid gap-2.5 rounded-xl p-4 sm:grid-cols-2 text-xs ${isDarkTemplate ? 'bg-white/5' : 'bg-slate-50'}`}>
              <div><strong>العميل / الجهة:</strong> {doc.customerName} {doc.customerCompany && `(${doc.customerCompany})`}</div>
              <div><strong>الهاتف:</strong> <span className="font-mono-tech">{doc.customerPhone}</span></div>
              <div><strong>العنوان:</strong> {doc.customerAddress}</div>
              <div><strong>طريقة الدفع:</strong> {doc.paymentMethod || 'نقداً عند التسليم'} · توصيل مجاني داخل بغداد</div>
            </div>

            {/* Editable Table */}
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className={isDarkTemplate ? 'bg-blue-600/30 text-white' : 'bg-blue-700 text-white'}>
                    <th className="p-2.5 text-right">المنتج</th>
                    <th className="p-2.5 text-right w-28">البراند</th>
                    <th className="p-2.5 text-right">المواصفات</th>
                    <th className="p-2.5 text-center w-20">الكمية</th>
                    <th className="p-2.5 text-center w-24">السعر ($)</th>
                    <th className="p-2.5 text-left w-28">الإجمالي</th>
                    <th className="no-print p-2 w-8" />
                  </tr>
                </thead>
                <tbody>
                  {doc.items.map((it) => (
                    <tr key={it.id} className={`border-b print-break-inside-avoid ${isDarkTemplate ? 'border-white/10' : 'border-slate-200'}`}>
                      <td className="p-2">
                        <div className="flex items-center gap-2">
                          {it.imageUrl && <img src={it.imageUrl} alt={it.nameAr} className="h-10 w-10 rounded object-cover shrink-0 bg-white" />}
                          <input value={it.nameAr} onChange={(e) => updateItem(it.id, { nameAr: e.target.value })} className="w-full bg-transparent font-bold focus:outline-none" />
                        </div>
                      </td>
                      <td className="p-2">
                        <select
                          value={it.brand || ''}
                          onChange={(e) => updateItem(it.id, { brand: e.target.value })}
                          className="w-full rounded border border-slate-400/25 bg-transparent px-1 py-0.5 text-[11px] font-semibold focus:outline-none"
                        >
                          <option value="">—</option>
                          {PARTNER_BRANDS.map((b) => (
                            <option key={b} value={b}>{b}</option>
                          ))}
                        </select>
                      </td>
                      <td className="p-2">
                        <input value={it.specs} onChange={(e) => updateItem(it.id, { specs: e.target.value })} className="w-full bg-transparent opacity-85 focus:outline-none" />
                      </td>
                      <td className="p-2 text-center">
                        <input type="number" min={1} value={it.quantity} onChange={(e) => updateItem(it.id, { quantity: Math.max(1, Number(e.target.value) || 1) })} className="w-14 rounded border border-slate-400/30 bg-transparent px-1 py-0.5 text-center font-mono-tech" />
                      </td>
                      <td className="p-2 text-center">
                        <input type="number" min={0} step="0.5" value={it.unitPriceUsd} onChange={(e) => updateItem(it.id, { unitPriceUsd: Math.max(0, Number(e.target.value) || 0) })} className="w-20 rounded border border-slate-400/30 bg-transparent px-1 py-0.5 text-center font-mono-tech" />
                      </td>
                      <td className="p-2 text-left font-mono-tech font-bold">{fmtMoney(it.quantity * it.unitPriceUsd)}</td>
                      <td className="no-print p-2 text-center">
                        <button type="button" onClick={() => setDoc((d) => ({ ...d, items: d.items.filter((x) => x.id !== it.id) }))} className="text-rose-500 hover:text-rose-400">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals & Terms */}
            <div className="mt-5 flex flex-wrap justify-between gap-6 print-break-inside-avoid">
              <div className="max-w-md space-y-2 text-[11px] opacity-85">
                <div className="font-bold">شروط وملاحظات العرض:</div>
                <textarea
                  rows={2}
                  value={doc.termsAr}
                  onChange={(e) => setDoc((d) => ({ ...d, termsAr: e.target.value }))}
                  className="w-full resize-none rounded bg-transparent p-1 leading-relaxed focus:outline-none focus:ring-1 focus:ring-blue-500/40"
                />
                <div className="pt-1 space-y-0.5 font-medium">
                  {db.branches.map((b) => (
                    <div key={b.id}>• {b.addressAr}</div>
                  ))}
                </div>
              </div>

              <div className={`w-68 space-y-1.5 rounded-xl p-4 text-xs ${isDarkTemplate ? 'bg-white/5' : 'bg-slate-50'}`}>
                <div className="flex justify-between"><span>المجموع الفرعي:</span><span className="font-mono-tech">{fmtMoney(subtotalUsd)}</span></div>
                <div className="flex justify-between"><span>الخصم:</span><span className="font-mono-tech text-rose-500">-{fmtMoney(doc.discountUsd)}</span></div>
                {doc.taxPercent > 0 && (
                  <div className="flex justify-between"><span>الضريبة ({doc.taxPercent}%):</span><span className="font-mono-tech">{fmtMoney(taxUsd)}</span></div>
                )}
                <div className="flex justify-between"><span>أجور النقل:</span><span className="font-mono-tech">{fmtMoney(doc.transportUsd)}</span></div>
                <div className="flex justify-between border-t border-slate-400/30 pt-2 text-sm font-extrabold text-emerald-600">
                  <span>الإجمالي النهائي:</span>
                  <span className="font-mono-tech">{fmtMoney(totalUsd)}</span>
                </div>
                <div className="text-[10px] opacity-70 text-left font-mono-tech">
                  ≈ {doc.currency === 'USD' ? `${Math.round(totalUsd * doc.exchangeRate).toLocaleString('en-US')} IQD` : `$${totalUsd.toFixed(2)}`}
                </div>
              </div>
            </div>

            {/* Stamp + QR + Developer Signature */}
            <div className="mt-7 flex flex-wrap items-end justify-between gap-6 border-t border-slate-400/25 pt-4 print-break-inside-avoid">
              <div className="space-y-1 text-xs">
                <div className="font-bold">{doc.signatoryName}</div>
                <div className="opacity-70">التوقيع والختم الرسمي</div>
                {doc.showStamp && (
                  <div className="mt-2 inline-flex h-20 w-20 flex-col items-center justify-center rounded-full border-2 border-dashed border-blue-600 text-[9px] font-bold text-blue-600 -rotate-12">
                    <span>جنة الحارث</span>
                    <span className="font-mono-tech">{db.settings.phone}</span>
                    <span>معتمد</span>
                  </div>
                )}
              </div>

              {doc.showQr && qrDataUrl && (
                <div className="flex flex-col items-center gap-1 rounded-xl bg-white p-2 text-slate-900 border border-slate-200">
                  <img src={qrDataUrl} alt="QR Code" className="h-24 w-24" />
                  <span className="font-mono-tech text-[9px] font-bold">{doc.quoteNumber}</span>
                </div>
              )}
            </div>

            <div className="mt-4 border-t border-slate-400/15 pt-2 text-center font-mono-tech text-[10px] opacity-60" dir="ltr">
              JANNAH AI CREATIVE STUDIO — ULTRA · Developed by {DEVELOPER_CREDIT.name} ({DEVELOPER_CREDIT.handle})
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
