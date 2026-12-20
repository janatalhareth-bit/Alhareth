import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Award, CheckCircle2, Printer, ShieldCheck } from 'lucide-react';
import { DEVELOPER_CREDIT, findBrandLogoUrl, OFFICIAL_BRAND_LOGOS, STUDIO_ASSETS } from '../../data/studioDefaults';
import type { StudioDatabase } from '../../types/studio';

interface Props {
  db: StudioDatabase;
  onNotify: (text: string, type?: 'success' | 'error' | 'info') => void;
}

export function WarrantyCertView({ db, onNotify }: Props) {
  const firstProd = db.productLibrary[0];
  const [certNo, setCertNo] = useState(`JHC-W-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`);
  const [customerName, setCustomerName] = useState('السيد / الشركة المحترمة');
  const [customerPhone, setCustomerPhone] = useState('');
  const [productId, setProductId] = useState(firstProd?.id || '');
  const [customProductName, setCustomProductName] = useState(firstProd?.nameAr || 'مضخة طرد مركزي صناعية');
  const [brandName, setBrandName] = useState(firstProd?.brand || 'TURKSAN POMPA');
  const [serialNumber, setSerialNumber] = useState(`SN-${new Date().getFullYear()}-001`);
  const [testDate, setTestDate] = useState(new Date().toISOString().slice(0, 10));
  const [warrantyPeriod, setWarrantyPeriod] = useState('ضمان الفحص والتشغيل الفعلي عند التسليم');
  const [technician, setTechnician] = useState('ورشة الربط والفحص — شركة جنة الحارث');
  const [notes, setNotes] = useState(
    'تم فحص الجهاز وتشغيله فعلياً داخل ورشة شركة جنة الحارث والتأكد من سلامة الدفع والعزل الكهربائي قبل التسليم.',
  );
  const [qrUrl, setQrUrl] = useState('');

  const selectedProd = db.productLibrary.find((p) => p.id === productId);
  const activeBrandLogo = selectedProd?.brandLogoUrl || findBrandLogoUrl(brandName) || STUDIO_ASSETS.logoOfficial;

  useEffect(() => {
    const msg = encodeURIComponent(`شهادة فحص وضمان رقم ${certNo} — المنتج: ${customProductName} — سيريال: ${serialNumber}`);
    void QRCode.toDataURL(`https://wa.me/${db.settings.whatsapp}?text=${msg}`, {
      width: 190,
      margin: 1,
      color: { dark: '#0f172a', light: '#ffffff' },
    }).then(setQrUrl);
  }, [certNo, customProductName, db.settings.whatsapp, serialNumber]);

  const handleProductChange = (id: string) => {
    setProductId(id);
    const p = db.productLibrary.find((x) => x.id === id);
    if (p) {
      setCustomProductName(p.nameAr);
      setBrandName(p.brand);
    }
  };

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="no-print studio-panel rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-emerald-600 text-white shadow-lg">
              <Award className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-[var(--studio-text)]">شهادة الفحص والتشغيل والضمان الرسمية (PDF)</h2>
              <p className="text-xs text-[var(--studio-muted)]">
                اطبعها وسلّمها مع كل مضخة أو ماطور أو منظومة حريق — تعزز ثقة الزبون بالورشة والوكالة الأصلية.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onNotify('جاري فتح الطباعة — اختر Save as PDF لحفظ الشهادة!', 'info');
              window.setTimeout(() => window.print(), 100);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-l from-blue-600 to-emerald-600 px-5 py-2.5 text-sm font-black text-white shadow-lg"
          >
            <Printer className="h-4 w-4" /> طباعة / حفظ PDF
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-xs space-y-1 text-[var(--studio-muted)]">
            <span>رقم الشهادة</span>
            <input value={certNo} onChange={(e) => setCertNo(e.target.value)} dir="ltr" className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 font-mono-tech text-[var(--studio-text)]" />
          </label>
          <label className="text-xs space-y-1 text-[var(--studio-muted)]">
            <span>اسم الزبون / الشركة</span>
            <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-[var(--studio-text)]" />
          </label>
          <label className="text-xs space-y-1 text-[var(--studio-muted)]">
            <span>هاتف الزبون</span>
            <input value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} dir="ltr" placeholder="0770xxxxxxx" className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 font-mono-tech text-[var(--studio-text)]" />
          </label>
          <label className="text-xs space-y-1 text-[var(--studio-muted)]">
            <span>تاريخ الفحص والتسليم</span>
            <input type="date" value={testDate} onChange={(e) => setTestDate(e.target.value)} className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-[var(--studio-text)]" />
          </label>
          <label className="text-xs space-y-1 text-[var(--studio-muted)]">
            <span>اختر المنتج من المكتبة</span>
            <select value={productId} onChange={(e) => handleProductChange(e.target.value)} className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-[var(--studio-text)]">
              {db.productLibrary.map((p) => (
                <option key={p.id} value={p.id}>{p.nameAr} — {p.brand}</option>
              ))}
            </select>
          </label>
          <label className="text-xs space-y-1 text-[var(--studio-muted)]">
            <span>اسم المنتج (قابل للتعديل)</span>
            <input value={customProductName} onChange={(e) => setCustomProductName(e.target.value)} className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-[var(--studio-text)]" />
          </label>
          <label className="text-xs space-y-1 text-[var(--studio-muted)]">
            <span>الرقم التسلسلي (Serial No.)</span>
            <input value={serialNumber} onChange={(e) => setSerialNumber(e.target.value)} dir="ltr" className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 font-mono-tech text-[var(--studio-text)]" />
          </label>
          <label className="text-xs space-y-1 text-[var(--studio-muted)]">
            <span>فترة/نوع الضمان</span>
            <input value={warrantyPeriod} onChange={(e) => setWarrantyPeriod(e.target.value)} className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-[var(--studio-text)]" />
          </label>
          <label className="text-xs space-y-1 text-[var(--studio-muted)] sm:col-span-2">
            <span>اسم الفاحص / الورشة</span>
            <input value={technician} onChange={(e) => setTechnician(e.target.value)} className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-[var(--studio-text)]" />
          </label>
          <label className="text-xs space-y-1 text-[var(--studio-muted)] sm:col-span-2">
            <span>نتيجة الفحص والملاحظات</span>
            <input value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-[var(--studio-text)]" />
          </label>
        </div>
      </div>

      {/* Printable Certificate */}
      <div className="print-sheet mx-auto max-w-[210mm] rounded-2xl bg-white text-slate-900 shadow-2xl border-4 border-double border-blue-900 overflow-hidden print:rounded-none print:shadow-none">
        <div className="bg-gradient-to-l from-blue-900 via-blue-800 to-emerald-800 px-8 py-5 text-white flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="rounded-xl bg-white p-1.5 shadow-md">
              <img src={STUDIO_ASSETS.logoOfficial} alt="JHC" className="h-14 w-14 object-contain" />
            </div>
            <div>
              <h1 className="text-xl font-black">{db.settings.companyNameAr}</h1>
              <div className="font-mono-tech text-xs text-blue-100">{db.settings.companyNameEn}</div>
            </div>
          </div>
          <div className="text-left">
            <div className="font-mono-tech text-xs font-bold text-emerald-300">CERT NO: {certNo}</div>
            <div className="text-xs text-blue-100">تاريخ الإصدار: {testDate}</div>
          </div>
        </div>

        <div className="p-8 space-y-6">
          <div className="text-center space-y-1">
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 border border-emerald-200 px-4 py-1 text-xs font-black text-emerald-800">
              <ShieldCheck className="h-4 w-4" /> شهادة فحص وتشغيل رسمية
            </div>
            <h2 className="text-3xl font-black text-blue-900 pt-1">WORKSHOP TEST & WARRANTY CERTIFICATE</h2>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-5 text-sm">
            <div><span className="text-slate-500 text-xs block">اسم الزبون / الجهة المستلمة</span><strong className="text-slate-900">{customerName}</strong></div>
            <div><span className="text-slate-500 text-xs block">هاتف الزبون</span><strong className="font-mono-tech text-slate-900" dir="ltr">{customerPhone || '-'}</strong></div>
            <div><span className="text-slate-500 text-xs block">الجهاز / المنتج</span><strong className="text-blue-900">{customProductName}</strong></div>
            <div className="flex items-center justify-between gap-2">
              <div><span className="text-slate-500 text-xs block">الوكالة / العلامة</span><strong className="text-slate-900">{brandName}</strong></div>
              <img src={activeBrandLogo} alt={brandName} className="h-8 max-w-[80px] object-contain bg-white rounded border border-slate-200 p-1" />
            </div>
            <div><span className="text-slate-500 text-xs block">الرقم التسلسلي (Serial)</span><strong className="font-mono-tech text-slate-900" dir="ltr">{serialNumber}</strong></div>
            <div><span className="text-slate-500 text-xs block">تغطية الضمان</span><strong className="text-emerald-700">{warrantyPeriod}</strong></div>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 flex items-start gap-3">
            <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600 mt-0.5" />
            <div className="space-y-1">
              <div className="text-sm font-black text-emerald-900">تقرير الفحص الفني ({technician})</div>
              <p className="text-xs leading-relaxed text-emerald-950">{notes}</p>
            </div>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-1">
            {OFFICIAL_BRAND_LOGOS.map((lg) => (
              <div key={lg.id} className="rounded-lg border border-slate-200 bg-white p-1.5 flex items-center justify-center">
                <img src={lg.url} alt={lg.name} className="h-8 w-full object-contain" />
              </div>
            ))}
          </div>

          <div className="grid sm:grid-cols-3 gap-4 items-end border-t border-slate-200 pt-5">
            <div className="space-y-6 text-center">
              <div className="text-xs font-bold text-slate-500">توقيع الفاحص الفني</div>
              <div className="border-t border-dashed border-slate-400 pt-1 text-xs font-bold text-slate-800">قسم الورشة والفحص</div>
            </div>
            <div className="flex flex-col items-center">
              {qrUrl && <img src={qrUrl} alt="Verify QR" className="h-20 w-20 border border-slate-200 rounded-lg p-1 bg-white" />}
              <div className="mt-1 text-[10px] font-bold text-slate-600">تحقق أو تواصل واتساب</div>
              <div className="font-mono-tech text-[11px] font-black text-emerald-700" dir="ltr">{db.settings.phone}</div>
            </div>
            <div className="space-y-6 text-center">
              <div className="text-xs font-bold text-slate-500">ختم وتوقيع شركة جنة الحارث</div>
              <div className="border-t border-dashed border-slate-400 pt-1 text-xs font-bold text-blue-900">المبيعات المعتمدة</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 text-[10px] text-slate-500">
            <span>الفروع: سيد سلطان علي (فرعين) · الكرغولية السايد الواحد قرب محطة الجادات</span>
            <span className="font-mono-tech font-bold text-slate-700" dir="ltr">{DEVELOPER_CREDIT.name} {DEVELOPER_CREDIT.handle}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
