import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { CreditCard, MapPin, Printer, QrCode } from 'lucide-react';
import { DEVELOPER_CREDIT, OFFICIAL_BRAND_LOGOS, STUDIO_ASSETS } from '../../data/studioDefaults';
import type { StudioDatabase } from '../../types/studio';

interface Props {
  db: StudioDatabase;
  onNotify: (text: string, type?: 'success' | 'error' | 'info') => void;
}

export function PrintKitView({ db, onNotify }: Props) {
  const [mode, setMode] = useState<'card' | 'flyer' | 'qr'>('card');
  const [personName, setPersonName] = useState('إدارة المبيعات الفنية');
  const [personRole, setPersonRole] = useState('شركة جنة الحارث للمضخات ومنظومات الحريق');
  const [flyerHeadline, setFlyerHeadline] = useState('أقوى الوكالات العالمية للمضخات ومنظومات الحريق في بغداد');
  const [qrMap, setQrMap] = useState<Record<string, string>>({});

  useEffect(() => {
    const gen = async () => {
      const entries: Record<string, string> = {};
      entries.main = await QRCode.toDataURL(
        `https://wa.me/${db.settings.whatsapp}?text=${encodeURIComponent(`السلام عليكم، أرغب بالاستفسار عن منتجات ${db.settings.companyNameAr}`)}`,
        { width: 220, margin: 1, color: { dark: '#0f172a', light: '#ffffff' } },
      );
      for (const br of db.branches) {
        entries[br.id] = await QRCode.toDataURL(
          `https://wa.me/${br.whatsapp}?text=${encodeURIComponent(`استفسار لـ ${br.addressAr}`)}`,
          { width: 220, margin: 1, color: { dark: '#0f172a', light: '#ffffff' } },
        );
      }
      setQrMap(entries);
    };
    void gen();
  }, [db.branches, db.settings.companyNameAr, db.settings.whatsapp]);

  return (
    <div className="space-y-6">
      <div className="no-print studio-panel rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-emerald-600 text-white shadow-lg">
              <QrCode className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-[var(--studio-text)]">مطبوعات الشركة وQR الفروع (Print & QR Kit)</h2>
              <p className="text-xs text-[var(--studio-muted)]">
                كارت عمل وجهين، فلاير إعلاني A5، وملصقات QR جاهزة للطباعة واللصق على الفروع والكراتين.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onNotify('جاري فتح الطباعة — اختر Save as PDF أو الطابعة مباشرة!', 'info');
              window.setTimeout(() => window.print(), 100);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-l from-blue-600 to-emerald-600 px-5 py-2.5 text-sm font-black text-white shadow-lg"
          >
            <Printer className="h-4 w-4" /> طباعة / حفظ PDF
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'card', label: 'كارت عمل رسمي (وجه + ظهر)', icon: CreditCard },
            { id: 'flyer', label: 'فلاير ترويجي A5', icon: Printer },
            { id: 'qr', label: 'ملصقات QR الفروع الثلاثة', icon: MapPin },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id as typeof mode)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                  mode === tab.id ? 'bg-blue-600 text-white' : 'border border-[var(--studio-border)] bg-[var(--studio-bg)] text-[var(--studio-text)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" /> {tab.label}
              </button>
            );
          })}
        </div>

        {mode === 'card' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <input value={personName} onChange={(e) => setPersonName(e.target.value)} placeholder="الاسم على الكارت" className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs text-[var(--studio-text)]" />
            <input value={personRole} onChange={(e) => setPersonRole(e.target.value)} placeholder="الصفة أو القسم" className="rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs text-[var(--studio-text)]" />
          </div>
        )}
        {mode === 'flyer' && (
          <input value={flyerHeadline} onChange={(e) => setFlyerHeadline(e.target.value)} className="w-full rounded-xl border border-[var(--studio-border)] bg-[var(--studio-bg)] px-3 py-2 text-xs text-[var(--studio-text)]" />
        )}
      </div>

      {/* Mode 1: Business Card Front & Back */}
      {mode === 'card' && (
        <div className="grid gap-6 md:grid-cols-2 max-w-4xl mx-auto">
          {/* Front */}
          <div className="print-sheet aspect-[1.75/1] rounded-2xl bg-gradient-to-l from-blue-950 via-blue-900 to-emerald-900 text-white p-6 shadow-2xl flex flex-col justify-between border border-blue-400/30">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-white p-1.5 shadow-md">
                  <img src={STUDIO_ASSETS.logoOfficial} alt="JHC" className="h-12 w-12 object-contain" />
                </div>
                <div>
                  <div className="text-lg font-black">{db.settings.companyNameAr}</div>
                  <div className="font-mono-tech text-[10px] font-bold text-emerald-300">{db.settings.companyNameEn}</div>
                </div>
              </div>
              {qrMap.main && <img src={qrMap.main} alt="QR" className="h-14 w-14 rounded-lg bg-white p-1" />}
            </div>

            <div className="space-y-0.5">
              <div className="text-base font-black text-white">{personName}</div>
              <div className="text-xs text-blue-100">{personRole}</div>
            </div>

            <div className="flex items-center justify-between border-t border-white/15 pt-2.5 text-[11px]">
              <span className="font-mono-tech font-bold text-emerald-300" dir="ltr">WA: {db.settings.phone}</span>
              <span className="font-bold">توصيل مجاني داخل بغداد</span>
            </div>
          </div>

          {/* Back */}
          <div className="print-sheet aspect-[1.75/1] rounded-2xl bg-white text-slate-900 p-6 shadow-2xl flex flex-col justify-between border border-slate-200">
            <div className="text-center space-y-1">
              <div className="text-sm font-black text-blue-900">وكالاتنا المعتمدة</div>
              <div className="grid grid-cols-3 gap-2 pt-2">
                {OFFICIAL_BRAND_LOGOS.map((lg) => (
                  <div key={lg.id} className="rounded-lg border border-slate-200 bg-white p-1 flex items-center justify-center">
                    <img src={lg.url} alt={lg.name} className="h-8 w-full object-contain" />
                  </div>
                ))}
              </div>
            </div>
            <div className="text-[10px] text-slate-600 space-y-0.5 border-t border-slate-200 pt-2">
              {db.branches.map((br, i) => (
                <div key={br.id}><strong>{i + 1})</strong> {br.addressAr}</div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Mode 2: Flyer A5 */}
      {mode === 'flyer' && (
        <div className="print-sheet mx-auto max-w-[148mm] rounded-2xl bg-white text-slate-900 shadow-2xl overflow-hidden border border-slate-200">
          <div className="bg-gradient-to-l from-blue-900 to-emerald-800 p-6 text-white flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-white p-1.5">
                <img src={STUDIO_ASSETS.logoOfficial} alt="JHC" className="h-14 w-14 object-contain" />
              </div>
              <div>
                <h1 className="text-2xl font-black">{db.settings.companyNameAr}</h1>
                <div className="font-mono-tech text-xs text-emerald-300">{db.settings.companyNameEn}</div>
              </div>
            </div>
            {qrMap.main && <img src={qrMap.main} alt="QR" className="h-16 w-16 rounded-xl bg-white p-1" />}
          </div>

          <img src={STUDIO_ASSETS.banner} alt="Banner" className="w-full h-48 object-cover" />

          <div className="p-6 space-y-5 text-center">
            <h2 className="text-2xl font-black text-blue-900 leading-snug">{flyerHeadline}</h2>
            <p className="text-xs text-slate-600 leading-relaxed">{db.settings.activityAr}</p>
            <div className="inline-block rounded-full bg-emerald-600 px-5 py-1.5 text-xs font-black text-white">
              توصيل مجاني داخل بغداد · فحص وتشغيل مضمون قبل التسليم
            </div>
            <div className="grid grid-cols-3 gap-2">
              {OFFICIAL_BRAND_LOGOS.map((lg) => (
                <div key={lg.id} className="rounded-xl border border-slate-200 bg-white p-2">
                  <img src={lg.url} alt={lg.name} className="h-10 w-full object-contain" />
                </div>
              ))}
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-start text-[11px] space-y-1">
              {db.branches.map((br, i) => (
                <div key={br.id}><strong className="text-blue-900">الفرع {i + 1}:</strong> {br.addressAr}</div>
              ))}
            </div>
            <div className="rounded-xl bg-blue-900 py-3 text-white font-mono-tech text-xl font-black" dir="ltr">
              WA / CALL: {db.settings.phone}
            </div>
            <div className="text-[9px] text-slate-400 font-mono-tech" dir="ltr">
              {DEVELOPER_CREDIT.name} {DEVELOPER_CREDIT.handle}
            </div>
          </div>
        </div>
      )}

      {/* Mode 3: 3 Branch QR Stickers */}
      {mode === 'qr' && (
        <div className="grid gap-5 md:grid-cols-3">
          {db.branches.map((br, idx) => (
            <div key={br.id} className="print-sheet rounded-2xl bg-white text-slate-900 p-6 shadow-2xl border-2 border-blue-900 flex flex-col items-center text-center gap-3">
              <div className="flex items-center gap-2">
                <img src={STUDIO_ASSETS.logoOfficial} alt="JHC" className="h-10 w-10 object-contain" />
                <div className="text-start">
                  <div className="text-sm font-black text-blue-900">{db.settings.companyNameAr}</div>
                  <div className="text-[10px] font-bold text-emerald-700">الفرع الرسمي #{idx + 1}</div>
                </div>
              </div>
              {qrMap[br.id] && <img src={qrMap[br.id]} alt={br.addressAr} className="h-44 w-44 rounded-xl border border-slate-200 p-2 bg-white" />}
              <div className="text-xs font-black text-slate-800 leading-relaxed">{br.addressAr}</div>
              <div className="rounded-full bg-emerald-600 px-4 py-1 text-[11px] font-black text-white">امسح الرمز للواتساب المباشر</div>
              <div className="font-mono-tech text-base font-black text-blue-900" dir="ltr">{br.phone}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
